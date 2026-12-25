{
// ---------- how each kind moves in the wind ----------
// bend: how far the bottom, middle and tip give way. speed: how quick it swings. calm: how fast it settles (1 = no swing). area: how much wind the head catches. hang: loose bells
const MOVE={
  bell :{bend:[.06,.11,.17],speed:5.4,calm:.34,wind:1  ,area:1.0,hang:.5}, // thin arch, every bell swings
  daisy:{bend:[.09,.12,.05],speed:4.3,calm:.42,wind:.7 ,area:1.3,hang:0},  // heavy head: slow and wide
  red  :{bend:[.10,.11,.06],speed:6.2,calm:.42,wind:.8 ,area:1.0,hang:0},
  pink :{bend:[.09,.14,.10],speed:5  ,calm:.34,wind:1.1,area:1.4,hang:0},  // light wings catch a lot of air
  spike:{bend:[.18,.05,.04],speed:7.4,calm:.5 ,wind:.5 ,area:.8 ,hang:0},  // stiff, sways as one piece
  droop:{bend:[.04,.08,.22],speed:5  ,calm:.32,wind:.9 ,area:.8 ,hang:.3},
  sprout:{bend:[.3,0,0]    ,speed:9  ,calm:.4 ,wind:.8 ,area:1  ,hang:0}
};
const WIND={radius:84,power:.9,fade:1.15,flutter:.2}; // width of the gust (px), strength, how fast the air calms down, trembling of leaves
const GROW=2.1,REGROW=5,FADE=10; // seconds until a new flower grows back, and until a dropped flower is gone
const CUP={full:14,water:.52,rise:.012,splash:620}; // flowers it holds, how full of water, how much each flower lifts it, how strong the splash is
const HOLD={firm:1,pull:40,weight:1}; // firm: how stiff a picked stem is; pull: how hard you pull before it comes out, px; weight: how much the head drags behind
const SPACE={between:140,clash:168,sprout:34,closest:22}; // smallest distance between two flowers, between colors that clash, and to a sprout (Figma px); closest: flowers around the middle at the closest zoom, so about 15 or more stay in frame
const KIND_COLOR={bell:'blue',spike:'purple',red:'red',daisy:'yellow',droop:'yellow',pink:'pink'};
const FORM_MOVE={open:'red',tulip:'pink',fan:'daisy',double:'red',bells:'bell',umbel:'pink',spike:'spike',cluster:'daisy'};
const $=id=>document.getElementById(id),{PI,sin,cos,min,max,abs,hypot,atan2,sqrt,ceil,floor}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const FW=1512,FH=982;
const wave=x=>{const v=sin(x*127.1+3.7)*43758.5453;return v-floor(v)};

// ---------- read the Figma vectors ----------
const N=30,SP={};
function curve(d){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);
  const L=p.getTotalLength(),pt=[],th=[];
  for(let i=0;i<=N;i++){const q=p.getPointAtLength(L*i/N);pt.push([q.x,q.y])}
  for(let i=0;i<N;i++)th.push(atan2(pt[i+1][0]-pt[i][0],-(pt[i+1][1]-pt[i][1])));
  for(let i=1;i<N;i++){while(th[i]-th[i-1]>PI)th[i]-=2*PI;while(th[i]-th[i-1]<-PI)th[i]+=2*PI}
  return{L,pt,th,ds:L/N};
}
const nearest=(pt,x,y)=>{let k=0,b=1e9;pt.forEach((q,i)=>{const d=hypot(q[0]-x,q[1]-y);if(d<b){b=d;k=i}});return[k,b]};
for(const id in ART.species){
  const f=ART.species[id],c=curve(f.d),tip=f.kind==='daisy'||f.kind==='red'||f.kind==='pink'||f.kind==='droop';
  const parts=f.parts.map((p,n)=>{
    const cx=p.x+p.w/2,cy=p.y+p.h/2;let k=N;
    if(p.t!=='petal'){let b=1e9;for(const q of p.pts){const[j,d]=nearest(c.pt,q[0],q[1]);if(d<b-.3){b=d;k=j}}}
    else if(!tip)k=nearest(c.pt,cx,cy)[0];
    return{uv:ART.uv[p.u],t:p.t,k,t0:c.th[min(N-1,k)],r0:0,z:1,x:p.x-c.pt[k][0],y:p.y-c.pt[k][1],w:p.w,h:p.h,
      at:p.t==='petal'?(tip?.66+.012*n:.34+.6*k/N):.3+.5*k/N};
  });
  SP[id]={...c,kind:f.kind,sw:f.sw,at:f.at,parts,W:f.W};
}
const LEAVES=Object.values(SP).flatMap(s=>s.parts.filter(p=>p.t==='leaf').map(p=>({...p,side:p.x+p.w/2>0?1:-1})));
// a species made from a name, built only from Aiya's stems, leaves and petal shapes
function species(r){
  const base=r.form==='umbel'||r.form==='cluster'?SP[['g28','g45','g47','g27'][r.stem%4]]:r.form==='bells'?SP.g15:r.form==='spike'?SP.g39:SP[['g28','g27','g33','g35','g45','g38','g37'][r.stem]],parts=[],n=r.petals;
  // nothing is copied exactly: every petal gets its own small turn, length and width, like a drawn one
  let c=r.seed;const vary=a=>(wave(c+=1.37)-.5)*2*a,tilt=base.th[N-1]*.7;
  const put=(shape,color,k,rot,z,off,at)=>{const uv=ART.uv[color?shape+'_'+color:shape],w=uv[2]/ART.k,h=uv[3]/ART.k,dot=shape==='dot';
    const sw=dot?1:1+vary(.09),sh=dot?1:1+vary(.09);
    parts.push({uv,t:'petal',k,t0:base.th[min(N-1,k)],r0:rot+(k===N&&!dot?tilt:0)+(dot?0:vary(.09)),z,x:-w*sw/2,y:dot?-h/2:-h*sh+1.5-off,w:w*sw,h:h*sh,at})};
  // leaves from Aiya's drawings
  const first=LEAVES[r.seed%LEAVES.length],lf=[first];if(r.leaves===2){const o=LEAVES.filter(p=>p.side!==first.side);lf.push(o[(r.seed>>3)%o.length])}
  lf.forEach((p,i)=>parts.push({...p,k:r.form==='bells'?clamp(p.k,2,5)+i*2:clamp(p.k+i*3,2,13),z:(r.form==='spike'?.62:r.form==='bells'?.6:.8)+vary(.1),at:.45+.1*i}));
  const at=parts.length,H1=r.hue,mid=(z=1)=>put('dot',r.second,N,0,z,0,.74);
  const sides=m=>[...Array(m).keys()].sort((a,b)=>abs(b-(m-1)/2)-abs(a-(m-1)/2)); // outer petals first, the middle one in front
  if(r.shape==='slim'){ // a daisy: the whole circle with a center, or half of it seen from the side
    const half=r.form==='fan',o=half?sides(n):[...Array(n).keys()];
    o.forEach((i,q)=>put('slim',H1,N,half?(i/(n-1)*2-1)*1.5:i/n*2*PI,(half?.86:.74)*(i%2?1:.93),half?-1:3,.62+.009*q));
    if(!half)mid(1.25);
  }else if(r.form==='open'||r.form==='double'){
    // double: a second, smaller ring inside, and a center of little dots
    const dbl=r.form==='double',m=dbl&&n>7?ceil(n*.6):min(n,9),rings=[m,n-m].filter(x=>x>0);let q=0;
    rings.forEach((m,j)=>{const z=(j?.64:1.02)*(r.shape==='tear'?.86:1);for(let i=0;i<m;i++)put(r.shape,H1,N,(i+j*.5)/m*2*PI,z,m>6?5:1,.62+.012*q++)});
    if(dbl){for(let i=0;i<6;i++)put('dot',r.second,N,i/6*2*PI+.3,.5,.1,.74),parts.at(-1).y=-13;mid(.6)}else mid(.95);
  }else if(r.form==='tulip'){ // a closed cup
    const m=clamp(n,3,6);sides(m).forEach((i,q)=>put(r.shape,H1,N,(i/(m-1)*2-1)*(r.shape==='tear'?.42:.55),(r.shape==='tear'?1.05:1.2)*(q===m-1?1.04:1),-5,.62+.012*q));
  }else if(r.form==='fan'){
    const rows=n<=11?[n]:[ceil(n*.6),n-ceil(n*.6)];let q=0;
    rows.forEach((m,j)=>{const w=min(1.5,(r.shape==='tear'?.34:.44)*(m-1));for(const i of sides(m))put(r.shape,H1,N,(m>1?i/(m-1)*2-1:0)*w,(j?.72:1.05)*(r.shape==='tear'?.88:1),j?-2:-3,.62+.012*q++)});
  }else if(r.form==='bells'){
    for(let i=0;i<n;i++){const u=n>1?i/(n-1):1,k=floor(lerp(N*.4,N,u)),side=i%2?1:-1;put(r.shape,H1,k,PI+side*(i===n-1?.05:.55),.72*(n>12?.8:1),1,.34+.6*k/N)}
  }else if(r.form==='umbel'){ // every letter is a small bloom on its own thin branch
    const m=min(n,13),o=sides(m);
    o.forEach((i,q)=>{const a=(m>1?i/(m-1)*2-1:0)*1.25,z=.62+.3*wave(r.seed+i)+.12*cos(a),t=50*z;
      put('twig','',N,a,z,0,.6);const w=parts.at(-1).r0;put(r.shape,H1,N,a,.62,(t-9)/.62,.68+.01*q);parts.at(-1).r0=w});
  }else if(r.form==='cluster'){ // a round head of many blooms, like a hydrangea
    const R=21;put('round',H1,N,0,1.7,-6,.6);
    for(let i=n-1;i>=0;i--){const q=sqrt((i+.5)/n)*R,a=i*2.39996;put(r.shape,H1,N,a,.62,0,.64+.008*(n-i));const p=parts.at(-1);p.r0=0;p.x=sin(a)*q/p.z-p.w/2;p.y=(-cos(a)*q-R*.75)/p.z-p.h/2;p.a=a}
  }else{
    for(let i=0;i<n;i++){const u=i/(n-1),k=floor(lerp(N*.36,N,u)),side=i%2?1:-1,top=i===n-1;put(r.shape,H1,k,top?0:side*lerp(1.15,.6,u),.66*lerp(1.08,.8,u),1,.34+.6*k/N)}
  }
  return{L:base.L,pt:base.pt,th:base.th,ds:base.ds,kind:FORM_MOVE[r.form],sw:base.sw,at,parts,size:r.size,color:r.color};
}
const WT=[];for(let i=0;i<N;i++){const t=i/N;WT.push([ss(-.05,.4,t),ss(.2,.75,t),ss(.55,1,t)])}

// ---------- WebGL ----------
const cv=$('gl'),gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true}),say=t=>$('say').textContent=t;
if(!gl)say('This garden needs WebGL. Please open it in a recent Chrome, Safari or Firefox.');
else{
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 p,t;in float m;uniform vec2 R;out vec2 v;out float k;void main(){v=t;k=m;gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);}`));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 v;in float k;uniform sampler2D T;out vec4 o;void main(){o=texture(T,v)*k;}`));
gl.linkProgram(pr);gl.useProgram(pr);const uR=gl.getUniformLocation(pr,'R');
const FL=5,vb=new Float32Array(300000*FL);let vn=0;
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vb.byteLength,gl.DYNAMIC_DRAW);
[['p',2,0],['t',2,2],['m',1,4]].forEach(([n,s,o])=>{const l=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,FL*4,o*4)});
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
let ga=1;const V=(x,y,u,v,a)=>{const i=vn*FL;if(i+FL>vb.length)return;a*=ga;vb[i]=x;vb[i+1]=y;vb[i+2]=u/ART.w;vb[i+3]=v/ART.h;vb[i+4]=a;vn++};

// ---------- layout: positions are stored in the 1512 x 982 Figma frame ----------
let W,H,S,kx,ky,ox,oy,plants=[],loose=[];
// the two Figma frames. mx,my: middle of the green; gw,gh: its size; rx,ry,dy: where new flowers may stand; u: size of a flower
const WIDE={mx:756,my:546,gw:1580,gh:476,rx:690,ry:243,dy:26,grow:.95,u:1,fat:1,gap:1,up:91,down:189};
// the phone, measured in Aiya's iPhone frame (402 x 874). spots: where the flowers are rooted there, seen from the middle, moved apart a little.
// menu: free space above the highest flowers, px. free: space between the lowest ones and the glass, px. cup: size of the glass. out: how far one can zoom out
const PHONE={mx:201,my:417,gw:520,gh:900,rx:172,ry:256,dy:0,grow:0,u:.68,fat:1.25,gap:1,up:256,down:256,menu:104,free:28,cup:.56,out:.65,
  spots:[[-72,-146],[-89,-256],[65,-10],[-109,90],[-13,-136],[-34,-245],[24,18],[-49,99],[-74,-91],[-94,-191],[47,56],[115,47],[-75,229],[-107,146],[45,-137],[22,-243],[-128,-139],[-171,-110],[171,157],[-145,-248],[115,6],[46,194],[71,-225],[5,-97],[-9,-207],[-11,50],[-29,137],[35,-61],[-98,28],[101,185],[59,256],[-5,175],[-88,-51],[58,97],[160,70],[-130,183],[62,-98],[65,-183],[-144,-56],[114,94],[118,-102],[116,-202],[-168,50],[134,-163]]};
let F=null,MX=756,MY=546;
// size: how much the field has grown (1 = Figma). z: zoom, x,y: the place in the middle of the screen. The "to" values are where it is gliding.
const V0={size:1,toSize:1,tall:1,toTall:1,z:1,toZ:1,x:MX,y:MY,toX:MX,toY:MY,max:1.2,user:false},B={};
const fit=()=>1/V0.toSize,low=()=>fit()*(F.out||1),C={x:0,y:0,s:1},HOME={x:0,y:0,s:1},DESK={x:0,y:0,s:1},ST={on:false,k:0,v:0}; // the glass now, in its corner, and in the studio; ST.k: 0 garden, 1 studio
function layout(){
  W=innerWidth;H=innerHeight;const d=min(2,devicePixelRatio||1);cv.width=W*d;cv.height=H*d;gl.viewport(0,0,cv.width,cv.height);
  const was=F;F=W<760?PHONE:WIDE;MX=F.mx;MY=F.my;
  if(F===PHONE){const c=W/402;HOME.s=F.cup*c;HOME.x=W/2;HOME.y=H-80-156*HOME.s;
    const foot=HOME.y-F.free;let size=F.u*c,top=0;for(let i=0;i<6;i++){top=F.menu+158*size;size=min(F.u*c*1.05,F.u*sqrt(c*max(60,foot-top)/2/F.ry))} // a lower screen: smaller flowers, closer rows
    B.kx=(W/2-32)/F.rx;B.ky=(foot-top)/2/F.ry;B.S=size;B.cx=W/2;B.cy=(foot+top)/2}
  else{B.S=min(W/FW,H/FH);B.kx=min(W/FW,B.S*1.3);B.ky=B.S;B.cx=W/2;B.cy=(H-FH*B.S)*.6+MY*B.S}
  if(F===WIDE){const c=HOME.s=clamp(B.S*.7,.42,.9);HOME.x=120*B.S+70*c;HOME.y=H-22-160*c}
  DESK.s=clamp(min((H-225)/385,W/520),.6,2.4);DESK.x=W/2;DESK.y=H-172-160*DESK.s;glassTo();
  for(const f of loose)if(f.st==='cup')f.jump=1;
  if(was!==F)replant();
  document.documentElement.style.setProperty('--s',min(1,H/FH));closest();camera();
}
// put the current zoom and place on screen
function camera(){
  const o={ox,oy,kx,ky};S=B.S*V0.z;kx=B.kx*V0.z;ky=B.ky*V0.z;ox=B.cx-V0.x*kx;oy=B.cy-V0.y*ky;
  const zoom=V0.z*V0.size,gw=F===PHONE?W*2.015*zoom:F.gw*V0.size*kx,gh=F===PHONE?H*.952*zoom:F.gh*V0.size*V0.tall*ky,gy=F===PHONE?oy+MY*ky+(H*.459-B.cy)*zoom:oy+(MY+F.dy*(V0.tall-1)/F.grow*V0.size)*ky;
  $('ground').style.transform=`translate(${ox+MX*kx-gw/2}px,${gy-gh/2}px) scale(${gw/1000},${gh/1000})`;
  $('noise').style.backgroundPosition=`${Math.round(ox+MX*kx)}px ${Math.round(oy+MY*ky)}px`;
  for(const f of plants){f.px=ox+f.fx*kx;f.py=oy+f.fy*ky;f.ax=f.px;f.ay=f.py;f.s=S*f.z}
  for(const f of loose){if(f.st==='lie'&&o.kx){f.s=S*f.z;f.ax=ox+(f.ax-o.ox)/o.kx*kx;f.ay=oy+(f.ay-o.oy)/o.ky*ky;f.ly=oy+(f.ly-o.oy)/o.ky*ky}}
}
// the closest zoom: about 15 flowers in frame
function closest(){
  const seen=z=>{let n=0;for(const f of plants)if(abs(f.fx-MX)*B.kx*z<W/2&&abs(f.fy-60-MY)*B.ky*z<H*.4)n++;return n};
  let z=max(1.15,fit());while(z<3&&seen(z*1.06)>=SPACE.closest)z*=1.06;V0.max=z}
function look(z,x,y){
  V0.toZ=z?clamp(z,low(),max(V0.max,fit())):fit();V0.user=abs(V0.toZ/fit()-1)>.02;
  const free=max(0,1-fit()/V0.toZ),rx=F.gw*.46*V0.toSize*free,ry=F.gh*.5*V0.toTall*V0.toSize*free;V0.toX=clamp(x,MX-rx,MX+rx);V0.toY=clamp(y,MY-ry,MY+ry);}
// zoom while the point under the cursor stays where it is
function zoomAt(f,sx,sy){const z=clamp(V0.toZ*f,low(),max(V0.max,fit())),k=V0.toZ/z,wx=V0.toX+(sx-B.cx)/(B.kx*V0.toZ),wy=V0.toY+(sy-B.cy)/(B.ky*V0.toZ);look(z,wx+(V0.toX-wx)*k,wy+(V0.toY-wy)*k)}
function glide(dt){
  let far=0;const e=still?1:1-Math.exp(-dt*(P.pan?30:5));
  for(const[a,b,u]of[['size','toSize',300],['tall','toTall',300],['z','toZ',300],['x','toX',1],['y','toY',1]]){const d=V0[b]-V0[a];if(abs(d)*u>.02){far=1;V0[a]+=d*e}else if(d){far=1;V0[a]=V0[b]}}
  if(far)camera()}

const NAMES=new Map();let ids=0;
function plant(sp,fx,fy,flip,o={}){
  const f={sp,mv:MOVE[sp.kind],fx,fy,flip,z:sp.size||1,st:'field',g:0,gv:0,goal:1,wait:0,lean:0,pu:0,q:[0,0,0],v:[0,0,0],root:0,rv:0,rg:0,k:0,kg:0,al:1,ph:wave(++ids)*6.3,
    hd:sp.parts.map(()=>({o:0,a:0,v:0})),X:new Float32Array(N+1),Y:new Float32Array(N+1),A:new Float32Array(N),...o};
  f.px=ox+fx*kx;f.py=oy+fy*ky;f.ax=f.px;f.ay=f.py;f.s=S*f.z;shape(f);return f}
// first load, or the window changed between phone and desktop
function replant(){
  const names=[...NAMES];NAMES.clear();plants=[];loose=[];sprouts=F===WIDE?[...SPROUTS]:[];turfed.clear();
  Object.assign(V0,{size:1,toSize:1,tall:1,toTall:1,z:1,toZ:1,x:MX,y:MY,toX:MX,toY:MY,user:false});camera();grass(.6);
  for(const[id,f]of names){const n=grow(id,f.name,f.raw[0],f.raw[1],.3);n.fresh=f.fresh}
}
let sprouts=[];const SPROUTS=ART.sprouts.map((s,i)=>({...s,uv:ART.uv[s.u],a:0,v:0,pu:0,g:0,wait:still?0:.1+wave(i+40)*1.6,ph:i}));

// ---------- shape ----------
function shape(f){
  const{sp,X,Y,A,q}=f,g=max(0,f.g),ds=sp.ds*g*f.s,c=ss(.05,1,g),F=f.flip;let x=0,y=0;X[0]=Y[0]=0;
  for(let i=0;i<N;i++){const w=WT[i],a=A[i]=f.root+(f.tilt||0)*(1-.5*i/N)*c+F*lerp(sp.th[0],sp.th[i],c)+q[0]*w[0]+q[1]*w[1]+q[2]*w[2];x+=sin(a)*ds;y-=cos(a)*ds;X[i+1]=x;Y[i+1]=y}
  const i=min(N-1,f.k|0),t=f.k-i,dx=f.ax-lerp(X[i],X[i+1],t),dy=f.ay-lerp(Y[i],Y[i+1],t);
  for(let j=0;j<=N;j++){X[j]+=dx;Y[j]+=dy}
}
// head center, for touching and picking
const headAt=f=>{const j=f.sp.parts.findLastIndex?.(p=>p.k===N)??-1,p=f.sp.parts[j];if(!p||f.g<.7)return null;let cx=0,cy=0,n=0;for(const q of f.sp.parts)if(q.k===N&&q.t==='petal'){const c=cos(q.r0),s=sin(q.r0),a=(q.x+q.w/2)*q.z,b=(q.y+q.h/2)*q.z;cx+=a*c-b*s;cy+=a*s+b*c;n++}
  const r=f.A[N-1]-f.flip*f.sp.th[N-1],lx=cx/n*f.flip*f.s,ly=cy/n*f.s;return[f.X[N]+lx*cos(r)-ly*sin(r),f.Y[N]+lx*sin(r)+ly*cos(r)]};

// ---------- pointer ----------
const P={x:-999,y:-999,lx:-999,ly:-999,vx:0,vy:0,on:false,down:false,f:null,mode:''};
function near(x,y,reach){
  let best=null,b=reach;
  for(const f of order){if(f.g<.3)continue;let d=1e9,j=0;for(let i=1;i<=N;i++){const e=hypot(f.X[i]-x,f.Y[i]-y);if(e<d){d=e;j=i}}
    const h=headAt(f);if(h){const e=hypot(h[0]-x,h[1]-y)-24*f.s;if(e<d){d=e;j=N}}
    d=max(d,0);if(d<=b){b=d;best={f,j:max(j,3)}}}
  return best}
const stage=$('stage'),at=e=>{P.x=e.clientX;P.y=e.clientY;if(!P.on){P.lx=P.x;P.ly=P.y;P.vx=P.vy=0}P.on=true};
stage.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;$('name').blur();at(e);try{stage.setPointerCapture(e.pointerId)}catch{}P.down=true;P.tap=null;
  const h=near(P.x,P.y,ST.on?20:14);
  if(ST.on){if(h){const f=h.f,j=h.j;P.f=f;P.j=j;P.mode='style';P.gx=P.x-f.X[j];P.gy=P.y-f.Y[j];P.r0=f.root;P.a0=atan2(f.X[j]-f.ax,-(f.Y[j]-f.ay));loose.splice(loose.indexOf(f),1);loose.push(f)}return}
  // the glass: a click opens the studio, pulling takes a flower out
  if(onGlass(P.x,P.y)||h?.f.st==='cup'){P.tap={x:P.x,y:P.y,h:h?.f.st==='cup'?h:null};return}
  if(h){const f=h.f,j=h.j;P.f=f;P.j=j;P.mode='pull';
    P.gx=P.x-f.X[j];P.gy=P.y-f.Y[j];P.ga=f.A[min(N-1,j)]; // the exact spot you grabbed stays under the cursor
    if(f.st!=='field')pick(f,j)}
  else if(V0.user){P.pan={x:P.x,y:P.y,cx:V0.toX,cy:V0.toY};P.on=false}});
const fingers=new Map();let pinch=null;
stage.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){fingers.set(e.pointerId,e);if(fingers.size===2){const[a,b]=[...fingers.values()];pinch=hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(P.mode==='hold')drop(P.f);P.f=null;P.mode='';P.pan=null;P.on=false}}},true);
stage.addEventListener('pointermove',e=>{
  if(fingers.has(e.pointerId))fingers.set(e.pointerId,e);
  if(pinch&&fingers.size===2&&!ST.on){const[a,b]=[...fingers.values()],d=hypot(a.clientX-b.clientX,a.clientY-b.clientY);zoomAt(d/pinch,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);pinch=d;return}
  if(!e.isPrimary)return;
  if(P.tap&&hypot(e.clientX-P.tap.x,e.clientY-P.tap.y)>7){const h=P.tap.h;P.tap=null;if(h){const q=lifted(h.f.X[h.j],h.f.Y[h.j]),dx=q[0]-h.f.X[h.j],dy=q[1]-h.f.Y[h.j];for(let i=0;i<=N;i++){h.f.X[i]+=dx;h.f.Y[i]+=dy}P.f=h.f;P.j=h.j;P.gx=P.x-h.f.X[h.j];P.gy=P.y-h.f.Y[h.j];P.ga=h.f.A[min(N-1,h.j)];pick(h.f,h.j)}}
  if(P.pan){look(V0.toZ,P.pan.cx-(e.clientX-P.pan.x)/kx,P.pan.cy-(e.clientY-P.pan.y)/ky);return}at(e)});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{fingers.delete(e.pointerId);if(fingers.size<2)pinch=null});
stage.addEventListener('wheel',e=>{e.preventDefault();if(!P.f&&!ST.on)zoomAt(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-60,60)*(e.ctrlKey?.012:.004)),e.clientX,e.clientY)},{passive:false});
addEventListener('keydown',e=>{if(e.key==='Escape'&&WALL&&!document.querySelector('dialog[open]')){wall(false);return}if(WALL)return;if(e.key==='Escape'&&ST.on&&!document.querySelector('dialog[open]')){studio(false);return}if(ST.on||e.target===$('name')||e.ctrlKey||e.metaKey)return;if(e.key==='+'||e.key==='=')zoomAt(1.4,B.cx,B.cy);if(e.key==='-')zoomAt(1/1.4,B.cx,B.cy)});
const up=e=>{if(!e.isPrimary)return;P.down=false;P.pan=null;if(P.tap&&e.type==='pointerup')studio(true);P.tap=null;if(P.f&&P.mode==='hold')drop(P.f);P.f=null;P.mode='';if(e.pointerType==='touch'||e.type==='pointercancel')P.on=false};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);stage.addEventListener('pointerleave',()=>{if(!P.down)P.on=false});
function pick(f,j){
  if(f.st==='field'){SOUND.pick(); // the root stays: a new one grows in the same place
    const i=plants.indexOf(f);plants[i]=plant(f.sp,f.fx,f.fy,f.flip,{wait:REGROW,name:f.name,id:f.id,raw:f.raw,sx:f.sx,sy:f.sy,fresh:f.fresh,tilt:f.tilt});if(f.id)NAMES.set(f.id,plants[i]);loose.push(f);
    const lying=loose.filter(l=>l.st==='lie');if(lying.length>11)lying[0].gone=1;
  }else{loose.splice(loose.indexOf(f),1);loose.push(f)}
  // nothing jumps here: same shape, same place, only the root lets go
  f.st='hold';f.k=j;f.ax=f.X[j];f.ay=f.Y[j];f.sleep=0;P.f=f;P.mode='hold';if(f.wet){stir(f.X[6],-CUP.splash*.6);f.wet=0}f.t=0;arrange()}
const grip=f=>{const a=f.A[min(N-1,P.j)]-P.ga,c=cos(a),s=sin(a);return[P.gx*c-P.gy*s,P.gx*s+P.gy*c]};
function drop(f){
  if(catches(P.x,P.y)||catches(f.X[0],f.Y[0])||catches(f.X[15],f.Y[15])){putIn(f);return}
  f.t=0;  let low=0;for(const y of f.Y)low=max(low,y);
  f.st='lie';f.vx=clamp(P.vx*.55,-520,520);f.vy=clamp(P.vy*.55,-420,420);f.ly=clamp(low+34*S,oy+(MY-F.up*V0.size*V0.tall)*ky,oy+(MY+F.down*V0.size*V0.tall)*ky)}

// ---------- pulling, holding and falling ----------
// weight of the flower: a light stem and a heavier head
const mass=f=>f.sp.parts.some(p=>p.k===N&&p.t==='petal')?9:4;
// bend the rooted stem so that point j goes to (tx,ty); the stem resists, so it always stays a little behind
function reach(f,j,tx,ty,dt){
  const ds=f.sp.ds*f.g*f.s,L=max(30*f.s,j*ds),J=[[0,0],[0,0],[0,0]];
  for(let i=0;i<j;i++)for(let m=0;m<3;m++){J[m][0]+=WT[i][m]*cos(f.A[i])*ds;J[m][1]+=WT[i][m]*sin(f.A[i])*ds}
  const ex=tx-f.X[j],ey=ty-f.Y[j],R=f.mv.bend.map(b=>L*L*.0035/(b+.03)),M=[],B=[];
  for(let a=0;a<3;a++){M.push([0,1,2].map(b=>J[a][0]*J[b][0]+J[a][1]*J[b][1]+(a===b?R[a]:0)));B.push(J[a][0]*ex+J[a][1]*ey-R[a]*f.q[a])}
  for(let a=0;a<3;a++)for(let b=a+1;b<3;b++){const k=M[b][a]/M[a][a];for(let c=a;c<3;c++)M[b][c]-=k*M[a][c];B[b]-=k*B[a]}
  const D=[0,0,0];for(let a=2;a>=0;a--){let v=B[a];for(let c=a+1;c<3;c++)v-=M[a][c]*D[c];D[a]=v/M[a][a]}
  const e=1-Math.exp(-dt*20);for(let m=0;m<3;m++){const o=f.q[m];f.q[m]=clamp(o+clamp(D[m],-.5,.5)*e,-.95,.95);f.v[m]=lerp(f.v[m],(f.q[m]-o)/dt,.25)}
}
// a picked flower: gravity, the speed of your hand and the air act on every point of the stem and on the head
function carry(f,px,py,dt){
  const[gx,gy]=grip(f),e=1-Math.exp(-dt*45),k=P.j;f.ax+=(px-gx-f.ax)*e;f.ay+=(py-gy-f.ay)*e;
  const fx=clamp(-P.ax*.16-P.vx*.9,-1500,1500)*HOLD.weight,fy=clamp(520-P.ay*.16-P.vy*.9,-1300,1900)*HOLD.weight,L=f.sp.L*f.s,mh=mass(f),tot=N/6+mh,T3=[0,0,0];let turn=0;
  for(const dir of[1,-1]){const sx=[0,0,0],sy=[0,0,0];
    for(let j=k;dir>0?j<N:j>0;j+=dir){const i=dir>0?j:j-1,c=cos(f.A[i])*dir/N,n=sin(f.A[i])*dir/N;for(let m=0;m<3;m++){sx[m]+=WT[i][m]*c;sy[m]+=WT[i][m]*n}
      const at=j+dir,w=(1/6+(at===N?mh:0))/tot;for(let m=0;m<3;m++)T3[m]+=w*(fx*sx[m]+fy*sy[m]);
      turn+=w*(fx*-(f.Y[at]-f.Y[k])+fy*(f.X[at]-f.X[k]))/L}}
  // fingers hold the stem firmly: it tilts, it does not spin
  spring(f,'root','rv',clamp(turn*.0014,-.75,.75),7.5,.85,dt);
  for(let m=0;m<3;m++)spring2(f,m,clamp(T3[m]*(f.mv.bend[m]+.03)*.0092/HOLD.firm,-.5,.5),f.mv.speed*(1.25+.2*m),.8,dt);
}
// a dropped flower falls, touches the ground with its lowest point and tips over
function fall(f,dt){
  if(f.sleep>.4)return;
  let cx=0,cy=0,w=0,low=0,lo=-1e9;for(let i=0;i<=N;i+=2){const m=i===N?mass(f):.33;cx+=f.X[i]*m;cy+=f.Y[i]*m;w+=m;const y=f.Y[i]+(i===N?7*f.s:0);if(y>lo){lo=y;low=i}}
  cx/=w;cy/=w;const L=f.sp.L*f.s,ox0=f.X[low];
  // turn around the center of weight
  const o=f.root;f.vy+=1500*dt;
  const touch=lo>=f.ly-.5;
  if(touch){f.rv+=clamp((cx-ox0)/L,-.5,.5)*85*dt;f.rv*=Math.exp(-dt*4.6);f.vx*=Math.exp(-dt*7)}
  f.rv=clamp(f.rv,-6,6);f.root+=f.rv*dt;
  const a=f.root-o,rx=f.ax-cx,ry=f.ay-cy;f.ax=cx+rx*cos(a)-ry*sin(a)+f.vx*dt;f.ay=cy+rx*sin(a)+ry*cos(a)+f.vy*dt;
  shape(f);lo=-1e9;for(let i=0;i<=N;i++)lo=max(lo,f.Y[i]+(i===N?7*f.s:0));
  if(lo>f.ly){f.ay-=lo-f.ly;f.vy=min(f.vy,0)}
  f.ax=clamp(f.ax,20,W-20);
  f.sleep=touch&&abs(f.rv)<.12&&abs(f.vx)<8?(f.sleep||0)+dt:0;
}

// ---------- the glass ----------
// inside the glass, in its own units (140 x 170): x 14..126, bottom at 154
const COL=30,wh=new Float32Array(COL+1),wv=new Float32Array(COL+1);let drops=[],level=CUP.water;
// moving the glass takes its flowers with it
function glassTo(){const k=ST.k*ST.k*(3-2*ST.k),o={...C};C.x=lerp(HOME.x,DESK.x,k);C.y=lerp(HOME.y,DESK.y,k);C.s=lerp(HOME.s,DESK.s,k);
  if(o.x)for(const f of loose)if(f.st==='cup'){const q=C.s/o.s;f.ax=C.x+(f.ax-o.x)*q;f.ay=C.y+(f.ay-o.y)*q;f.s*=q;f.vx*=q;f.vy*=q}
  const rx=DESK.s*400,ry=DESK.s*105;$('pool').style.transform=`translate(${C.x-rx}px,${C.y+150*C.s-ry*.62}px) scale(${rx/500},${ry/500})`;$('pool').style.opacity=k;$('ground').style.opacity=1-k}
// under the mouse the glass gets bigger, rises and tilts: a sign that it can be opened. HOV.k: 0 rest, 1 lifted
const HOV={k:0,v:0,on:false,big:.15,rise:15,tilt:.13};
function lifted(x,y){const k=HOV.k,z=1+HOV.big*k,a=HOV.tilt*k,c=cos(a)*z,s=sin(a)*z,px=C.x,py=C.y+142*C.s,dx=x-px,dy=y-py;return[px+dx*c-dy*s,py+dx*s+dy*c-HOV.rise*k]}
function hover(on,dt){if(on&&!HOV.on&&!still)stir(cupX(34),150);HOV.on=on;if(still){HOV.k=on?1:0;return}const n=ceil(dt/.008);for(let i=0;i<n;i++)spring(HOV,'k','v',on?1:0,on?13:11,on?.55:.8,dt/n)}
const cupX=u=>C.x+(u-70)*C.s,cupY=v=>C.y+(v-12)*C.s,surface=()=>154-142*level;
const onGlass=(x,y)=>abs(x-C.x)<62*C.s&&y>C.y-6*C.s&&y<C.y+154*C.s;
// a flower goes in only when the mouse, or the end of its stem, is right over the glass
const overCup=(x,y)=>abs(x-C.x)<48*C.s&&y>C.y-34*C.s&&y<C.y+150*C.s;
// let go anywhere in the space above the glass and it falls in
const catches=(x,y)=>abs(x-C.x)<72*C.s&&y>C.y-(F===PHONE?200:320)*C.s&&y<C.y+160*C.s,ready2=f=>overCup(P.x,P.y)||overCup(f.X[0],f.Y[0]);
function stir(x,power){const c=clamp((x-cupX(14))/(112*C.s),0,1)*COL;for(let i=0;i<=COL;i++)wv[i]+=power*Math.exp(-((i-c)**2)/7)}
function water(dt){
  const m=ceil(dt/.006),h=dt/m;
  for(let s=0;s<m;s++){for(let i=0;i<=COL;i++){const l=wh[max(0,i-1)],q=wh[min(COL,i+1)];wv[i]+=((l+q-2*wh[i])*2600-wh[i]*30-wv[i]*1.7)*h}
    let a=0;for(let i=0;i<=COL;i++)a+=wh[i]+=wv[i]*h;a/=COL+1;for(let i=0;i<=COL;i++)wh[i]=clamp(wh[i]-a,-20,20)}
  const n=loose.filter(f=>f.st==='cup'&&f.wet).length;level+=(CUP.water+n*CUP.rise-level)*min(1,dt*4);
  for(const d of drops){d.vy+=900*C.s*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.t+=dt}drops=drops.filter(d=>d.t<1.2&&!(d.vy>0&&d.y>cupY(surface())&&abs(d.x-C.x)<56*C.s)&&d.y<H)}
function arrange(){const b=loose.filter(f=>f.st==='cup');b.forEach((f,i)=>{if(f.set)return;const u=b.length<2?.12:((i*.618+.5)%1)*2-1;f.cu=clamp(70-u*20,40,100);f.cv=150-(i%3)*3;f.rg=u*.34-f.flip*(f.sp.kind==='bell'||f.sp.kind==='droop'?.05:0)})}
function putIn(f){
  f.st='cup';f.set=false;f.k=0;f.ax=f.X[0];f.ay=f.Y[0];f.vx=P.vx*.2;f.vy=max(0,P.vy*.2);f.wet=0;f.t=0;arrange();
  const b=loose.filter(q=>q.st==='cup');if(b.length>CUP.full){b[0].gone=1}}
// the stem slides in through the opening, then rests on the rim
function stand(f,dt){
  const x=cupX(f.cu),y=cupY(f.cv),above=f.ay<cupY(2)&&abs(f.ax-C.x)>30*C.s;
  if(f.jump){f.ax=x;f.ay=y;f.root=f.rg;f.jump=0}
  spring(f,'ax','vx',x,above?13:10,1,dt);spring(f,'ay','vy',above?cupY(-14):y,above?12:8.5,.9,dt);spring(f,'root','rv',f.rg,7,.8,dt);
  const top=cupY(surface());
  if(!f.wet&&f.ay>top){f.wet=1;const p=clamp(abs(f.vy)/(500*C.s),.45,1.3);stir(f.ax,CUP.splash*p);if(!still)for(let i=0;i<6;i++)drops.push({x:f.ax+(i-2.5)*3*C.s,y:top,vx:(i-2.5)*26*C.s,vy:-(150+wave(i+T)*130)*C.s*p,r:.16+wave(i*3+T)*.16,t:0})}
  else if(f.wet)stir(lerp(f.ax,f.X[8],.5),clamp(-f.rv*2.2,-5,5)*dt*90);
}

// ---------- step ----------
let order=[],T=0;
const spring=(o,p,v,g,w,z,dt)=>{o[v]+=((g-o[p])*w*w-o[v]*2*z*w)*dt;o[p]+=o[v]*dt};
// ---------- the air: a grid of moving cells. The mouse pushes it, then it travels, spreads and calms down by itself ----------
const GW=54,GH=34;let ax=new Float32Array(GW*GH),ay=new Float32Array(GW*GH),bx=new Float32Array(GW*GH),by=new Float32Array(GW*GH);
const O=[0,0];
function air(x,y,X=ax,Y=ay){const u=clamp(x/W*(GW-1),0,GW-1.001),v=clamp(y/H*(GH-1),0,GH-1.001),i=u|0,j=v|0,s=u-i,t=v-j,k=j*GW+i,a=(1-s)*(1-t),b=s*(1-t),c=(1-s)*t,d=s*t;
  O[0]=X[k]*a+X[k+1]*b+X[k+GW]*c+X[k+GW+1]*d;O[1]=Y[k]*a+Y[k+1]*b+Y[k+GW]*c+Y[k+GW+1]*d;return O}
function blow(dt){
  const cw=W/(GW-1),ch=H/(GH-1);
  // travel: every cell takes the air that was upwind of it; then a little mixing with its neighbours
  const keep=Math.exp(-dt*WIND.fade),mix=min(.24,dt*3.2);
  for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const k=j*GW+i,o=air(i*cw-ax[k]*dt*.75,j*ch-ay[k]*dt*.75);bx[k]=o[0]*keep;by[k]=o[1]*keep}
  for(let j=1;j<GH-1;j++)for(let i=1;i<GW-1;i++){const k=j*GW+i;ax[k]=bx[k]+mix*((bx[k-1]+bx[k+1]+bx[k-GW]+bx[k+GW])/4-bx[k]);ay[k]=by[k]+mix*((by[k-1]+by[k+1]+by[k-GW]+by[k+GW])/4-by[k])}
  if(!P.on||P.pan)return;
  // the mouse drags the air along its path
  const vx=clamp(P.vx,-2600,2600)*WIND.power,vy=clamp(P.vy,-2600,2600)*WIND.power,sp=hypot(vx,vy);if(sp<12)return;
  const R=WIND.radius*clamp(S,.75,1.3)*(1+sp/5200),dx=P.x-P.lx,dy=P.y-P.ly,L=dx*dx+dy*dy||1,e=1-Math.exp(-dt*26);
  const i0=max(0,floor((min(P.x,P.lx)-2*R)/cw)),i1=min(GW-1,ceil((max(P.x,P.lx)+2*R)/cw)),j0=max(0,floor((min(P.y,P.ly)-2*R)/ch)),j1=min(GH-1,ceil((max(P.y,P.ly)+2*R)/ch));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const X=i*cw,Y=j*ch,t=clamp(((X-P.lx)*dx+(Y-P.ly)*dy)/L,0,1),d=((X-P.lx-dx*t)**2+(Y-P.ly-dy*t)**2)/(R*R),c=Math.exp(-d*1.3)*e,k=j*GW+i;ax[k]+=(vx-ax[k])*c;ay[k]+=(vy-ay[k])*c}
}
// air pressure: soft for a breeze, and it levels off in a storm, because a bent stem catches less wind
const press=v=>{const a=v/420;return a/sqrt(1+a*a*.22)};
function load(f){
  let q=0,g=0;const m=f.mv;
  for(const[i,w]of[[9,.16],[17,.26],[24,.3],[N,.5*m.area]]){const o=air(f.X[i],f.Y[i]),A=f.A[min(N-1,i)];
    const side=o[0]*cos(A)+o[1]*sin(A)-(f.v[0]*WT[min(N-1,i)][0]+f.v[1]*WT[min(N-1,i)][1])*i*f.sp.ds*f.s*.55; // wind felt by the stem, minus its own speed
    q+=press(side)*w;g=max(g,hypot(o[0],o[1]))}
  f.gust=g;return q}

// ---------- loose petals that a strong gust carries away ----------
let bits=[];
function shed(f){const u=f.sp.parts.filter(p=>p.t==='petal'&&p.w>9);if(!u.length||bits.length>46)return;const p=u[random()*u.length|0],k=p.k;
  bits.push({uv:p.uv,w:p.w,h:p.h,x:f.X[k],y:f.Y[k]-8*f.s,vx:0,vy:-20,r:random()*6.3,vr:0,s:f.s*(.3+random()*.22)*min(1,24/p.w),t:0,ph:random()*6,l:2.6+random()*2})}
const random=Math.random;
function drift(dt){for(const b of bits){const o=air(b.x,b.y);b.t+=dt;b.vx+=(o[0]*.8+22*sin(b.t*2.6+b.ph)-b.vx)*min(1,dt*2.6);b.vy+=(o[1]*.7+44+16*sin(b.t*3.4+b.ph)-b.vy)*min(1,dt*2.4);b.vr+=(b.vx*.02+1.4*sin(b.t*2.2+b.ph)-b.vr)*min(1,dt*2);b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=b.vr*dt}
  bits=bits.filter(b=>b.t<b.l&&b.x>-40&&b.x<W+40&&b.y<H+20)}
function opens(f,m,wind,dt){
  const turn=f.v[0]+f.v[1]+f.v[2]+f.rv,pu=f.st==='hold'||f.st==='lie'?0:f.pu,g=min(1,(f.gust||0)/900);
  f.sp.parts.forEach((p,n)=>{const e=f.hd[n];const wet=f.st==='cup'&&p.t==='leaf'&&f.Y[min(N,p.k+1)]>cupY(surface()-26); // leaves under water are taken off, like a florist does
    e.o+=((f.g>p.at&&!wet?1:0)-e.o)*(1-Math.exp(-dt*4.2));
    const tremble=still?0:g*WIND.flutter*sin(T*(15+n%5*2.3)+n*1.9+f.ph);
    if(p.t==='leaf')spring(e,'a','v',clamp(pu*.2-turn*.05+tremble*1.1+wind*.22,-.6,.6),8.5,.38,dt); // leaves flap
    else if(p.t==='petal'&&m.hang&&p.k<N)spring(e,'a','v',clamp(pu*m.hang*.75-turn*.1+tremble*1.6+wind*.3*sin(T*1.3+n*1.7),-.95,.95),6.4+n%3*.7,.26,dt); // bells swing
    else if(p.t==='petal')spring(e,'a','v',clamp(pu*.07-turn*.035+tremble*.22,-.3,.3),9,.42,dt)})} // the head follows a moment later
function restyle(f,px,py){
  const j=P.j,bx=f.ax,by=f.ay,want=atan2(px-P.gx-bx,-(py-P.gy-by)),L=hypot(f.X[j]-bx,f.Y[j]-by)||1;
  const far=hypot(px-P.gx-bx,py-P.gy-by)-L;f.cv=clamp(f.cv-far/C.s*.12,62,152);
  // the stem has to come out through the opening: the higher it is pulled, the more it can lean
  const own=f.flip*f.sp.th[2]+(f.tilt||0),lim=atan2(82,f.cv-14),lean=clamp(P.r0+(want-P.a0)+own,-lim,lim);f.rg=lean-own;f.cu=70-lean/lim*30;f.set=true}
function step(dt,px,py){
  T+=dt;water(dt);const breeze=still?0:1;
  for(const f of[...plants,...loose,...(pre?[pre]:[])]){
    const m=f.mv;
    if(f===pre){const b=$('form').getBoundingClientRect();f.ax=F===PHONE?W*.2:b.left+b.width/2;f.ay=b.top-8;f.s=clamp(B.S,.5,1)*.8*f.z;if(!f.goal){f.al-=dt*4;if(f.al<=0){pre=null;continue}}}
    if(f.wait>0)f.wait-=dt*SLOW;else{spring(f,'g','gv',1,GROW,1,dt*SLOW);if(still)f.g=1}
    let want=0;
    if(P.f===f&&P.mode==='style')restyle(f,px,py);
    if(P.f===f&&P.mode==='pull'){
      const j=P.j,tx=px-P.gx,ty=py-P.gy;reach(f,j,tx,ty,dt);shape(f);
      const far=hypot(tx-f.X[j],ty-f.Y[j]),taut=hypot(tx-f.ax,ty-f.ay)-f.sp.ds*f.g*f.s*j;
      const pull=HOLD.pull*clamp(S,.5,1);if(far>pull||taut>pull*.45){f.v=f.v.map(v=>v*.6);pick(f,j)}
      continue}
    if(f.st==='hold'){f.gone=0;f.al=min(1,f.al+dt*4);f.s+=(S*f.z-f.s)*min(1,dt*7);carry(f,px,py,dt);shape(f);opens(f,m,0,dt);continue}
    const out=f.st==='field'||f.st==='cup';
    if(out&&f.g>.25&&f.ax>-260&&f.ax<W+260){want=clamp(load(f),-2.6,2.6);if(!still&&f.gust>950&&random()<dt*1.5)shed(f)}else f.gust=0;
    f.pu+=(want-f.pu)*(1-Math.exp(-dt*22));
    // the resting air: slow waves that travel across the field, plus trembling in a gust
    const wind=f.st==='lie'?0:breeze*m.wind*(.16*(sin(T*1.05-f.ax*.0052+f.ay*.002)+.45*sin(T*2.1-f.ax*.009+f.ph))),shake=still?0:min(1,f.gust/900)*WIND.flutter*(sin(T*13+f.ph)+.6*sin(T*21.7+f.ph*2));
    for(let i=0;i<3;i++)spring2(f,i,(f.pu+wind+shake*(i===2?1:.35))*m.bend[i],m.speed*(1-.12*i),m.calm+min(.25,abs(f.pu)*.1),dt);
    if(f.st==='lie'){fall(f,dt);f.t+=dt;if(f.t>FADE-1)f.gone=1}
    if(f.st==='out'){f.t+=dt;if(f.t>0){f.vy-=(1500*C.s+f.vy*1.4)*dt;f.ax+=f.vx*dt;f.ay+=f.vy*dt;f.root+=f.vx*.0016*dt;f.al=min(1,1.75-f.t*2.1)}}
    if(f.st==='cup'){f.s+=(C.s*1.62*f.z-f.s)*min(1,dt*9);stand(f,dt)}
    if(f.gone)f.al-=dt
    shape(f);
    opens(f,m,wind,dt);
  }
  loose=loose.filter(f=>f.al>0);
  const m=MOVE.sprout;
  for(const s of sprouts){if(s.wait>0){s.wait-=dt*SLOW;continue}s.g+=(1-s.g)*(1-Math.exp(-dt*3));
    const x=ox+(s.x+s.bx)*kx,y=oy+(s.y+s.h)*ky,w=press(air(x,y-s.h*S*.7)[0]);s.pu+=(clamp(w,-2,2)-s.pu)*(1-Math.exp(-dt*22));
    spring(s,'a','v',(s.pu+breeze*m.wind*.12*sin(T*1.1+s.ph))*m.bend[0]*1.4,m.speed,m.calm,dt)}
}
const spring2=(f,i,g,w,z,dt)=>{f.v[i]+=((g-f.q[i])*w*w-f.v[i]*2*z*w)*dt;f.q[i]+=f.v[i]*dt};

// ---------- draw ----------
const K=ART.k,IDX=[0,1,2,2,1,3];
function ribbon(f){
  const{X,Y,A,sp}=f,s=f.s,u=ART.uv['stem'+sp.sw],hw=4*s*F.fat,L=[],e=(x,y,a,uu)=>{const nx=cos(a)*hw,ny=sin(a)*hw;L.push([x-nx,y-ny,uu,u[1]+u[3]],[x+nx,y+ny,uu,u[1]])};
  const go=()=>{for(let i=0;i+3<L.length;i+=2)for(const k of IDX){const p=L[i+k];V(p[0],p[1],p[2],p[3],f.al)}L.length=0},len=sp.L*f.g;
  e(X[0]-sin(A[0])*4*s,Y[0]+cos(A[0])*4*s,A[0],u[0]);
  for(let i=0;i<=N;i++)e(X[i],Y[i],i?i<N?(A[i-1]+A[i])/2:A[N-1]:A[0],u[0]+(4+len*i/N)*K);
  go();e(X[N],Y[N],A[N-1],u[0]+u[2]-4*K);e(X[N]+sin(A[N-1])*4*s,Y[N]-cos(A[N-1])*4*s,A[N-1],u[0]+u[2]);go();
}
// petals are drawn as they are in Figma: only moved, turned and scaled, never warped
function part(f,p,n){
  const o=f.hd[n].o;if(o<.015)return;
  const F=f.flip,r=f.A[min(N-1,p.k)]+F*(p.r0-p.t0)+f.hd[n].a,c=cos(r),s=sin(r),z=f.s*o*p.z,u=p.uv,Q=[];
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){const x=(p.x+i*p.w)*F*z,y=(p.y+j*p.h)*z;Q.push([f.X[p.k]+x*c-y*s,f.Y[p.k]+x*s+y*c,u[0]+i*u[2],u[1]+j*u[3]])}
  for(const k of IDX){const q=Q[k];V(q[0],q[1],q[2],q[3],f.al)}
}
function sprout(s){if(s.g<.02)return;const x=ox+(s.x+s.bx)*kx,y=oy+(s.y+s.h)*ky;if(x<-60||x>W+60||y<-20||y>H+90)return;const c=cos(s.a),n=sin(s.a),z=S*s.g,u=s.uv,Q=[];
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){const a=(i*s.w-s.bx)*z,b=(j-1)*s.h*z;Q.push([x+a*c-b*n,y+a*n+b*c,u[0]+i*u[2],u[1]+j*u[3]])}
  for(const k of IDX){const q=Q[k];V(q[0],q[1],q[2],q[3],1)}}
function glass(name,a){const u=ART.uv[name];for(const[i,j]of[[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])V(cupX(i*140),cupY(j*170),u[0]+i*u[2],u[1]+j*u[3],a)}
const waveAt=i=>surface()+wh[i]+(still?0:.7*sin(T*1.5+i*.35));
function pool(a,line){const u=ART.uv.water;
  for(let i=0;i<COL;i++){const x=[14+112*i/COL,14+112*(i+1)/COL],y=[waveAt(i),waveAt(i+1)],q=(e,v)=>V(cupX(x[e]),cupY(v),u[0]+x[e]*K,u[1]+v*K,a);
    q(0,y[0]);q(1,y[1]);q(0,166);q(0,166);q(1,y[1]);q(1,166);
    // a brighter line on the surface
    if(line){const w=(e,v)=>V(cupX(x[e]),cupY(v),u[0]+x[e]*K,u[1]+30*K,.75);w(0,y[0]);w(1,y[1]);w(0,y[0]+3.5);w(0,y[0]+3.5);w(1,y[1]);w(1,y[1]+3.5)}}}
function bead(d){const u=ART.uv.round_blue,z=d.r*28*C.s*.5;for(const[i,j]of[[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])V(d.x+(i*2-1)*z,d.y+(j*2-1)*z,u[0]+i*u[2],u[1]+j*u[3],.85)}
let view=null; // part of the screen that a photo takes
function draw(){
  vn=0;const held=loose.filter(f=>f.st==='hold');
  const inCup=loose.filter(f=>f.st==='cup');
  order=[...plants,...loose.filter(f=>f.st==='lie')].sort((a,b)=>(a.st==='lie'?a.ly:a.ay)-(b.st==='lie'?b.ly:b.ay));
  const flower=f=>{f.sp.parts.forEach((p,n)=>{if(n===f.sp.at)ribbon(f);part(f,p,n)});if(f.sp.at>=f.sp.parts.length)ribbon(f)};
  const small=sprouts.slice().sort((a,b)=>a.y+a.h-b.y-b.h);let i=0;
  ga=1-ST.k*ST.k*(3-2*ST.k);if(ga>.01){
  for(const f of order){if(f.ax<-220*S||f.ax>W+220*S||f.ay<-20||f.ay>H+320*S)continue;while(i<small.length&&oy+(small[i].y+small[i].h)*ky<(f.st==='lie'?f.ly:f.ay))sprout(small[i++]);
    flower(f)}
  while(i<small.length)sprout(small[i++]);
  }ga=1;
  const v0=vn;glass('glassB',1);pool(.5);loose.forEach(f=>{if(f.st==='cup'||f.st==='out')flower(f)});pool(.42,true);glass('glassF',1);drops.forEach(bead);
  if(abs(HOV.k)>.001&&!view)for(let i=v0;i<vn;i++){const q=lifted(vb[i*FL],vb[i*FL+1]);vb[i*FL]=q[0];vb[i*FL+1]=q[1]}
  held.forEach(flower);order=ST.on?inCup:order.concat(inCup,held);
  if(pre&&!ST.on)flower(pre);
  for(const b of bits){const a=min(1,(b.l-b.t)*1.6),c=cos(b.r),n=sin(b.r),flat=.45+.55*abs(cos(b.t*2.3+b.ph)),Q=[];for(let j=0;j<2;j++)for(let i=0;i<2;i++){const X=(i-.5)*b.w*b.s*flat,Y=(j-.5)*b.h*b.s;Q.push([b.x+X*c-Y*n,b.y+X*n+Y*c,b.uv[0]+i*b.uv[2],b.uv[1]+j*b.uv[3]])}for(const k of IDX){const q=Q[k];V(q[0],q[1],q[2],q[3],a)}}
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(view){for(let i=0;i<vn;i++){vb[i*FL]-=view.x;vb[i*FL+1]-=view.y}}gl.uniform2f(uR,view?view.w:W,view?view.h:H);gl.bufferSubData(gl.ARRAY_BUFFER,0,vb,0,vn*FL);gl.drawArrays(gl.TRIANGLES,0,vn);
}

let label=null;
function tag(over){
  const cup=F!==PHONE&&!ST.on&&!P.f&&P.on&&onGlass(P.x,P.y);if(cup){const t=$('tag');t.textContent='Open studio';t.style.transform=`translate(${C.x-t.offsetWidth/2}px,${C.y+158*C.s}px)`;t.style.opacity=1;return}
  const f=(P.f?.name&&P.f)||(over?.f.name&&over.f)||(label&&label.until>T&&label.f)||null,t=$('tag');
  if(f){if(t.textContent!==f.name)t.textContent=f.name;const w=t.offsetWidth,y=f.st==='field'?f.ay+6:f.st==='cup'?(ST.on?cupY(168):cupY(158)):max(...f.Y)+10;t.style.transform=`translate(${clamp(f.ax-w/2,8,W-w-8)}px,${y}px)`}
  t.style.opacity=f?1:0}

// ---------- the flower grows above the bar while you type ----------
let pre=null;
function preview(){
  const n=clean($('name').value);
  if(!/\p{L}/u.test(n)||checkName($('name').value)!=='ok'){if(pre)pre.goal=0;return}
  const r=nameFlower(n),old=pre,f=plant(species(r),0,0,r.flip,{st:'pre',tilt:0});
  if(old&&old.goal){f.g=old.g;f.gv=old.gv;f.hd.forEach((h,i)=>{h.o=(old.hd[i]?.o||0)*.85})}
  f.goal=1;pre=f}
$('name').addEventListener('input',()=>{say('');preview()});
// ---------- names: growing and keeping them ----------
const clean=s=>String(s).replace(/\s+/g,' ').trim().slice(0,200); // 200 is only a guard against spam
const colorOf=f=>f.sp.color||KIND_COLOR[f.sp.kind];
// is there enough room around this place? depth counts double, because flowers stand behind each other
function room(x,y,color){
  for(const f of plants)if(hypot(x-f.fx,(y-f.fy)*1.8)<(CLASH[color]?.includes(colorOf(f))?SPACE.clash:SPACE.between)*F.u*F.gap)return false;
  for(const s of sprouts)if(!s.turf&&hypot(x-s.x-s.bx,(y-s.y-s.h)*1.8)<SPACE.sprout)return false;return true}
// Every flower stands for a name, and its place says when it was planted: the first ones are in the middle, newer ones grow around them.
// KIN: names of the same kind (same color, so the same group of first letters) like to stand near each other. 0 = only the date counts.
// When the canvas is full, the field gets bigger and everything zooms out.
const KIN=.3,HEART=.12; // HEART: how far below the middle the first flower is rooted, so that its head is in the middle
const spread=()=>min(1,(F===PHONE?.5:.34)+sqrt(NAMES.size)*.12);
// phone: the free spot nearest to the middle. When all of Aiya's spots are taken, new ones open around them and the view zooms out
function spot(id,color){
  let h=7;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;const rnd=()=>((h=Math.imul(h^h>>>15,2246822519)+0x9e3779b9>>>0)/4294967296);
  const gap=(x,y)=>{let d=1e9;for(const f of plants)d=min(d,hypot(x-f.sx,(y-f.sy)*1.35));return d};
  let list=F.spots.filter(([x,y])=>gap(x,y)>4),g=V0.toSize;
  for(;!list.length;list.length||(g*=1.025))for(let i=0;i<700;i++){const u=rnd()*2-1,v=rnd()*2-1,a=atan2(v,u),x=u*F.rx*g,y=v*F.ry*g;if(abs(u)**3+abs(v)**3<.86+.14*sin(a*3+1)*sin(a*2)&&gap(x,y)>50)list.push([x,y])}
  let best=null,b=1e9;for(const[x,y]of list){let near=1e9,bad=0;for(const f of plants){const d=hypot(x-f.sx,(y-f.sy)*1.35);if(colorOf(f)===color)near=min(near,d);else if(d<80&&CLASH[color]?.includes(colorOf(f)))bad+=.12}
    const c=hypot(x/F.rx,y/F.ry)/g+(near<1e9?KIN*.6*min(1,near/300):0)+bad;if(c<b){b=c;best=[x,y]}}
  const[x,y]=best,o=[Math.round(MX+x),Math.round(MY+y)];o.g=g;o.k=1;o.sx=x;o.sy=y;return o}
function place(id,color){
  if(F===PHONE)return spot(id,color);
  let h=7;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;const rnd=()=>((h=Math.imul(h^h>>>15,2246822519)+0x9e3779b9>>>0)/4294967296);
  const kin=plants.filter(f=>colorOf(f)===color);
  for(let g=V0.toSize,k=spread();;k<1?k=min(1,k+.08):g*=1.06){let best=null,b=1e9;
    for(let i=0;i<600;i++){const u=rnd()*2-1,v=rnd()*2-1;if(abs(u)**2.5+abs(v)**2.5>1)continue; // a rounded rectangle, like the screen
      if(F===WIDE&&u*k<-.6&&v*k>.45)continue; // leave the glass free
      const x=MX+u*k*F.rx*g,y=MY+(F.dy+v*k*F.ry)*g;if(!room(x,y,color))continue;
      let near=1e9;for(const f of kin)near=min(near,hypot((x-f.fx)/F.rx,(y-f.fy)/F.ry)/g);
      const cost=hypot(u*k,v*k-HEART)+(kin.length?KIN*min(1,near):0);if(cost<b){b=cost;best=[Math.round(x),Math.round(y)]}}
    if(best){best.g=g;best.k=k;return best}}}
// grass: the little round sprouts from Figma. As the field grows, small groups of 1 to 3 come up here and there, with room between them
const TURF={every:[235,118],chance:.5,apart:120},turfed=new Set();
function grass(k){if(F===PHONE)return; // no sprouts between the rows on a phone
  const u=F.u,[cx,cy]=[TURF.every[0]*u,TURF.every[1]*u],rx=F.rx*k*V0.toSize*1.02,ry=F.ry*k*V0.toSize*1.04,oy0=MY+F.dy*V0.toSize;
  for(let j=-ceil(ry/cy);j<=ceil(ry/cy);j++)for(let i=-ceil(rx/cx);i<=ceil(rx/cx);i++){
    const key=i+'/'+j,q=n=>wave(i*12.9+j*78.2+n*3.3+(F===PHONE?50:0));if(turfed.has(key))continue;
    const x=MX+(i+(q(1)-.5)*.8+(j%2?.5:0))*cx,y=MY+F.dy+(j+(q(2)-.5)*.7)*cy;if(abs((x-MX)/rx)**2.8+abs((y-oy0)/ry)**2.8>1)continue;
    turfed.add(key);if(q(3)>TURF.chance)continue;
    if(sprouts.some(s=>hypot(x-s.x-s.bx,(y-s.y-s.h)*1.7)<TURF.apart*u))continue;
    const n=1+floor(q(4)*2.6);let at=x-(n-1)*13*u;
    for(let m=0;m<n;m++){const t=SPROUTS[floor(q(5+m)*SPROUTS.length)],b=y+(q(9+m)-.5)*26*u;
      sprouts.push({...t,uv:ART.uv[t.u],x:at-t.bx,y:b-t.h,turf:true,g:0,wait:still?0:.2+q(13+m)*1.4,ph:q(m)*6,a:0,v:0,pu:0});at+=(19+q(17+m)*15)*u}}}
function grow(id,name,x,y,wait){
  if(NAMES.has(id))return NAMES.get(id);
  const r=nameFlower(name),sp=species(r),raw=[x,y],p=place(id,sp.color);[x,y]=p;
  if(p.g>V0.toSize){V0.toSize=p.g;if(!V0.user)look(0,MX,MY)}
  V0.toTall=max(V0.toTall,1+F.grow*clamp((p.k-.6)/.4,0,1));
  grass(p.k);
  const f=plant(sp,x,y,r.flip,{id,name,wait,raw,sx:p.sx,sy:p.sy,tilt:(wave(r.seed+3)-.5)*(r.form==='bells'?.22:.42)});if(F===PHONE&&abs(p.sx)>70){f.g=1;shape(f);if((f.X[N]-f.ax)*p.sx>0){f.flip*=-1;f.tilt*=-1}f.g=0;shape(f)}NAMES.set(id,f);plants.push(f);closest();look(V0.user?V0.toZ:0,V0.toX,V0.toY);return f}
let db;const ready=(async()=>{try{db=await window.claude?.use?.('db')??null}catch{db=null}
  const away=!window.claude&&typeof ownDB==='function';if(away)db=ownDB(typeof SERVER_URL==='string'?SERVER_URL.trim():'');if(away)await new Promise(r=>{const w=()=>F?r():setTimeout(w,50);w()});
  if(db)db.collection('flowers').onSnapshot(s=>{const seen=new Set();let i=0;
    for(const d of[...s.docs].sort((a,b)=>String(a.data()?.at||'').localeCompare(String(b.data()?.at||'')))){const v=d.data()||{},n=clean(v.name||'');seen.add(d.id);if(/\p{L}/u.test(n)&&checkName(String(v.name))==='ok')grow(d.id,n,v.x,v.y,still?0:.3+min(3,i++*.12))}
    if(!s.metadata?.fromCache)for(const[id,f]of NAMES)if(!seen.has(id)&&!f.fresh){NAMES.delete(id);const j=plants.findIndex(p=>p.id===id);if(j>=0)plants.splice(j,1)}
  },()=>say(window.claude?'The saved flowers could not load. Please try again later.':'The other flowers could not load. If Google is blocked where you are, turn on a VPN and reload.'));return db})();
$('form').addEventListener('submit',async e=>{
  e.preventDefault();const box=$('name'),name=clean(box.value);if(!/\p{L}/u.test(name)){say(name?'Please use letters.':'Type a name first.');box.focus();return}
  const verdict=checkName(box.value);
  if(verdict!=='ok'){box.value='';if(pre)pre.goal=0;if(verdict==='self-harm'){say('');$('care').showModal()}else say(verdict==='personal-info'?'Only a name, please. No email, phone or link.':'This can’t grow here. Please use a name.');return}
  $('go').classList.add('on');setTimeout(()=>$('go').classList.remove('on'),170);
  const id=(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)).slice(0,36),r=nameFlower(name);look(0,MX,MY);const f=grow(id,name,0,0,.4),x=f.fx,y=f.fy;
  f.fresh=true;label={f,until:T+7};box.value='';if(pre)pre.goal=0;
  say('');
  const store=await Promise.race([ready,new Promise(r=>setTimeout(r,10000,null))]);
  if(!store){say('Not saved. Open the garden signed in to Claude to keep your flower.');return}
  try{await store.doc('flowers/'+id).set({name,...(F===WIDE?{x,y}:{}),at:new Date().toISOString()});f.fresh=false;if(store.mine&&F!==PHONE)say('Saved in this browser only.')}
  catch(err){say(window.claude?'Not saved. You may only have permission to view.':err?.message==='name'?'This name could not be saved. Please try a shorter one.':err?.message==='later'?'No connection to the garden now. Your flower waits here and will be sent later.':'Not saved. Please try again later.')}
});
// ---------- studio: arrange the bouquet and take its photo ----------
function studio(on){
  ST.on=on;P.f=null;P.mode='';P.pan=null;label=null;document.body.classList.toggle('studio',on);
  table();
  if(on){look(0,MX,MY);$('name').blur()}}
function table(){const n=loose.filter(f=>f.st==='cup').length;$('empty').hidden=!n;$('tip').textContent=n?F===PHONE?'':'Drag a flower to move it. Double-click to turn it around.':'The glass is empty. Go back and pick some flowers first.';$('snap').hidden=!n}
// the flowers slide up out of the glass one after the other. In the garden they grow again by themselves
$('empty').onclick=()=>{let i=0;for(const f of loose)if(f.st==='cup'){f.st='out';f.t=still?9:-.09*i++;f.vx=(f.ax-C.x+(f.X[N]-f.ax)*.6)*.7;f.vy=0;f.rv=0;f.al=still?0:1;if(f.wet)stir(f.ax,-CUP.splash*.35)}P.f=null;P.mode='';table()};
$('leave').onclick=()=>WALL?wall(false):studio(false);
stage.addEventListener('dblclick',e=>{if(!ST.on)return;const h=near(e.clientX,e.clientY,20);if(h){const f=h.f;f.flip*=-1;f.root*=-1;f.rg*=-1;f.tilt=-(f.tilt||0);f.q=f.q.map(v=>-v);f.cu=clamp(140-f.cu,36,104);f.set=true}});
let grain=null,jpeg=null;
function dots(){if(grain)return grain;grain=document.createElement('canvas');grain.width=grain.height=512;const c=grain.getContext('2d'),d=c.createImageData(512,512);for(let i=3;i<d.data.length;i+=4){d.data[i-1]=d.data[i-2]=d.data[i-3]=255;d.data[i]=random()<.5?52:0}c.putImageData(d,0,0);return grain}
function takePhoto(){
  // frame: 4:5, wide enough for every flower
  let l=C.x-66*C.s,rr=C.x+66*C.s,top=C.y-40*C.s;for(const f of loose)if(f.st==='cup')for(let i=0;i<=N;i++){const m=i>N-3?40:22;l=min(l,f.X[i]-m*f.s);rr=max(rr,f.X[i]+m*f.s);top=min(top,f.Y[i]-(i>N-3?44:22)*f.s)}
  const pad=20*C.s,bottom=C.y+186*C.s,mid=(l+rr)/2,h=max(bottom-top+pad,(rr-l+2*pad)/.8),w=h*.8;view={x:mid-w/2,y:bottom-h+max(0,(h-(bottom-top)-pad)*.42),w,h};
  const PW=1600,PH=2000,k=PW/w,o=document.createElement('canvas');o.width=PW;o.height=PH;const c=o.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,PW,PH);
  const rx=w*.95*k,ry=h*.3*k,cx=PW/2,cy=PH-ry*.42;c.save();c.translate(cx,cy);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#8cc4fa');g.addColorStop(1,'#fff');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  c.fillStyle=c.createPattern(dots(),'repeat');c.save();c.scale(1.4,1.4);c.fillRect(0,0,PW,PH);c.restore();
  const cw=cv.width,ch=cv.height;cv.width=PW;cv.height=PH;gl.viewport(0,0,PW,PH);draw();c.drawImage(cv,0,0);view=null;cv.width=cw;cv.height=ch;gl.viewport(0,0,cw,ch);draw();
  return new Promise(r=>o.toBlob(r,'image/jpeg',.93))}
// ---------- the wall: all photos ever taken ----------
const PHOTOS=new Map(),store=(async()=>{try{return await window.claude?.use?.('assets')??null}catch{return null}})(),soon=(p,t=10000)=>Promise.race([p,new Promise(r=>setTimeout(r,t,null))]);
const TINT=[['#ff6a5e','#c81f26'],['#ffd94a','#f39a16'],['#9fd6ff','#5f8df2'],['#c9a2fb','#8450dd'],['#a9d86c','#5f9d2a'],['#ffb3b0','#f07f85']],TAPE=['#ffe27a','#ffb3ae','#b4e08c','#a6d5fb','#cfb8fa','#ffc48f'];
let shown=null;
const hash=id=>{let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))%9973;return h};
function hang(){ // like by hand: different sizes, angles and gaps, pins or paper tape. The same photo always hangs the same way
  const box=$('hang'),all=[...PHOTOS].sort((a,b)=>b[1].at.localeCompare(a[1].at));$('bare').hidden=all.length>0;
  const w=min(W-32,1320),phone=W<760,col=phone?2:clamp(floor(w/265),2,5),cw=w/col,H1=Array(col).fill(0);box.style.width=w+'px';
  const keep=new Set();
  all.forEach(([id,p],n)=>{const h=hash(id),q=k=>wave(h*.37+k*7.7);
    let c=0;for(let i=1;i<col;i++)if(H1[i]<H1[c]-24)c=i;
    const pw=cw*(phone?.86:lerp(.68,.86,q(1))),x=clamp(c*cw+(cw-pw)*q(2)+(q(3)-.5)*(phone?10:34),12,w-pw-12),y=max(0,H1[c]+(n<col?q(4)*70:(q(4)-.35)*34)),hh=pw*1.25;
    let el=p.el;if(!el){el=p.el=document.createElement('button');el.type='button';const im=document.createElement('img');im.loading='lazy';im.alt=p.names.length?'Bouquet with '+p.names.join(', '):'Bouquet';im.src=p.url;el.append(im);
      const add=(k,css)=>{const e=document.createElement('i');e.className=k;e.style.cssText=css;el.append(e)};const kind=q(5),tint=TINT[floor(q(6)*6)],tp=TAPE[floor(q(7)*6)];
      if(kind<.45){el.className='print pinned';el.style.setProperty('--ox',(42+q(8)*16)+'%');add('pin',`--a:${tint[0]};--b:${tint[1]}`)}
      else if(kind<.72){el.className='print taped';el.style.setProperty('--ox','50%');add('tape',`--a:${tp};left:calc(${34+q(8)*14}% - 24px);top:-12px;rotate:${(q(9)-.5)*16}deg`)}
      else{el.className='print taped';el.style.setProperty('--ox','50%');add('tape',`--a:${tp};left:-30px;top:-3px;rotate:${-42+q(9)*10}deg`);add('tape',`--a:${TAPE[floor(q(10)*6)]};right:-30px;top:-2px;rotate:${36+q(11)*10}deg`)}
      el.onclick=()=>view1(id)}
    el.style.left=x+'px';el.style.top=y+'px';el.style.width=pw+'px';el.style.setProperty('--r',((q(12)-.5)*11).toFixed(1)+'deg');H1[c]=y+hh+(phone?26:38);keep.add(el);if(el.parentNode!==box)box.append(el)});
  for(const e of[...box.children])if(!keep.has(e))e.remove();box.style.height=max(0,...H1)+130+'px'}
let WALL=false;
function wall(on){if(on&&ST.on)studio(false);WALL=on;document.body.classList.toggle('wall',on);$('name').blur();if(pre)pre.goal=0;if(on){hang();$('wall').scrollTop=0}}
// one photo in front: just taken, or picked from the wall
function front(url,mode){$('note').hidden=mode==='wall';$('note').value='';$('wrote').textContent='';$('photo').src=url;$('saved').textContent='';$('see').hidden=$('again2').hidden=mode==='wall';$('save').hidden=$('close').hidden=mode!=='wall';if(!$('shot').open)$('shot').showModal()}
function view1(id){shown={id,...PHOTOS.get(id)};jpeg=null;front(shown.url,'wall')}
$('snap').onclick=async()=>{SOUND.shutter();const f=$('flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');
  const names=[...new Set(loose.filter(f=>f.st==='cup'&&f.name).map(f=>f.name))].slice(0,14);jpeg=await takePhoto();
  let pid;do pid=(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)).slice(0,36);while(wave(hash(pid)*.37+38.5)<.45); // new photos get tape
  shown={id:pid,url:URL.createObjectURL(jpeg),names,blob:jpeg,fresh:true};front(shown.url,'new')};
// the photo flies from the studio to its place, touches the wall, and then the pin goes in or the tapes stick down one after the other
// a strip of paper tape: one end touches first, then the strip is laid down piece by piece until it is flat, and pressed
async function stick(k,photo){
  const n=11,w=k.offsetWidth/n,h=k.offsetHeight,roll=document.createElement('i');roll.className='roll';roll.style.cssText=k.style.cssText+';opacity:1;height:'+h+'px;width:'+k.offsetWidth+'px';
  let into=roll;const jobs=[],TIME=1050,ease='cubic-bezier(.45,0,.2,1)',tone=v=>`color-mix(in srgb,var(--a) ${v}%,#fff)`;
  // a chain of small pieces, each one hinged to the piece before it, so the strip bends like paper
  for(let i=0;i<n;i++){const c=document.createElement('b'),u=document.createElement('u');c.style.cssText=`width:${w}px;left:${i?w:0}px`;u.style.cssText=`background-position:${-i*w}px 0;background-color:${tone(86)}`;if(!i)u.className='a';if(i===n-1)u.className='z';c.append(u);into.append(c);into=c;
    if(!i)continue;const o={duration:TIME*.45,delay:140+(i-1)/(n+2)*TIME,easing:ease,fill:'both'};
    jobs.push(c.animate([{transform:`rotateY(${i<3?-20:-12}deg)`},{transform:'rotateY(0deg)'}],o),u.animate([{backgroundColor:tone(86-i*3.5)},{backgroundColor:tone(86)}],o))}
  const under=document.createElement('s');roll.prepend(under);jobs.push(under.animate([{opacity:.6,transform:'translate(4px,9px) scaleX(.62)'},{opacity:0,transform:'none'}],{duration:TIME,delay:140,easing:ease,fill:'both'}));
  photo.append(roll);SOUND.tape(.16);
  jobs.push(roll.animate([{opacity:0,translate:'0 -46px'},{opacity:1,offset:.5},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.3,0,.3,1)'}));
  photo.animate([{scale:1},{scale:.986,offset:.6},{scale:1}],{duration:420,delay:TIME*.62,easing:'ease-in-out'}); // the press
  await Promise.all(jobs.map(j=>j.finished));k.style.opacity='';roll.remove()}
async function paste(id,from){
  hang();const el=PHOTOS.get(id).el,im=el.querySelector('img');im.loading='eager';
  await soon(im.decode().catch(()=>{}),500); // the picture is ready before anything moves, so no frame is lost
  if(!$('shot').open)return; // closed meanwhile: it simply hangs on the wall
  document.body.classList.add('paste');$('shot').close();wall(true);
  const box=$('hang').getBoundingClientRect(),end=()=>{document.body.classList.remove('paste')},wait=t=>new Promise(r=>setTimeout(r,t));
  if(still||!el.animate){end();return}
  // the studio melts into the wall, and the other photos come up behind
  const soft={duration:700,easing:'ease-in-out',fill:'backwards'};
  $('wall').animate([{backgroundColor:'#fff0'},{backgroundColor:'#fff'}],soft);for(const side of['::before','::after'])$('wall').animate([{opacity:0},{}],{...soft,pseudoElement:side});
  for(const p of document.querySelectorAll('.print'))if(p!==el)p.animate([{opacity:0},{opacity:1}],{...soft,delay:120});
  // the photo hangs from its pin, but it flies around its own middle: work out where that middle ends up
  const w=el.offsetWidth,h=el.offsetHeight,x=box.left+el.offsetLeft,y=box.top+el.offsetTop,deg=parseFloat(el.style.getPropertyValue('--r')),a=deg*PI/180,px=w*parseFloat(el.style.getPropertyValue('--ox'))/100,vx=w/2-px,vy=h/2-6,
    ex=vx*cos(a)-vy*sin(a)-vx,ey=vx*sin(a)+vy*cos(a)-vy,sx=from.left+from.width/2-(x+w/2),sy=from.top+from.height/2-(y+h/2),z=from.width/w,t=(u,v)=>`${u}px ${v}px`;
  const hold=[...el.querySelectorAll('.pin,.tape')];for(const k of hold)k.style.opacity=0;
  const shade=document.createElement('i');shade.className='lift';el.prepend(shade);
  el.style.transformOrigin='50% 50%';el.style.zIndex=20;el.style.willChange='translate,scale,rotate';
  // one long movement: slow start, glide, and it comes to rest without a stop. The arc and the turn run on top of it
  const FLY=1250,glide={duration:FLY,easing:'cubic-bezier(.55,0,.1,1)',fill:'both'},run=[el.animate([{translate:t(sx,sy)},{translate:t(ex,ey)}],glide),el.animate([{scale:z},{scale:1}],glide),
    el.animate([{rotate:'0deg'},{rotate:deg+'deg'}],{...glide,easing:'cubic-bezier(.45,0,.15,1)'}),
    el.animate([{transform:'translateY(0)',easing:'cubic-bezier(.4,0,.6,1)'},{transform:'translateY(-26px)',offset:.42,easing:'cubic-bezier(.4,0,.3,1)'},{transform:'translateY(0)'}],{duration:FLY})];
  shade.animate([{opacity:1},{opacity:0}],{...glide,easing:'cubic-bezier(.6,0,.3,1)'});
  const damp=(A,turns,fade,n=48)=>Array.from({length:n+1},(_,i)=>{const u=i/n;return{transform:`rotate(${(A*Math.exp(-fade*u)*sin(u*turns*2*PI)*(1-u)).toFixed(3)}deg)`}});
  try{
    await wait(FLY-260); // the last part of the glide is almost still: the hand is already there
    const pin=hold.find(k=>k.className==='pin');let last=null;
    if(pin){pin.style.opacity='';last=pin.animate([{opacity:0,translate:'16px -34px',scale:1.7},{opacity:1,offset:.45},{opacity:1,translate:'0 0',scale:1}],{duration:380,easing:'cubic-bezier(.4,0,.2,1)'}).finished}
    else{await wait(200);for(const k of hold){last=stick(k,el);await wait(700)}}
    await Promise.all([last,...run.map(r=>r.finished)]);
    for(const r of run)r.cancel();el.style.transformOrigin='';el.style.willChange='';el.style.zIndex=6;
    for(const k of hold)k.style.transformOrigin='';
    if(pin)await el.animate(damp(4.2,2.6,2.2),{duration:2100}).finished;
  }catch{}
  for(const r of run)r.cancel();for(const k of hold)k.style.opacity='';shade.remove();el.style.transformOrigin='';el.style.willChange='';el.style.zIndex='';end()}
// the note: written by hand along the bottom of the picture, and part of the picture from then on
const FONT="'Beth Ellen','Caveat',cursive",tidy=s=>String(s).replace(/\s+/g,' ').trim().slice(0,200);
// short notes stay on one line; longer ones get smaller and go on two or three. Sizes are parts of the photo's width
const pen=document.createElement('canvas').getContext('2d');
function lines(t){let out=[],z=.041;const wrap=()=>{pen.font=z*1000+'px '+FONT;out=[];let l='';for(let w of t.split(' ')){while(pen.measureText(w).width>900&&w.length>1){let n=w.length;while(pen.measureText(w.slice(0,n)).width>900)n--;if(l){out.push(l);l=''}out.push(w.slice(0,n));w=w.slice(n)}
      if(l&&pen.measureText(l+' '+w).width>900){out.push(l);l=w}else l=l?l+' '+w:w}if(l)out.push(l)};
  for(const[most,least]of[[1,.034],[2,.026],[3,.018],[99,.014]]){for(z=min(z,.041);z>=least;z-=.001){wrap();if(out.length<=most)return{z,out}}z+=.001}return{z,out}}
$('note').addEventListener('input',()=>{const t=tidy($('note').value),ok=!t||checkName(t)==='ok',w=$('photo').clientWidth,{z,out}=lines(ok?t:'');$('saved').textContent='';$('wrote').textContent=out.join('\n');$('wrote').style.fontSize=w*z+'px'});
$('note').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('note').blur()}});
async function signed(){ // the picture with its note, or null if the note is not allowed
  const raw=shown.blob,t=shown.fresh?tidy($('note').value):'';if(!t)return raw;
  const v=checkName(t);if(v!=='ok'){$('note').value='';$('wrote').textContent='';if(v==='self-harm')$('care').showModal();else $('saved').textContent=v==='personal-info'?'Only a name, please. No email, phone or link.':'This note can’t go on a photo. Please write something kind.';return null}
  try{await soon(document.fonts.load("64px "+FONT,t),3000)}catch{}
  const im=await createImageBitmap(raw),o=document.createElement('canvas');o.width=im.width;o.height=im.height;const c=o.getContext('2d');c.drawImage(im,0,0);
  const{z,out}=lines(t),px=z*im.width;c.font=px+'px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#2c62a8';out.forEach((l,i)=>c.fillText(l,im.width/2,im.height*.966-px*(.75+1.5*(out.length-1-i))));
  return new Promise(r=>o.toBlob(r,'image/jpeg',.93))}
async function keepPhoto(){
  const me=shown;const pic=await signed();if(!pic||shown!==me||!me.fresh)return;if(pic!==me.blob){me.blob=pic;me.url=URL.createObjectURL(pic)}
  const{id,url,names,blob}=me,at=new Date().toISOString(),note=t=>{$('wallsay').textContent=t;clearTimeout(note.t);note.t=setTimeout(()=>$('wallsay').textContent='',6000)};me.fresh=false;me.local=true;
  PHOTOS.set(id,{url,names,at,local:true});paste(id,$('photo').getBoundingClientRect());
  if(!window.claude){try{await ownPhotos.put({id,names,at,blob})}catch{note('Your browser did not keep it.')}return}
  const[a,d]=await Promise.all([soon(store),soon(ready)]);
  if(!a||!d){note('On the wall until you close the page. Only editors can keep photos.');return}
  try{const u=await a.upload(blob,{type:'image/jpeg'});await d.doc('photos/'+id).set({asset:u.id,names,at});const q=PHOTOS.get(id);if(q){q.asset=u.id;q.local=false}}catch{note('Could not be kept on the wall.')}}
ready.then(d=>d?.collection('photos').onSnapshot(s=>{const seen=new Set();
  for(const x of s.docs){const v=x.data()||{};seen.add(x.id);if(!/^[\w-]{8,64}$/.test(v.asset||'')||PHOTOS.get(x.id)?.asset)continue;const had=PHOTOS.get(x.id);PHOTOS.set(x.id,{...had,url:had?.url||'/_blob/'+v.asset,asset:v.asset,local:false,at:String(v.at||''),names:(Array.isArray(v.names)?v.names:[]).map(n=>clean(n)).filter(n=>n&&checkName(n)==='ok').slice(0,14)})}
  if(!s.metadata?.fromCache)for(const[id,p]of PHOTOS)if(!seen.has(id)&&!p.local)PHOTOS.delete(id);if(WALL)hang()},()=>{}));
if(!window.claude&&typeof ownPhotos==='object')ownPhotos.all().then(l=>{for(const p of l)if(p.blob&&!PHOTOS.has(p.id))PHOTOS.set(p.id,{url:URL.createObjectURL(p.blob),names:p.names||[],at:String(p.at||''),local:true});if(WALL)hang()}).catch(()=>{});
const saver=(async()=>{try{return await window.claude?.use?.('downloads')??null}catch{return null}})();
$('save').onclick=async()=>{const say2=t=>$('saved').textContent=t,name='spring-garden-bouquet.jpg';
  if(!window.claude){const a=document.createElement('a');a.href=shown.url;a.download=name;a.click();say2('Saved.');return}
  const d=await soon(saver,8000);if(!d){say2('Right-click the photo and choose “Save image as…”.');return}
  try{await d.save({filename:name,data:await(await fetch(shown.url)).blob()});say2('Saved.')}catch{say2('Not saved. You can also right-click the photo to save it.')}};
$('see').onclick=()=>{if(shown?.fresh)keepPhoto()};$('wallgo').onclick=()=>wall(true);
$('again2').onclick=$('close').onclick=()=>$('shot').close();
// the title grows the whole garden again
$('home').onclick=()=>{if(WALL){wall(false);return}if(ST.on){studio(false);return}loose=[];P.f=null;P.mode='';label=null;say('');look(0,MX,MY);plants=plants.map((f,i)=>{const n=plant(f.sp,f.fx,f.fy,f.flip,{id:f.id,name:f.name,fresh:f.fresh,raw:f.raw,sx:f.sx,sy:f.sy,tilt:f.tilt,wait:still?0:.1+wave(i+7)*1.6});if(f.id)NAMES.set(f.id,n);return n});sprouts.forEach((s,i)=>{s.g=0;s.wait=still?0:.1+wave(i+40)*1.4})};
$('about').onclick=()=>$('info').showModal();for(const d of document.querySelectorAll('dialog'))d.onclick=e=>{if(e.target===d||e.target.closest('.shut'))d.close()};
try{const hot=window.claude?.hot;hot?.snapshot?.(()=>({name:$('name').value}));hot?.ready?.(d=>{if(d?.name&&!$('name').value)$('name').value=d.name})}catch{}

// ---------- loop ----------
let last=0,SLOW=1; // SLOW: on a slow phone flowers still grow in the same time
function tick(now){
  const dt=clamp((now-last)/1000,.001,.04);SLOW=clamp((now-last)/1000/dt,1,6);last=now;if(WALL)return;const tx=P.x-P.lx,ty=P.y-P.ly,n=clamp(ceil(dt/(plants.length>110?.017:.0085)),1,5),e=1-Math.exp(-dt*11);
  P.vx+=((P.on?tx/dt:0)-P.vx)*e;P.vy+=((P.on?ty/dt:0)-P.vy)*e;
  P.ax=lerp(P.ax||0,(P.vx-(P.ox||0))/dt,e);P.ay=lerp(P.ay||0,(P.vy-(P.oy||0))/dt,e);P.ox=P.vx;P.oy=P.vy;
  blow(dt);
  for(let i=1;i<=n;i++)step(dt/n,P.lx+tx*i/n,P.ly+ty*i/n);P.lx=P.x;P.ly=P.y;
  const go=ST.on?1:0;if(ST.k!==go){ST.k=still?go:clamp(ST.k+(go?1:-1)*dt/.75,0,1);glassTo()}
  drift(dt);glide(dt);draw();const over=P.on&&!P.pan?near(P.x,P.y,16):null;hover(!ST.on&&P.on&&!P.pan&&(P.f?P.mode==='hold'&&ready2(P.f):abs(P.x-C.x)<54*C.s&&onGlass(P.x,P.y)),dt);stage.className=P.f?'has':P.pan?'pan':onGlass(P.x,P.y)&&!ST.on&&P.on?'cup':'';tag(over);
}
const loop=t=>{tick(t);requestAnimationFrame(loop)};
const im=new Image();im.onload=()=>{
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameteri(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
  start()};
function start(){layout();closest();addEventListener('resize',()=>{layout();if(WALL)hang()});window.__g={tick,wall,PHOTOS,studio,takePhoto,ST,get bits(){return bits},air,P,get plants(){return plants},get loose(){return loose},grow,place,look,zoomAt,V0,C,wave:()=>[Math.min(...wh).toFixed(1),Math.max(...wh).toFixed(1)],get S(){return S}};if(!location.hash.includes('still'))requestAnimationFrame(loop)}
im.src=ATLAS;
}}
