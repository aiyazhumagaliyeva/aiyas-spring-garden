// Saving outside Claude. Gives garden.js the same few functions as Claude's database:
// with SERVER_URL: one Google Sheet for everybody. Without it: this browser only.
function ownDB(url){
  const shape=list=>({metadata:{fromCache:false},docs:list.map(f=>({id:String(f.id),data:()=>f}))});
  const none={onSnapshot(){return()=>{}}};
  const local={read(){try{const l=JSON.parse(localStorage.getItem('garden-flowers')||'[]');return Array.isArray(l)?l:[]}catch{return[]}},
    add(f){localStorage.setItem('garden-flowers',JSON.stringify([...local.read(),f].slice(-300)))}};
  if(!url)return{mine:true,collection:n=>n==='flowers'?{onSnapshot(show){show(shape(local.read()));return()=>{}}}:none,
    doc:p=>({async set(d){local.add({id:p.split('/')[1],...d})}})};
  const sent=new Map(); // just saved here: keep showing them even if an older answer arrives late
  const read=async()=>{const r=await fetch(url+'?t='+Date.now(),{signal:AbortSignal.timeout(20000)}),j=await r.json();if(!j.ok||!Array.isArray(j.flowers))throw Error('no list');
    const ids=new Set(j.flowers.map(f=>String(f.id)));for(const[id,f]of sent)if(ids.has(id)||Date.now()-f.t>60000)sent.delete(id);
    return[...j.flowers,...[...sent.values()].map(f=>f.f)]};
  return{collection:n=>n==='flowers'?{onSnapshot(show,fail){let first=true,busy=false;
      const go=async()=>{if(busy||(!first&&document.hidden))return;busy=true;try{show(shape(await read()));first=false}catch(e){if(first)fail?.(e)}busy=false};
      go();const t=setInterval(go,30000);document.addEventListener('visibilitychange',go);return()=>{clearInterval(t);document.removeEventListener('visibilitychange',go)}}}:none,
    doc:p=>({async set(d){const f={id:p.split('/')[1],...d};
      const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(f),signal:AbortSignal.timeout(25000)}),j=await r.json();if(!j.ok)throw Error(j.error||'refused');
      sent.set(f.id,{f,t:Date.now()})}})}}
