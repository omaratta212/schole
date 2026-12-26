import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('immersive stage has three atmospheres, controls, a drawer and circular progress and motion',()=>{
 const html=read('dist/index.html'),css=read('dist/style.css');
 for(const cls of ['scene-agents','scene-reading','scene-break'])assert.ok(html.includes(cls));
 for(const id of ['timer','start','reset','skip','phaseTitle','progressCircle','settingsDialog','settingsTop','setRead','readingTotal','fullscreen'])assert.ok(html.includes('id="'+id+'"'));
 assert.match(css,/\[data-phase="0"\].*scene-agents/);
 assert.match(css,/\[data-phase="1"\].*scene-reading/);
 assert.match(css,/\[data-phase="2"\].*scene-break/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.doesNotMatch(html,/class="sidebar"/);
 assert.doesNotMatch(html,/id="phaseDescription"/);
 for(const cls of ['turning-page','agent-network','breath-orbit'])assert.ok(html.includes(cls));
 assert.match(css,/animation-play-state:running/);
 assert.match(css,/animation-play-state:paused/);
});
