import {PHASES,DEFAULTS,PRESETS,initialState,restore,remainingMs,formatTime,startBlock,pauseBlock,resetBlock,changeSettings,skipBlock,reconcile,todayStats} from './engine.mjs';
const $=id=>document.getElementById(id),KEY='schole-timer-v1',THEME='schole-theme';
let storageOK=true;
function read(){try{const raw=localStorage.getItem(KEY);return raw?restore(JSON.parse(raw)):initialState()}catch{storageOK=false;return initialState()}}
let state=read(),audioContext=null,lastTime='',lastDay='';
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true}catch{storageOK=false}}
function setText(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text}
function announce(text){setText('announcement',text)}
function tone(){
 if(!state.settings.sound||!audioContext||audioContext.state!=='running')return;
 try{const osc=audioContext.createOscillator(),gain=audioContext.createGain(),at=audioContext.currentTime;
  osc.type='sine';osc.frequency.value=660;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.09,at+.025);gain.gain.exponentialRampToValueAtTime(.001,at+.55);osc.connect(gain);gain.connect(audioContext.destination);osc.start(at);osc.stop(at+.6)
 }catch{}
}
function unlockAudio(){
 if(!state.settings.sound)return;
 try{if(!audioContext){const Context=window.AudioContext||window.webkitAudioContext;if(Context)audioContext=new Context()}audioContext?.resume().catch(()=>{})}catch{}
}
function renderTime(now=Date.now()){
 const remain=remainingMs(state,now),time=formatTime(remain);
 if(lastTime!==time){setText('timer',time);$('timer').classList.toggle('wide-time',time.length>5);document.title=state.status==='running'?time+' · '+PHASES[state.phase]+' · Scholē':'Scholē — A little room for attention';lastTime=time}
 $('progressCircle').setAttribute('stroke-dashoffset',String(1156.106*(1-remain/state.duration)));
 const day=new Date(now).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
 if(day!==lastDay){lastDay=day;renderStats(now)}
}
function renderStats(now=Date.now()){
 const totals=todayStats(state,now);
 const read=$('readingTotal');read.replaceChildren(document.createTextNode(String(totals.reading)));const unit=document.createElement('span');unit.textContent='m';read.append(unit);
 setText('roundsTotal',String(totals.rounds));
 setText('todayDate','TODAY · '+new Date(now).toLocaleDateString(undefined,{month:'short',day:'numeric'}).toUpperCase());
}
function render(){
 const running=state.status==='running';
 document.documentElement.dataset.phase=String(state.phase);document.documentElement.dataset.running=String(running);document.documentElement.dataset.motion=state.settings.motion===false?'off':'on';themeLabel();
 setText('phaseTitle',PHASES[state.phase]);
 setText('stateText',running?'In progress':state.status==='paused'?'Paused':'Ready');$('stateChip').dataset.status=state.status;
 setText('startLabel',running?'Pause':state.status==='paused'?'Resume':'Start');$('start').setAttribute('aria-label',(running?'Pause':state.status==='paused'?'Resume':'Start')+' '+PHASES[state.phase].toLowerCase());$('playIcon').toggleAttribute('hidden',running);$('pauseIcon').toggleAttribute('hidden',!running);
 $('reset').disabled=state.status==='ready'&&!state.notice&&state.duration===state.settings.minutes[state.phase]*60000;
 $('notice').hidden=!state.notice||state.notice.kind!=='complete';if(state.notice?.kind==='complete')setText('notice',PHASES[state.notice.phase]+' complete.');
 for(const row of document.querySelectorAll('.phase-row[data-phase]')){
  const current=Number(row.dataset.phase)===state.phase;
  row.dataset.current=String(current);row.dataset.done=String(state.flags[Number(row.dataset.phase)]);if(current)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current')
 }
 for(const [id,i] of [['agentMinutes',0],['readMinutes',1],['breakMinutes',2]])setText(id,String(state.settings.minutes[i]));
 if(!$('settingsDialog').open)renderPresetInputs(state.settings.minutes,state.settings.auto);
 document.querySelector('.privacy-line span').textContent=storageOK?'Rhythm and history saved in this browser only.':'Browser storage unavailable. The timer still works, but history may not survive a refresh.';
 lastTime='';renderTime();renderStats();
}
function commit(next,message){
 if(next===state)return;
 state=next;persist();render();if(message)announce(message)
}
function tick(now=Date.now(),allowTone=true){
 const before=state,next=reconcile(state,now);
 if(next!==before){
  commit(next,PHASES[before.phase]+' complete. '+PHASES[next.phase]+(next.status==='running'?' started.':' is ready.'));
  if(allowTone&&now-before.deadline<10000)tone();
 }else renderTime(now)
}
$('start').addEventListener('click',()=>{
 tick();unlockAudio();
 if(state.status==='running')commit(pauseBlock(state),PHASES[state.phase]+' paused.');
 else commit(startBlock(state),PHASES[state.phase]+' started.')
});
$('reset').addEventListener('click',()=>{tick();commit(resetBlock(state),PHASES[state.phase]+' reset.')});
$('skip').addEventListener('click',()=>{
 tick();const old=state.phase,next=skipBlock(state);commit(next,PHASES[old]+' skipped. '+PHASES[next.phase]+' is ready.')
});
function setRhythm(settings,message){
 tick();const before=state;commit(changeSettings(state,settings),message||(before.status==='ready'?'Rhythm updated.':'Rhythm updated for future blocks.'));if(before.status!=='ready'){setText('notice','New rhythm will apply to future blocks.');$('notice').hidden=false}
}
const settingIds=['setAgent','setRead','setBreak'];
function renderPresetInputs(minutes,auto){
 const valid=minutes.every(n=>Number.isInteger(n)&&n>=1&&n<=120);
 setText('cycleLength',valid?minutes.reduce((a,b)=>a+b,0)+' minutes per round':'Enter 1–120 minutes');
 setText('autoIndicator',auto?'Auto-start enabled':'Manual transitions');
 for(const b of document.querySelectorAll('[data-preset]'))b.setAttribute('aria-pressed',String(PRESETS[b.dataset.preset].every((v,i)=>v===minutes[i])));
}
function updateDraft(){renderPresetInputs(settingIds.map(id=>$(id).valueAsNumber),$('setAuto').checked)}
for(const b of document.querySelectorAll('[data-preset]'))b.addEventListener('click',()=>{PRESETS[b.dataset.preset].forEach((n,i)=>$(settingIds[i]).value=n);updateDraft()});
for(const id of settingIds)$(id).addEventListener('input',updateDraft);$('setAuto').addEventListener('change',updateDraft);
function openSettings(){
 $('setAgent').value=state.settings.minutes[0];$('setRead').value=state.settings.minutes[1];$('setBreak').value=state.settings.minutes[2];$('setAuto').checked=state.settings.auto;$('setSound').checked=state.settings.sound;$('setMotion').checked=state.settings.motion!==false;updateDraft();$('settingsDialog').showModal()
}
$('settingsTop').addEventListener('click',openSettings);$('closeSettings').addEventListener('click',()=>$('settingsDialog').close());
$('settingsForm').addEventListener('submit',event=>{
 event.preventDefault();if(!$('settingsForm').reportValidity())return;
 const s={minutes:[$('setAgent').valueAsNumber,$('setRead').valueAsNumber,$('setBreak').valueAsNumber],auto:$('setAuto').checked,sound:$('setSound').checked,motion:$('setMotion').checked};
 setRhythm(s,'Rhythm saved.');unlockAudio();$('settingsDialog').close()
});
function themeLabel(){const isDark=document.documentElement.dataset.theme==='dark';$('theme').setAttribute('aria-label',isDark?'Switch to light theme':'Switch to dark theme');document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--base').trim()}
$('theme').addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem(THEME,next)}catch{}themeLabel()});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',event=>{try{if(!localStorage.getItem(THEME)){document.documentElement.dataset.theme=event.matches?'dark':'light';themeLabel()}}catch{}});
if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){
 $('fullscreen').hidden=false;
 $('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{announce('Fullscreen is unavailable in this browser.')}});
 document.addEventListener('fullscreenchange',()=>{$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen');$('fullscreen').title=document.fullscreenElement?'Exit fullscreen':'Fullscreen'});
}
window.addEventListener('storage',event=>{if(event.key===KEY&&event.newValue){try{state=restore(JSON.parse(event.newValue));tick(Date.now(),false);render()}catch{}}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
window.addEventListener('focus',()=>tick());
tick(Date.now(),false);themeLabel();render();setInterval(tick,250);
