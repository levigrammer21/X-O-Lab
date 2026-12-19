import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const snippet="// Teaching view and same-formation play series."+html.split('// Teaching view and same-formation play series.')[1].split('function lockedPlayPlayers')[0];
function harness(canEdit=true){
  const elements=new Map(), get=id=>{
    if(!elements.has(id))elements.set(id,{value:'',children:[],setAttribute(){},classList:{toggle(){}},replaceChildren(){this.children=[];},append(...x){this.children.push(...x);},addEventListener(_e,f){this.handle=f;},showModal(){this.open=true;},close(){this.open=false;},querySelector(){return this;},remove(){},querySelectorAll(){return this.children;}});
    return elements.get(id);
  };
  const p={name:'Sweep',id:'sweep',kind:'drawn',description:'Hit the edge',playType:'run',data:{players:[{id:'left',pos:'WR',x:10},{id:'right',pos:'WR',x:50}],routes:[{playerId:'left',segments:[{type:'block'}]},{playerId:'right',segments:[{type:'route'}]}],zones:[]}};
  const effects=[];
  const c=vm.createContext({document:{getElementById:get,createElement(){return get(Symbol());}},window:{},console,
    ePlayers:p.data.players,eRoutes:p.data.routes,eZones:[{playerId:'left'},{playerId:'right'}],canEdit,activeRoute:null,
    stopRouteAnimation(){},drawAll(){},renderPlays(){},commitRoute(){}, currentPlay:p,plays:[p],
    currentPlaybook:{id:'book'},currentFormation:{id:'form'},async saveCurrentPlay(){return true;},enforceLimit(){return true;},
    nextOrder:()=>3,plCol:(...x)=>x,doc:(_col,id)=>({id:id||'counter'}),db:{},
    writeBatch:()=>({update:(r,d)=>effects.push(['update',r,d]),set:(r,d)=>effects.push(['set',r,d]),commit:async()=>{}}),
    toast(){},Event});
  c.window.openPlay=id=>effects.push(['open',id]);
  vm.runInContext(snippet,c);
  return {p,c,get,effects,run:s=>vm.runInContext(s,c)};
}
test('position and cue are non-destructive, explicit full diagram restores routes/zones',()=>{
  const {run,get}=harness();
  run("resetPlaybookExtras({positionCues:[{playerId:'right',text:'Break outside'}]});window.focusPlayPosition('right');");
  assert.equal(run("positionFocusRoutes(eRoutes).map(x=>x.playerId).join(',')"),'right');
  assert.equal(run("positionFocusZones(eZones).map(x=>x.playerId).join(',')"),'right');
  assert.equal(get('xoFocusLabel').textContent,'WR 2 · Break outside');
  assert.equal(run("JSON.stringify(playbookExtras().positionCues)"),'[{"playerId":"right","text":"Break outside"}]');
  run('window.focusPlayPosition(null)');
  assert.equal(run("positionFocusRoutes(eRoutes).length"),2);
  assert.equal(get('xoFullDiagramBtn').hidden,true);
});
test('coach variation copies play data and shares source series in one batch',async()=>{
  const {p,run,get,effects}=harness();
  get('xoVariationName').value='Counter';get('xoSeriesName').value='Sweep Family';
  await run('window.createRelatedPlay()');
  assert.deepEqual(effects.map(x=>x[0]),['update','set','open']);
  assert.equal(effects[0][2]['data.series'].name,'Sweep Family');
  assert.equal(effects[1][2].data.series.id,p.id);
  assert.notEqual(effects[1][2].data.routes,p.data.routes);
  assert.equal(effects[1][2].data.routes[0].segments[0].type,'block');
  assert.equal(effects[1][2].name,'Counter');
  assert.equal(effects[1][2].playType,'run');
  assert.equal(effects[2][1],'counter');
});
test('viewer cannot create a variation or edit cues',async()=>{
  const {run,get,effects}=harness(false);
  run("resetPlaybookExtras({series:{id:'sweep',name:'Sweep Family'}});window.openPlaySeries()");
  assert.equal(get('xoSeriesForm').hidden,true);
  await run('window.createRelatedPlay()');
  assert.equal(effects.length,0);
});
