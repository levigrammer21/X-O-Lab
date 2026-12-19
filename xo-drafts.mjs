const PREFIX='xo-playbook:draft:v1:';
export function draftKey({uid,book,formation,play}) {
  if (![uid,book,formation,play].every(x=>typeof x==='string'&&x)) return null;
  return PREFIX+JSON.stringify([uid,book,formation,play]);
}
export function encodeDraft(value) {
  return JSON.stringify(value,(_,item)=>item&&typeof item==='object'&&!Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])) : item);
}
export function createDraftStore(storage) {
  return {
    read(context) {
      const key=draftKey(context); if(!key)return null;
      try {
        const value=JSON.parse(storage().getItem(key));
        return value?.version===1&&value.payload&&typeof value.baseline==='string'?value:null;
      }catch{return null;}
    },
    write(context,draft) {
      const key=draftKey(context); if(!key)return false;
      try{storage().setItem(key,JSON.stringify({...draft,version:1,updatedAt:Date.now()}));return true;}
      catch{return false;}
    },
    clear(context, expected) {
      const key=draftKey(context);if(!key)return false;
      try {
        const saved=this.read(context);
        if(expected&&saved&&encodeDraft(saved.payload)!==encodeDraft(expected))return false;
        storage().removeItem(key);return true;
      }catch{return false;}
    }
  };
}
