// Sound: quiet music in the garden, softer and duller in the studio and at the wall, and three small recorded sounds: a camera, paper tape, and leaves when a flower is picked.
// Browsers only allow sound after the first click or tap, so everything waits for that.
const SOUND=(()=>{
  const MUSIC=.5,ROOM=.42,DULL=850; // music volume; how much of it is left in the studio and at the wall; how dull it gets there (Hz)
  let on=true,cx=null,out,tone,vol,song=null;try{on=localStorage.getItem('garden-sound')!=='off'}catch{}
  const inside=()=>/\b(studio|wall)\b/.test(document.body.className);
  function start(){
    if(!on)return;
    if(!cx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;cx=new A();out=cx.createGain();out.connect(cx.destination);
      tone=cx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=9000;tone.Q.value=.3;vol=cx.createGain();vol.gain.value=0;tone.connect(vol);vol.connect(out);
      song=new Audio('music.mp3');song.loop=true;song.preload='auto';cx.createMediaElementSource(song).connect(tone)}
    load();cx.resume();song.play().then(()=>mix(2.5)).catch(()=>{})}
  function mix(t=1.2){if(!cx)return;const n=cx.currentTime,i=inside();vol.gain.setTargetAtTime(on?MUSIC*(i?ROOM:1):0,n,t/3);tone.frequency.setTargetAtTime(i?DULL:9000,n,t/3)}
  function set(v){on=v;try{localStorage.setItem('garden-sound',v?'on':'off')}catch{}if(v)start();else if(cx){mix(.4);setTimeout(()=>{if(!on)song.pause()},700)}}
  // real recordings, played quietly. Volume and how much the speed may vary, so that it never sounds like a machine
  const SMALL={shutter:[.5,.02],tape:[.3,.07],pick:[.1,.14]},clip={};
  function load(){for(const n in SMALL)if(!clip[n]){clip[n]='wait';fetch(n+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(d=>cx.decodeAudioData(d)).then(b=>clip[n]=b).catch(()=>{const a=new Audio(n+'.mp3');a.preload='auto';clip[n]=a})}}
  function play(n,wait=0){const c=clip[n],[v,vary]=SMALL[n],rate=1+(Math.random()*2-1)*vary;if(!on||!cx||!c||c==='wait')return;
    if(c instanceof Audio){setTimeout(()=>{const a=c.cloneNode();a.volume=v;a.playbackRate=rate;a.play().catch(()=>{})},wait*1000);return}
    const s=cx.createBufferSource(),g=cx.createGain();s.buffer=c;s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(out);s.start(cx.currentTime+wait)}
  const b=document.getElementById('sound'),show=()=>{b.setAttribute('aria-pressed',on);b.title=on?'Turn the sound off':'Turn the sound on';b.setAttribute('aria-label',b.title)};show();
  b.addEventListener('click',()=>{set(!on);show()});
  const first=e=>{if(e.target.closest?.('#sound'))return;start();if(cx?.state==='running'||cx)for(const n of['pointerup','keydown'])removeEventListener(n,first,true)};
  for(const n of['pointerup','keydown'])addEventListener(n,first,true);
  new MutationObserver(()=>mix()).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',()=>{if(!cx||!on)return;if(document.hidden){song.pause();cx.suspend()}else start()});
  return{shutter:()=>play('shutter'),tape:w=>play('tape',w),pick:()=>play('pick'),clip,get state(){return{on,ctx:cx?.state,vol:vol?.gain.value,hz:tone?.frequency.value,playing:song&&!song.paused,t:song?.currentTime}}}})();
