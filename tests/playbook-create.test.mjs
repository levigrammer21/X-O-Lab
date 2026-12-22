import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const handler=page.slice(page.indexOf('let creatingPlaybook=false;'),page.indexOf('window.openPlaybookMenu ='));
function fixture(options={}){
  const nodes=Object.fromEntries(['npbStatus','npbName','npbCode','npbDesc','npbCreate'].map(id=>[id,{hidden:true,value:'',style:{},focus(){},addEventListener(){}}]));
  nodes.npbName.value='Spring 2027';
  const writes=[], playbooks=options.playbooks||[];
  let closed=false, rendered=false;
  const c={window:{},document:{getElementById:id=>nodes[id]},navigator:{onLine:options.online??true},
    canEdit:true,accountOwnerId:()=> 'user:synthetic',canCreateUnlimited:()=>options.pro??true,
    canCustomizeCodes:()=>options.pro??true,ownsPlaybook:()=>true,
    playbooks,genViewCode:()=> 'TEST22',findPlaybookByCode:options.find||(()=>null),pbCol:()=>{},
    addDoc:async (_,record)=>{writes.push(record);return options.add?await options.add():{id:'synthetic'}},
    setTimeout,clearTimeout,console:{error(){}},closeSheet:()=>{closed=true},renderPlaybooks:()=>{rendered=true},toast(){}};
  vm.runInNewContext(handler,c);
  return {create:c.window.addPlaybook,nodes,writes,playbooks,closed:()=>closed,rendered:()=>rendered};
}
test('the New Playbook button creates one book, renders it and closes the sheet',async()=>{
  let release;const f=fixture({add:()=>new Promise(resolve=>release=resolve)});
  const first=f.create(); await Promise.resolve();
  assert.equal(f.nodes.npbCreate.disabled,true);
  await f.create(); assert.equal(f.writes.length,1);
  release({id:'synthetic'});await first;
  assert.equal(f.writes[0].name,'Spring 2027');
  assert.equal(f.writes[0].viewCode,'TEST22');
  assert.equal(f.writes[0].ownerId,'user:synthetic');
  assert.equal(f.playbooks[0].id,'synthetic');
  assert.ok(f.closed()&&f.rendered());
});
test('blocked lookup or save is visible and retains typed fields',async()=>{
  const denied=()=>{throw Object.assign(new Error('denied'),{code:'permission-denied'})};
  for(const options of [{find:denied},{add:denied}]){
    const f=fixture(options);await f.create();
    assert.match(f.nodes.npbStatus.textContent,/sign out and back in/i);
    assert.equal(f.nodes.npbStatus.hidden,false);
    assert.equal(f.nodes.npbName.value,'Spring 2027');
    assert.equal(f.nodes.npbCreate.disabled,false);
  }
});
test('limits, collision and offline never send a write',async()=>{
  for(const [opts,pattern] of [[{pro:false,playbooks:[{}]},/one playbook/],[{online:false},/offline/],[{find:()=>({})},/already taken/]]){
    const f=fixture(opts);
    if(opts.find)f.nodes.npbCode.value='ABC';
    await f.create();assert.match(f.nodes.npbStatus.textContent,pattern);assert.equal(f.writes.length,0);
  }
});
