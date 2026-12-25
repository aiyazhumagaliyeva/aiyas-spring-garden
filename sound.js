// Sound: quiet music in the garden, softer and duller in the studio and at the wall, and small paper and camera sounds.
// Browsers only allow sound after the first click or tap, so everything waits for that.
const SOUND=(()=>{
  const MUSIC=.5,ROOM=.42,DULL=850,SMALL=.65; // music volume; how much of it is left in the studio and at the wall; how dull it gets there (Hz); volume of the small sounds
  let on=true,cx=null,out,tone,vol,song=null;try{on=localStorage.getItem('garden-sound')!=='off'}catch{}
  const inside=()=>/\b(studio|wall)\b/.test(document.body.className);
  function start(){
    if(!on)return;
    if(!cx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;cx=new A();out=cx.createGain();out.connect(cx.destination);
      tone=cx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=9000;tone.Q.value=.3;vol=cx.createGain();vol.gain.value=0;tone.connect(vol);vol.connect(out);
      song=new Audio('music.mp3');song.loop=true;song.preload='auto';cx.createMediaElementSource(song).connect(tone)}
    cx.resume();song.play().then(()=>mix(2.5)).catch(()=>{})}
  function mix(t=1.2){if(!cx)return;const n=cx.currentTime,i=inside();vol.gain.setTargetAtTime(on?MUSIC*(i?ROOM:1):0,n,t/3);tone.frequency.setTargetAtTime(i?DULL:9000,n,t/3)}
  function set(v){on=v;try{localStorage.setItem('garden-sound',v?'on':'off')}catch{}if(v)start();else if(cx){mix(.4);setTimeout(()=>{if(!on)song.pause()},700)}}
  // soft noise, the start of every paper sound
  let hiss=null;const noise=c=>{if(!hiss||hiss.sampleRate!==c.sampleRate){hiss=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=hiss.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.86*b+.14*w;d[i]=b*2.4}}const s=c.createBufferSource();s.buffer=hiss;return s};
  const env=(c,t,pts)=>{const g=c.createGain();g.gain.setValueAtTime(0,t);for(const[d,v]of pts)g.gain.linearRampToValueAtTime(v,t+d);return g};
  function puff(c,to,t,f,q,len,v,f2=f){const s=noise(c),b=c.createBiquadFilter(),g=env(c,t,[[len*.12,v],[len*.4,v*.35],[len,0]]);b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.linearRampToValueAtTime(f2,t+len);s.connect(b);b.connect(g);g.connect(to);s.start(t,Math.random());s.stop(t+len+.02)}
  function pat(c,to,t,f,v){const o=c.createOscillator(),g=env(c,t,[[.006,v],[.05,v*.4],[.16,0]]);o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.6,t+.12);o.connect(g);g.connect(to);o.start(t);o.stop(t+.2)}
  const make={
    // two soft clicks of a small camera, and a little air
    shutter(c,to,t){puff(c,to,t,1500,1.1,.035,.34);pat(c,to,t,210,.1);puff(c,to,t+.085,1100,1,.06,.28,800);pat(c,to,t+.09,160,.09);puff(c,to,t+.1,700,.7,.28,.045,450)},
    // a strip of paper tape is laid down: a quiet rustle that moves along, then a finger presses it
    tape(c,to,t){const L=.62;for(let i=0;i<9;i++)puff(c,to,t+i/9*L+Math.random()*.02,1150+i*70,.9,.13,.05+.018*Math.sin(i/8*Math.PI));puff(c,to,t+L+.02,520,.7,.16,.15,340);pat(c,to,t+L+.02,135,.13)},
    pin(c,to,t){puff(c,to,t,900,.9,.05,.16);pat(c,to,t+.01,170,.14)}};
  const play=(n,wait=0)=>{if(!on||!cx||cx.state!=='running')return;const g=cx.createGain();g.gain.value=SMALL;g.connect(out);make[n](cx,g,cx.currentTime+.01+wait);setTimeout(()=>g.disconnect(),(wait+2)*1000)};
  const b=document.getElementById('sound'),show=()=>{b.setAttribute('aria-pressed',on);b.title=on?'Turn the sound off':'Turn the sound on';b.setAttribute('aria-label',b.title)};show();
  b.addEventListener('click',()=>{set(!on);show()});
  const first=e=>{if(e.target.closest?.('#sound'))return;start();if(cx?.state==='running'||cx)for(const n of['pointerup','keydown'])removeEventListener(n,first,true)};
  for(const n of['pointerup','keydown'])addEventListener(n,first,true);
  new MutationObserver(()=>mix()).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',()=>{if(!cx||!on)return;if(document.hidden){song.pause();cx.suspend()}else start()});
  return{shutter:()=>play('shutter'),tape:w=>play('tape',w),pin:w=>play('pin',w),make,get state(){return{on,ctx:cx?.state,vol:vol?.gain.value,hz:tone?.frequency.value,playing:song&&!song.paused,t:song?.currentTime}}}})();
