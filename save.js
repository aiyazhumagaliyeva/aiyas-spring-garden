// Saving outside Claude. Gives garden.js the same few functions as Claude's database:
// with SERVER_URL: one Google Sheet for everybody. Without it: this browser only.
function ownDB(url){
  const shape=list=>({metadata:{fromCache:false},docs:list.map(f=>({id:String(f.id),data:()=>f}))});
  const none={onSnapshot(){return()=>{}}};
  const local={read(){try{const l=JSON.parse(localStorage.getItem('garden-flowers')||'[]');return Array.isArray(l)?l:[]}catch{return[]}},
    keep(l){try{localStorage.setItem('garden-flowers',JSON.stringify(l))}catch{}},
    add(f){localStorage.setItem('garden-flowers',JSON.stringify([...local.read(),f].slice(-300)))}};
  if(!url)return{mine:true,collection:n=>n==='flowers'?{onSnapshot(show){show(shape(local.read()));return()=>{}}}:none,
    doc:p=>({async set(d){local.add({id:p.split('/')[1],...d})}})};
  const until=ms=>{if(AbortSignal.timeout)return AbortSignal.timeout(ms);const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal}; // older phones
  const both=(a,b)=>{const ids=new Set(a.map(f=>String(f.id)));return[...a,...b.filter(f=>!ids.has(String(f.id)))]};
  const sent=new Map(); // just saved here: keep showing them even if an older answer arrives late
  const read=async()=>{const r=await fetch(url+'?t='+Date.now(),{signal:until(20000)}),j=await r.json();if(!j.ok||!Array.isArray(j.flowers))throw Error('no list');
    const ids=new Set(j.flowers.map(f=>String(f.id)));for(const[id,f]of sent)if(ids.has(id)||Date.now()-f.t>60000)sent.delete(id);
    return both(both(j.flowers,[...sent.values()].map(f=>f.f)),local.read())};
  const post=async f=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(f),signal:until(20000)});return r.json()};
  // flowers that could not be sent (no connection, Google blocked, or planted before there was a Sheet) wait in this browser.
  // As soon as the Sheet answers they are planted there, one by one, and only then forgotten here
  const move=async()=>{for(const f of local.read()){try{if(typeof checkName!=='function'||checkName(String(f.name))==='ok'){const j=await post(f);if(!j.ok&&j.error!=='name'&&j.error!=='id')return;if(j.ok)sent.set(f.id,{f,t:Date.now()})}
      local.keep(local.read().filter(q=>q.id!==f.id))}catch{return}}};
  return{collection:n=>n==='flowers'?{onSnapshot(show,fail){let first=true,busy=false;
      // the garden from the last visit is there at once, then the Sheet brings the news
      try{const l=both(JSON.parse(localStorage.getItem('garden-seen')||'[]'),local.read());if(l.length)show({...shape(l),metadata:{fromCache:true}})}catch{}
      const go=async()=>{if(busy||(!first&&document.hidden))return;busy=true;try{const l=await read();show(shape(l));first=false;try{localStorage.setItem('garden-seen',JSON.stringify(l))}catch{}if(local.read().length)await move()}catch(e){if(first)fail?.(e)}busy=false};
      go();const t=setInterval(go,30000);document.addEventListener('visibilitychange',go);return()=>{clearInterval(t);document.removeEventListener('visibilitychange',go)}}}:none,
    doc:p=>({async set(d){const f={id:p.split('/')[1],...d};
      let j;try{j=await post(f)}catch{local.add(f);throw Error('later')}
      if(!j.ok)throw Error(j.error||'refused');
      sent.set(f.id,{f,t:Date.now()})}})}}

// photos of bouquets: kept in this browser
const ownPhotos=(()=>{let db;
  const open=()=>db??=new Promise((ok,no)=>{const r=indexedDB.open('spring-garden',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const run=async(mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('photos',mode),r=f(t.objectStore('photos'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})};
  return{all:()=>run('readonly',s=>s.getAll()),put:p=>run('readwrite',s=>s.put(p)),remove:id=>run('readwrite',s=>s.delete(id))}})();
