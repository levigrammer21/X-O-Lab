const prefix = 'xo:gameday:v1:';
const cacheKey = uid => prefix + encodeURIComponent(uid);
export const WRISTBAND_MAX = 18;

export function buildGameDay(playbook, buckets, sheet, pool) {
  const byId = new Map(pool.map(play => [play.id, play]));
  const unique = new Map();
  const groups = buckets.map(([id, name, hint]) => {
    const numbers = [];
    for (const playId of sheet[id] || []) {
      const source = byId.get(playId);
      if (!source || (source.kind === 'image' && source.isPlay === false)) continue;
      if (!unique.has(playId)) {
        const {id, name, description, formationName, setName, playType, data, kind, url} = source;
        unique.set(playId, {id, name, description, formationName, setName, playType, data, kind, url, number: unique.size + 1});
      }
      const number = unique.get(playId).number;
      if (!numbers.includes(number)) numbers.push(number);
    }
    return {id, name, hint, numbers, note: sheet.notes?.[id] || ''};
  }).filter(group => group.numbers.length || group.note);
  return {id: playbook.id, name: playbook.name, groups, calls: [...unique.values()]};
}

export function readGameDays(storage, uid) {
  if (!uid) return [];
  try {
    const cached = JSON.parse(storage.getItem(cacheKey(uid)) || '[]');
    return cached.filter(deck => deck && deck.savedAt && Array.isArray(deck.calls) && Array.isArray(deck.groups));
  } catch { return []; }
}

export function writeGameDay(storage, uid, deck) {
  if (!uid || !deck.calls.length) return false;
  const other = readGameDays(storage, uid).filter(value => value.id !== deck.id);
  try { storage.setItem(cacheKey(uid), JSON.stringify([deck, ...other])); return true; }
  catch { return false; }
}

export function removeGameDay(storage, uid, id) {
  if (!uid) return false;
  try {
    storage.setItem(cacheKey(uid), JSON.stringify(readGameDays(storage, uid).filter(v => v.id !== id)));
    return true;
  } catch { return false; }
}

const safeImage = value => typeof value === 'string' && (/^https:\/\//i.test(value) || /^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(value)) ? value : '';
export async function makeOfflineGameDay(deck) {
  let unavailable = 0;
  const calls = await Promise.all(deck.calls.map(async call => {
    if (call.kind !== 'image') return call;
    const url = safeImage(call.url);
    if (url.startsWith('data:')) return {...call, url};
    try {
      if (!url) throw new Error('No image');
      const response = await fetch(url, {signal: AbortSignal.timeout(5000)});
      if (!response.ok) throw new Error('Image unavailable');
      const blob = await response.blob();
      if (blob.size > 3e6 || !['image/png','image/jpeg','image/gif','image/webp'].includes(blob.type)) throw new Error('Unsupported image');
      const bytes = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      const scale = Math.min(1200 / bytes.width, 850 / bytes.height, 1);
      canvas.width = Math.max(1, Math.round(bytes.width * scale));
      canvas.height = Math.max(1, Math.round(bytes.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bytes, 0, 0, canvas.width, canvas.height);
      bytes.close?.();
      return {...call, url: canvas.toDataURL('image/jpeg', .76)};
    } catch { unavailable++; return {...call, url: null}; }
  }));
  return {...deck, calls, unavailable, savedAt: Date.now()};
}

const displayNumber = n => String(n).padStart(2, '0');
const make = (tag, cls, value) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (value != null) el.textContent = String(value);
  return el;
};
const button = (label, cls, action) => {
  const node=make('button', cls, label);
  node.type='button';
  node.addEventListener('click', action);
  return node;
};
const label = (text, control) => {
  const el=make('label', 'gd-setting');
  el.append(make('span', '', text), control);
  return el;
};
export function wristbandSize(width, height) {
  const w=Number(width), h=Number(height);
  return w>=2.5 && w<=7 && h>=1.5 && h<=5 ? {w,h} : null;
}
export function wristbandRows(calls, selected) {
  return calls.filter(c => selected.has(c.number)).slice(0,WRISTBAND_MAX);
}
function printWristband(deck, calls, {w,h}) {
  const prior=document.getElementById('gd-print');
  prior?.remove();
  const print=make('section');
  print.id='gd-print';
  print.style.setProperty('--gd-print-width', w + 'in');
  print.style.setProperty('--gd-print-height', h + 'in');
  const card=make('div','gd-print-card');
  const top=make('header','gd-print-title',deck.name);
  const grid=make('div','gd-print-grid');
  grid.style.setProperty('--gd-print-cols', calls.length>12?3:2);
  grid.style.setProperty('--gd-print-rows', Math.ceil(calls.length/(calls.length>12?3:2)));
  for (const call of calls) {
    const cell=make('div','gd-print-call');
    cell.append(make('b','',displayNumber(call.number)),make('span','',call.name));
    grid.append(cell);
  }
  card.append(top,grid);
  print.append(make('p','gd-print-tip','Print at Actual size (100%). Turn off headers and footers. Cut along the border.'),card);
  document.body.append(print);
  document.body.classList.add('gd-printing');
  const cleanup=()=>{
    document.body.classList.remove('gd-printing');
    print.remove();
  };
  window.addEventListener('afterprint', cleanup, {once:true});
  window.print();
}

export function mountGameDay(root, deck, {renderDiagram, onSave, onRemove} = {}) {
  let groupId = 'all';
  let mode='list';
  let selectedCall=null;
  let chosen=new Set(deck.calls.slice(0, WRISTBAND_MAX).map(call=>call.number));
  let width='4.50',height='2.75';
  const status=make('p','gd-tip');
  status.setAttribute('role','status');
  const callByNumber=new Map(deck.calls.map(call=>[call.number,call]));
  const group=()=>deck.groups.find(row=>row.id===groupId);
  const draw=()=>{
    const header=make('div','gd-intro');
    header.append(make('span','gd-kicker',deck.savedAt?'OFFLINE COPY':'SIDELINE MODE'),make('h2','',deck.name),make('p','gd-tip',deck.savedAt?'Saved on '+new Date(deck.savedAt).toLocaleString()+' on this device.':'Pick a situation, then tap a call to see its diagram.'));
    const actions=make('div','gd-actions');
    if(mode==='list'){
      actions.append(button('Wristband', 'gd-action', ()=>{mode='wrist';draw();}));
      if(onSave){
        actions.append(button('Save for offline', 'gd-action', async event=>{
          const save=event.currentTarget;
          save.disabled=true;
          status.textContent='Saving play diagrams to this device…';
          try {status.textContent=await onSave();}
          catch {status.textContent='Could not save an offline copy.';}
          save.disabled=false;
        }));
      }
      if(onRemove) actions.append(button('Remove offline copy', 'gd-action', ()=>{if(window.confirm('Remove this offline copy from this device?')) onRemove();}));
      header.append(actions,status);
      const filters=make('div','gd-filters');
      filters.setAttribute('aria-label','Game situations');
      const options=[{id:'all',name:'All calls'},...deck.groups];
      for(const option of options){
        const tab=button(option.name,'gd-filter',()=>{groupId=option.id;draw();root.querySelector('[aria-pressed="true"]')?.focus();});
        tab.setAttribute('aria-pressed',String(option.id===groupId));
        filters.append(tab);
      }
      const list=make('div','gd-calls');
      const active=group();
      if(active?.note) list.append(make('p','gd-situation-note',active.note));
      const visible=active?active.numbers.map(n=>callByNumber.get(n)).filter(Boolean):deck.calls;
      if(!visible.length) list.append(make('p','gd-tip','No calls in this situation yet. Add plays in the Call Sheet.'));
      for(const call of visible){
        const item=button('','gd-call',()=>{selectedCall=call;mode='diagram';draw();root.querySelector('.gd-back')?.focus();});
        const title=make('span','gd-call-info');
        title.append(make('strong','',call.name),make('small','',[call.formationName,call.setName,call.playType?.toUpperCase()].filter(Boolean).join(' · ')));
        item.append(make('b','gd-num',displayNumber(call.number)), title);
        list.append(item);
      }
      root.replaceChildren(header,filters,list);
    }else{
      header.prepend(button('‹ Back to calls','gd-action gd-back',()=>{mode='list';draw();root.querySelector('.gd-call')?.focus();}));
      if(mode==='diagram'){
        const panel=make('article','gd-figure');
        panel.append(make('h3','','#'+displayNumber(selectedCall.number)+' '+selectedCall.name));
        let src=selectedCall.kind==='image'?safeImage(selectedCall.url):'';
        if(selectedCall.kind!=='image'){
          try{src=renderDiagram(selectedCall);}catch{}
        }
        if(src){
          const diagram=make('img','gd-diagram');
          diagram.src=src;
          diagram.alt='Play diagram for '+selectedCall.name;
          diagram.addEventListener('error',()=>{diagram.replaceWith(make('p','gd-tip','Diagram unavailable on this device.'));},{once:true});
          panel.append(diagram);
        }else panel.append(make('p','gd-tip','Diagram unavailable on this device.'));
        if(selectedCall.description) panel.append(make('p','gd-situation-note',selectedCall.description));
        root.replaceChildren(header,panel);
      }else{
        const panel=make('section','gd-wrist');
        panel.append(make('h3','','Print a wristband insert'),make('p','gd-tip','Select up to 18 calls (12–18 fits most lists). Numbers match Game Day. Measure your sleeve and print at 100%.'));
        const fields=make('div','gd-settings');
        const input=(value,min,max,change)=>{
          const el=make('input');el.type='number';el.min=min;el.max=max;el.step='.05';el.value=value;el.addEventListener('input',()=>change(el.value));return el;
        };
        fields.append(label('Width (in)',input(width,2.5,7,value=>width=value)),label('Height (in)',input(height,1.5,5,value=>height=value)));
        const count=make('p','gd-tip',chosen.size+' selected');
        count.setAttribute('role','status');
        const list=make('div','gd-picks');
        for(const call of deck.calls){
          const field=make('label','gd-pick');
          const box=make('input');
          box.type='checkbox';
          box.checked=chosen.has(call.number);
          box.addEventListener('change',()=>{
            if(box.checked && chosen.size>=WRISTBAND_MAX){box.checked=false;count.textContent='18 selected. Uncheck a call first.';return;}
            if(box.checked) chosen.add(call.number);else chosen.delete(call.number);
            count.textContent=chosen.size+' selected';
          });
          field.append(box,make('b','gd-num',displayNumber(call.number)),make('span','',call.name));
          list.append(field);
        }
        panel.append(fields,count,list,button('Print insert','gd-action gd-primary',()=>{
          const size=wristbandSize(width,height);
          if(!chosen.size||!size){count.textContent=chosen.size?'Enter a width from 2.5–7 inches and a height from 1.5–5 inches.':'Select at least one call.';return;}
          printWristband(deck,wristbandRows(deck.calls,chosen),size);
        }));
        root.replaceChildren(header,panel);
      }
    }
    root.scrollTop=0;
  };
  draw();
}
