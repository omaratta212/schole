export const PHASES=['Agent review','Reading','Break'];
export const DEFAULTS={minutes:[10,25,5],auto:false,sound:false};
export const PRESETS={gentle:[10,25,5],deep:[10,50,5]};
const MINUTE=60000;
const wholeMinutes=n=>Number.isInteger(n)&&n>=1&&n<=120;
export const validSettings=s=>!!s&&Array.isArray(s.minutes)&&s.minutes.length===3&&s.minutes.every(wholeMinutes)&&typeof s.auto==='boolean'&&typeof s.sound==='boolean'&&(s.motion===undefined||typeof s.motion==='boolean');
const validPhase=p=>Number.isInteger(p)&&p>=0&&p<PHASES.length;
const validDuration=d=>Number.isInteger(d)&&d>=MINUTE&&d<=120*MINUTE&&d%MINUTE===0;
const durationFor=(settings,p)=>settings.minutes[p]*MINUTE;
const copySettings=s=>({...s,minutes:[...s.minutes]});
export function initialState(settings=DEFAULTS){
 const s=validSettings(settings)?copySettings(settings):copySettings(DEFAULTS),duration=durationFor(s,0);
 return {version:1,settings:s,phase:0,status:'ready',duration,remaining:duration,deadline:null,flags:[false,false,false],history:[],notice:null}
}
export function restore(raw){
 if(!raw||raw.version!==1||!validSettings(raw.settings)||!validPhase(raw.phase)||!['ready','running','paused'].includes(raw.status)||!validDuration(raw.duration)||!Number.isFinite(raw.remaining)||raw.remaining<0||raw.remaining>raw.duration||
    (raw.status==='running'?!Number.isFinite(raw.deadline):raw.deadline!==null)||!Array.isArray(raw.flags)||raw.flags.length!==3||!raw.flags.every(x=>typeof x==='boolean')||!Array.isArray(raw.history))return initialState();
 const history=raw.history.filter(e=>e&&validPhase(e.phase)&&wholeMinutes(e.minutes)&&Number.isFinite(e.completedAt)&&typeof e.roundComplete==='boolean').slice(-500);
 const notice=raw.notice&&validPhase(raw.notice.phase)&&['complete','skip'].includes(raw.notice.kind)?{phase:raw.notice.phase,kind:raw.notice.kind}:null;
 return {...raw,settings:copySettings(raw.settings),flags:[...raw.flags],history,notice}
}
export function remainingMs(s,now=Date.now()){
 return Math.max(0,Math.min(s.duration,s.status==='running'?s.deadline-now:s.remaining))
}
export function formatTime(ms){
 const sec=Math.ceil(Math.max(0,ms)/1000);
 return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
}
export function startBlock(s,now=Date.now()){
 if(s.status==='running')return s;
 return {...s,status:'running',deadline:now+s.remaining,notice:null}
}
export function pauseBlock(s,now=Date.now()){
 if(s.status!=='running')return s;
 if(now>=s.deadline)return reconcile(s,now);
 return {...s,status:'paused',remaining:remainingMs(s,now),deadline:null}
}
export function resetBlock(s){
 const duration=durationFor(s.settings,s.phase);
 return {...s,status:'ready',duration,remaining:duration,deadline:null,notice:null}
}
export function changeSettings(s,settings){
 if(!validSettings(settings))return s;
 const next={...s,settings:copySettings(settings)};
 return s.status==='ready'?resetBlock(next):next
}
function advance(s,now,kind){
 const complete=kind==='complete',old=s.phase,next=(old+1)%3;
 const flags=[...s.flags];flags[old]=complete;
 const roundComplete=old===2&&flags.every(Boolean);
 const history=complete?[...s.history,{phase:old,minutes:s.duration/MINUTE,completedAt:s.deadline??now,roundComplete}].slice(-500):s.history;
 const duration=durationFor(s.settings,next);
 const updated={...s,phase:next,status:'ready',duration,remaining:duration,deadline:null,flags:next===0?[false,false,false]:flags,history,notice:{phase:old,kind}};
 // When a background tab wakes long after expiration, pause at the next block.
 // Never silently count a series of unattended rounds.
 if(complete&&s.settings.auto&&now-s.deadline<=5000){
  return {...updated,status:'running',deadline:s.deadline+duration}
 }
 return updated
}
export function skipBlock(s,now=Date.now()){return advance(s,now,'skip')}
export function reconcile(s,now=Date.now()){
 if(s.status==='running'&&now>=s.deadline)return advance(s,now,'complete');
 return s
}
export function dayKey(ms){
 const d=new Date(ms);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
}
export function todayStats(s,now=Date.now()){
 const today=dayKey(now);const entries=s.history.filter(e=>dayKey(e.completedAt)===today);
 return {reading:entries.filter(e=>e.phase===1).reduce((a,e)=>a+e.minutes,0),rounds:entries.filter(e=>e.roundComplete).length}
}
