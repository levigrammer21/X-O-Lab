const athletes={X:[86,252],LT:[234,246],LG:[277,246],C:[320,246],RG:[363,246],TE:[406,246],QB:[320,294],RB:[320,335]};
const shared={LT:{points:[[221,220],[200,204]],block:true,cue:'Step inside and seal the edge.'},LG:{points:[[268,220],[253,201]],block:true,cue:'Block your inside gap.'},C:{points:[[320,226],[310,203]],block:true,cue:'Snap first, then protect the middle.'},RG:{points:[[371,222],[392,207]],block:true,cue:'Take a play-side step and seal inside.'},TE:{points:[[425,231],[455,211]],block:true,cue:'Reach the edge defender and keep the lane clean.'}};
const plays={
 sweep:{title:'Power Right Sweep',type:'Run',note:'Show the same Power Right look. Block the edge, then let the back turn up outside the tight end.',r:{...shared,X:{points:[[90,220],[124,195]],block:true,cue:'Stalk the corner. Stay between the defender and the ball.'},QB:{points:[[356,294],[392,289]],cue:'Open right and hand to the back in stride.'},RB:{points:[[360,327],[436,305],[496,262],[510,129]],cue:'Take the handoff, follow the tight end, then turn upfield.'}}},
 counter:{title:'Power Right Counter',type:'Run',note:'Sell sweep right before the back cuts left behind the pulling guard.',r:{...shared,RG:{points:[[365,274],[274,280],[191,232],[173,201]],block:true,cue:'Pull behind the center and lead the back through the left lane.'},X:{points:[[91,224],[115,202]],block:true,cue:'Keep the corner outside the cutback lane.'},QB:{points:[[354,292],[330,303],[292,307]],cue:'Show sweep right, then hand back across.'},RB:{points:[[353,322],[327,321],[260,304],[187,250],[172,106]],cue:'Jab right, take the handoff, then follow the pulling guard.'}}},
 pass:{title:'Power Right Play Action',type:'Pass',note:'Show the sweep. The tight end breaks to the corner behind the defender.',r:{...shared,TE:{points:[[413,207],[418,137],[510,62]],cue:'Sell the block with your first step, then break to the corner.'},X:{points:[[95,208],[98,144],[198,108]],cue:'Run the shallow cross as the outlet.'},QB:{points:[[352,292],[377,307],[407,317]],cue:'Fake the sweep, set your feet, and look to the corner.'},RB:{points:[[362,327],[444,293],[504,263]],cue:'Sell the sweep all the way through the fake.'}}}
};
const $=s=>document.getElementById(s);const pos=$('position'),range=$('progress'),playButton=$('play'),speedButton=$('speed');
for(const name of Object.keys(athletes))pos.add(new Option(name,name));
let plan=plays.sweep,fraction=0,speed=1,frame=0,start=null,playing=false;
const svg=(tag,attr={})=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attr))el.setAttribute(k,v);return el;};
const trail=(name,route)=>[athletes[name],...route.points];
function render(){
  const pick=pos.value;
  $('routes').replaceChildren();$('players').replaceChildren();
  for(const [name,route] of Object.entries(plan.r)){
    const selected=pick===name;
    const points=trail(name,route);
    const path=svg('polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:route.block?'#84e0e8':'#ffd275','stroke-width':selected?5:3.5,'stroke-linejoin':'round','stroke-linecap':'round','marker-end':route.block?'url(#block)':'url(#arrow)'});
    const visible=!pick||selected;
    let x=points[0][0],y=points[0][1];
    if(visible){
      $('routes').append(path);
      const p=path.getPointAtLength(path.getTotalLength()*fraction);x=p.x;y=p.y;
    }
    const g=svg('g',{opacity:visible?1:.28});
    g.append(svg('circle',{cx:x,cy:y,r:17,fill:selected?'#fbd079':'#162421',stroke:selected?'#fff4cb':'#ebf3df','stroke-width':2}));
    const text=svg('text',{x,y:y+4,'text-anchor':'middle',fill:selected?'#2a1a06':'#fff6dd','font-size':12,'font-weight':800});text.textContent=name;g.append(text);$('players').append(g);
  }
  range.value=Math.round(fraction*1000);
}
function showCue(){const pick=pos.value;$('cue').textContent=pick?pick+': '+plan.r[pick].cue:plan.note;}
function stop(){playing=false;cancelAnimationFrame(frame);start=null;playButton.textContent=fraction>=1?'Replay':'Play';}
function tick(time){if(!playing)return;if(start!==null)fraction=Math.min(1,fraction+(time-start)*speed/4200);start=time;render();if(fraction<1)frame=requestAnimationFrame(tick);else stop();}
playButton.addEventListener('click',()=>{if(playing){stop();return;}if(fraction>=1)fraction=0;playing=true;playButton.textContent='Pause';frame=requestAnimationFrame(tick);});
speedButton.addEventListener('click',()=>{speed=speed===1?.5:1;speedButton.textContent=speed===1?'1×':'½×';speedButton.setAttribute('aria-pressed',speed===.5);});
range.addEventListener('input',()=>{stop();fraction=Number(range.value)/1000;render();});
pos.addEventListener('change',()=>{render();showCue();});
for(const b of document.querySelectorAll('[data-play]'))b.addEventListener('click',()=>{stop();fraction=0;plan=plays[b.dataset.play];for(const other of document.querySelectorAll('[data-play]'))other.setAttribute('aria-pressed',other===b);$('title').textContent=plan.title;$('play-type').textContent=plan.type;showCue();render();});
showCue();render();
