import assert from 'node:assert/strict';
import {makePlayTimeline} from './editor-playback.mjs';
let time=0, sequence=0, last;
const timers=new Map();
const timeline=makePlayTimeline({
  now:()=>time,draw:p=>{last=p;},status:()=>{},
  request(fn){timers.set(++sequence,fn); return sequence;},
  cancel(id){timers.delete(id);}
});
function advance(ms){
  time+=ms;
  const batch=[...timers.values()];timers.clear();
  batch.forEach(fn=>fn(time));
}
assert.equal(timeline.state().phase,'idle');
timeline.play();advance(840);
assert.equal(last,.2);
timeline.setRate(.5);advance(840);
assert.ok(Math.abs(last-.3)<1e-9);
timeline.pause();advance(10000);
assert.equal(timeline.state().phase,'paused');
assert.ok(Math.abs(last-.3)<1e-9);
timeline.seek(.75);
assert.equal(last,.75);
timeline.play();advance(2100);
assert.equal(last,1);
assert.equal(timeline.state().phase,'ended');
timeline.play();advance(420);
assert.equal(last,.05);
timeline.reset();advance(420);
assert.equal(timeline.state().phase,'idle');
assert.equal(timers.size,0);
console.log('play, half speed, pause, seek, resume, replay, and cancellation pass');
