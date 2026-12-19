import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildGameDay,makeOfflineGameDay,readGameDays,writeGameDay,removeGameDay,wristbandRows,wristbandSize} from '../xo-gameday.mjs';
const book={id:'eight',name:'Stroud'};
const buckets=[['opening','Opening Script','First calls'],['short','3rd & Short','Need 1–3']];
const sheet={notes:{short:'Use vs a wide front'},opening:['s','s','missing','image-note'],short:['c','s']};
const pool=[{id:'s',name:'Right Sweep',data:{players:[{id:'test'}]}},{id:'c',name:'Counter',kind:'image',url:'not-a-url'},{id:'image-note',name:'Note',kind:'image',isPlay:false}];
const deck=()=>buildGameDay(book,buckets,sheet,pool);
test('one number per play across situations, ignores duplicate, missing and note entries',()=>{
 const d=deck();
 assert.deepEqual(d.calls.map(p=>[p.number,p.name]),[[1,'Right Sweep'],[2,'Counter']]);
 assert.deepEqual(d.groups.map(g=>g.numbers),[[1],[2,1]]);
 assert.equal(d.groups[1].note,'Use vs a wide front');
 assert.deepEqual(wristbandRows(d.calls,new Set([2])).map(p=>p.number),[2]);
});
test('only same-auth-user offline deck is returned; updates/removals stay local',async()=>{
 const values=new Map();
 const fake={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)};
 const copy=await makeOfflineGameDay(deck());
 assert.equal(copy.unavailable,1);
 assert.equal(copy.calls[1].url,null);
 assert.equal(writeGameDay(fake,null,copy),false);
 assert.equal(writeGameDay(fake,'you',copy),true);
 assert.deepEqual(readGameDays(fake,'stranger'),[]);
 assert.deepEqual(readGameDays(fake,null),[]);
 assert.deepEqual(readGameDays(fake,'you'),[JSON.parse(JSON.stringify(copy))]);
 assert.equal(writeGameDay(fake,'you',{...copy,name:'Updated'}),true);
 assert.deepEqual(readGameDays(fake,'you').map(v=>v.name),['Updated']);
 assert.equal(removeGameDay(fake,'you','eight'),true);
 assert.deepEqual(readGameDays(fake,'you'),[]);
});
test('limits wristband dimensions and preserves numbers up to 18',()=>{
 const calls=Array.from({length:24},(_,i)=>({number:i+1}));
 assert.deepEqual(wristbandSize('4.5','2.75'),{w:4.5,h:2.75});
 assert.equal(wristbandSize('2','2.75'),null);
 assert.equal(wristbandSize('4.5','10'),null);
 assert.deepEqual(wristbandRows(calls,new Set(calls.map(c=>c.number))),calls.slice(0,18));
});
