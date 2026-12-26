import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULTS,PRESETS,initialState,restore,remainingMs,formatTime,startBlock,pauseBlock,resetBlock,changeSettings,skipBlock,reconcile,todayStats} from '../dist/engine.mjs';
const now=new Date(2026,11,26,8).getTime();
test('default rhythm is 10 / 25 / 5 and custom deep preset is 10 / 50 / 5',()=>{
 let s=initialState();assert.deepEqual(s.settings.minutes,[10,25,5]);assert.equal(formatTime(s.remaining),'10:00');
 s=changeSettings(s,{...DEFAULTS,minutes:PRESETS.deep});assert.deepEqual(s.settings.minutes,[10,50,5]);
 s=startBlock(s,now);s=reconcile(s,now+600000);assert.equal(s.phase,1);assert.equal(s.status,'ready');assert.equal(formatTime(s.remaining),'50:00');
});
test('deadline timer survives refresh; pause and resume conserve elapsed time',()=>{
 let s=startBlock(initialState(),now);s=restore(JSON.parse(JSON.stringify(s)));
 assert.equal(remainingMs(s,now+65000),535000);s=pauseBlock(s,now+65000);assert.equal(s.status,'paused');assert.equal(remainingMs(s,now+700000),535000);
 s=startBlock(s,now+700000);assert.equal(s.deadline,now+1235000);assert.equal(reconcile(s,now+1234999),s);s=reconcile(s,now+1235000);assert.equal(s.phase,1);assert.equal(s.history.length,1);
});
test('complete rounds count only fully completed blocks; repeats have no fake history',()=>{
 let s=initialState({minutes:[1,2,1],auto:false,sound:false});let t=now;
 for(const m of [1,2,1]){s=startBlock(s,t);t+=m*60000;s=reconcile(s,t)}
 assert.deepEqual(todayStats(s,t),{reading:2,rounds:1});assert.equal(s.phase,0);assert.equal(s.history.length,3);
 s=skipBlock(s,t);s=startBlock(s,t);t+=120000;s=reconcile(s,t);s=startBlock(s,t);t+=60000;s=reconcile(s,t);
 assert.deepEqual(todayStats(s,t),{reading:4,rounds:1});assert.equal(s.history.length,5);
 assert.deepEqual(todayStats(s,t+86400000),{reading:0,rounds:0});
});
test('changing rhythm during an active block affects only future durations or reset',()=>{
 let s=startBlock(initialState(),now);s=changeSettings(s,{...DEFAULTS,minutes:[5,50,10]});
 assert.equal(s.duration,600000);assert.equal(s.deadline,now+600000);
 assert.equal(resetBlock(s).duration,300000);s=reconcile(s,now+600000);assert.equal(s.duration,3000000);
});
test('auto-start happens at timely deadline but missed deadlines wait without fabricating work',()=>{
 let s=startBlock(initialState({...DEFAULTS,auto:true}),now);s=reconcile(s,now+600100);
 assert.equal(s.status,'running');assert.equal(s.phase,1);assert.equal(s.deadline,now+600000+1500000);
 s=reconcile(s,s.deadline+120000);assert.equal(s.status,'ready');assert.equal(s.phase,2);assert.equal(s.history.length,2);
});
test('invalid saved state and invalid settings are rejected; reset does not log',()=>{
 const s=initialState();assert.deepEqual(restore({version:1,settings:{minutes:[0,25,5],auto:false,sound:false}}),s);
 assert.equal(changeSettings(s,{...DEFAULTS,minutes:[-1,4,4]}),s);assert.equal(resetBlock(startBlock(s,now)).history.length,0)
});
test('ambient motion is optional for legacy sessions and persists when disabled',()=>{
 const old=initialState();assert.equal(restore(JSON.parse(JSON.stringify(old))).settings.motion,undefined);
 const updated=changeSettings(old,{...old.settings,motion:false});
 assert.equal(restore(JSON.parse(JSON.stringify(updated))).settings.motion,false);
 assert.equal(changeSettings(updated,{...updated.settings,motion:'off'}),updated);
});
