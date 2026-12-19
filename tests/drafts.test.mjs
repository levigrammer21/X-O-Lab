import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraftStore,draftKey,encodeDraft} from '../xo-drafts.mjs';
const scope={uid:'coach-a',book:'book-b',formation:'form-c',play:'new'};
const memory=()=>{let m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
test('draft survives reopening and does not cross coach, playbook, formation or play',()=>{
 const storage=memory(),write=createDraftStore(()=>storage),read=createDraftStore(()=>storage);
 assert.ok(write.write(scope,{baseline:'a',payload:{name:'Sweep'},pendingId:'unique'}));
 assert.equal(read.read(scope).payload.name,'Sweep'); assert.equal(read.read(scope).pendingId,'unique');
 for(const key of Object.keys(scope)) assert.equal(read.read({...scope,[key]:'different'}),null);
 assert.equal(draftKey({...scope,uid:null}),null);
});
test('success does not delete later unsynced changes and gracefully handles blocked storage',()=>{
 const storage=memory(),draft=createDraftStore(()=>storage);
 draft.write(scope,{baseline:'before',payload:{name:'Updated'}});
 assert.equal(draft.clear(scope,{name:'Old'}),false);
 assert.equal(draft.read(scope).payload.name,'Updated');
 assert.equal(draft.clear(scope,{name:'Updated'}),true);
 assert.equal(draft.read(scope),null);
 const blocked=createDraftStore(()=>{throw Error('full');});
 assert.equal(blocked.read(scope),null);assert.equal(blocked.write(scope,{}),false);
});
test('fingerprints ignore key insertion order but retain route order',()=>{
 assert.equal(encodeDraft({a:2,b:[1,2]}),encodeDraft({b:[1,2],a:2}));
 assert.notEqual(encodeDraft({a:2,b:[1,2]}),encodeDraft({a:2,b:[2,1]}));
});
