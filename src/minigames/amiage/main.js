import * as THREE from 'three-r128';
import '@fontsource/dela-gothic-one/400.css';
import '@fontsource/zen-kaku-gothic-new/500.css';
import '@fontsource/zen-kaku-gothic-new/700.css';
import '@fontsource/zen-kaku-gothic-new/900.css';
import * as MG from '../bridge.js';
import { t as tr } from '../../i18n/i18n.js';
import { coinText } from '../../ui/currency.js';
import { SongClock, pickNote } from './rhythm.js';

{
const $=s=>document.querySelector(s);
const T=THREE,cv=$('#c');
// 3D を始められない端末（メモリ不足など）では、押せない画面のままにせず知らせる
let R=null;try{R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){console.warn(e)}
if(!R){$('#err').hidden=false;$('#title').hidden=true}else{
// ---------- constants ----------
const HIT_X=3.3,HIT_Y=1.38,RAMP=3.2,SPACING=4.4,VIEW=52,NET_Y=.1;
const SP={crab:{n:tr('ワタリガニ'),b:0,v:800,ts:.4,sc:.72},ise:{n:tr('伊勢海老'),b:1,v:4500,ts:.3,sc:.62},asahi:{n:tr('アサヒガニ'),b:2,v:2500,ts:.42,sc:.72},
  uchiwa:{n:tr('ウチワエビ'),b:2,v:6000,ts:.36,sc:.64},semi:{n:tr('セミエビ'),b:2,v:8000,ts:.36,sc:.68},star:{n:tr('ヒトデ'),b:-1,v:-300,ts:.4,sc:.75}};
const CRUST=['crab','ise','asahi','uchiwa','semi'];
const BC=[0x2f8cff,0xff4b2b,0xffc21a],STARC=0xb9b3c7;
const DIFF=[{n:tr('凪'),bpm:96,bars:26,e8:0,d:.55,seed:7},{n:tr('中潮'),bpm:116,bars:32,e8:.16,d:.68,seed:21},{n:tr('時化'),bpm:136,bars:38,e8:.34,d:.78,seed:44}];
const WIN=[.05,.095,.145],JN=[tr('ピタリ'),tr('上手い'),tr('ギリ')],JM=[1,.8,.5];
const fmt=n=>coinText(n); // ゲーム内の金額はコイン（¥ は実際の課金の値段だけ）
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let best=store.get('amiage-best',{}),offMs=store.get('amiage-off',0),diff=store.get('amiage-diff',1);
if(!(diff>=0&&diff<3))diff=1;
function rng(seed){let s=seed>>>0;return()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296}

// ---------- chart ----------
function chart(d){const r=rng(d.seed),n=[],spb=60/d.bpm;let lastRare=-9;
  for(let bar=2;bar<d.bars;bar++){const pr=(bar-2)/(d.bars-2);
    for(let e=0;e<8;e++){const on=e%2==0;let p=on?d.d*(.7+.4*pr):d.e8*(.4+pr);
      if(bar%8==7&&e>=4)p*=.25;
      if(r()>p)continue;
      const beat=bar*4+e/2,k=r();let sp;
      if(k<.1&&beat-lastRare>=4){sp=['asahi','uchiwa','semi'][Math.floor(r()*3)];lastRare=beat}
      else if(k<.22&&n.length>3)sp='star';else if(k<.5)sp='ise';else sp='crab';
      n.push({t:beat*spb,sp,b:SP[sp].b,st:0,z:(r()-.5)*.35});}}
  return n}

// ---------- audio ----------
let AC=null,master,nb,bassF,leadF;
const NOTE=m=>440*Math.pow(2,(m-69)/12);
const PROG=[[45,[57,60,64]],[41,[57,60,65]],[48,[60,64,67]],[43,[59,62,67]]];
function initAudio(){const C=window.AudioContext||window.webkitAudioContext;AC=new C();
  const comp=AC.createDynamicsCompressor();master=AC.createGain();master.gain.value=.8;master.connect(comp);comp.connect(AC.destination);
  nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const dd=nb.getChannelData(0);for(let i=0;i<dd.length;i++)dd[i]=Math.random()*2-1;
  bassF=AC.createBiquadFilter();bassF.type='lowpass';bassF.frequency.value=650;bassF.connect(master);
  leadF=AC.createBiquadFilter();leadF.type='lowpass';leadF.frequency.value=2600;leadF.connect(master);
  const ws=AC.createBufferSource();ws.buffer=nb;ws.loop=true;const wf=AC.createBiquadFilter();wf.type='lowpass';wf.frequency.value=420;
  const wg=AC.createGain();wg.gain.value=.06;const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.13;lg.gain.value=.035;
  lfo.connect(lg);lg.connect(wg.gain);ws.connect(wf);wf.connect(wg);wg.connect(master);ws.start();lfo.start();}
function env(g,t,a,pk,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function tone(t,f,type,pk,d,dest){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);env(g,t,.005,pk,d);o.connect(g);g.connect(dest||master);o.start(t);o.stop(t+d+.05)}
function nz(t,type,f,q,pk,d){const s=AC.createBufferSource();s.buffer=nb;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();env(g,t,.002,pk,d);s.connect(fl);fl.connect(g);g.connect(master);s.start(t,Math.random());s.stop(t+d+.05)}
function kick(t){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);env(g,t,.003,.85,.22);o.connect(g);g.connect(master);o.start(t);o.stop(t+.3)}
let phrase=[];
function makePhrase(seed){const r=rng(seed);phrase=[];for(let b=0;b<4;b++){const ch=PROG[b][1];for(let e=0;e<8;e++){phrase.push(r()<(e%2?.55:.25)?0:ch[Math.floor(r()*3)]+12+(r()<.2?12:0))}}}
function playSlot(i,t,bars){const bar=Math.floor(i/8),e=i%8,pr=PROG[bar%4],spb8=30/bpm;
  if(bar>bars){return}
  if(bar==bars){if(e==0){kick(t);nz(t,'highpass',5000,.5,.25,1.2);pr[1].forEach(m=>tone(t,NOTE(m),'triangle',.07,1.6,leadF));tone(t,NOTE(45-12+12),'sawtooth',.25,1.4,bassF)}return}
  if(e%2==0)kick(t);
  nz(t,'highpass',7500,.7,e%2?.11:.05,.045);
  if(bar>=1&&(e==2||e==6))nz(t,'bandpass',1800,.9,.28,.13);
  if(bar>=1){const bn={0:0,3:0,4:7,6:12}[e];if(bn!=null)tone(t,NOTE(pr[0]+bn-12+12),'sawtooth',.22,spb8*1.6,bassF)}
  if(bar>=2){if(e==0)pr[1].forEach(m=>tone(t,NOTE(m),'triangle',.035,spb8*7,leadF));const m=phrase[(bar%4)*8+e];if(m)tone(t,NOTE(m),'square',.075,spb8*1.3,leadF)}}
// 音は無くても遊べる（作れない・止まっているときは鳴らさないで進める）
const wake=()=>{if(AC&&AC.state!=='running')return AC.resume().catch(()=>{})};
const latency=()=>Math.min(.4,Math.max(0,AC?.outputLatency||AC?.baseLatency||0));
function sfx(k,sp){if(AC?.state!=='running')return;const t=AC.currentTime;
  if(k=='miss'){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(70,t+.25);env(g,t,.005,.3,.28);o.connect(g);g.connect(master);o.start(t);o.stop(t+.35);nz(t+.05,'lowpass',900,.5,.25,.3)}
  else if(k=='junk')tone(t,92,'square',.14,.25);
  else if(k=='whiff')nz(t,'highpass',3000,.5,.05,.04);
  else if(k=='splash')nz(t,'bandpass',1200,.6,.12,.25);}

// ---------- three ----------
let pr=Math.min(devicePixelRatio||1,2);R.setPixelRatio(pr);
const S=new T.Scene();S.background=new T.Color(0x7fb3bd);
const cam=new T.PerspectiveCamera(36,1,.5,300),camT=new T.Vector3(6.4,0,1.5);
S.add(new T.HemisphereLight(0xfff1d6,0x245a6e,.95));
const sun=new T.DirectionalLight(0xffe3c0,.85);sun.position.set(-8,20,10);S.add(sun);
const seaU={uT:{value:0},uOff:{value:0},uDeep:{value:new T.Color(0x0a4357)},uLite:{value:new T.Color(0x1d8791)},uHaze:{value:new T.Color(0x7fb3bd)},uC:{value:new T.Vector2(camT.x,camT.z)}};
const sea=new T.Mesh(new T.PlaneGeometry(260,260),new T.ShaderMaterial({uniforms:seaU,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uT,uOff;uniform vec3 uDeep,uLite,uHaze;uniform vec2 uC;varying vec3 vW;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 p=vW.xz+vec2(uOff,0.);float a=n(p*.06+uT*.02)*.6+n(p*.15-uT*.05)*.4;vec3 c=mix(uDeep,uLite,a);
  float w=n(vec2(p.x*.5+p.y*.5,(p.y-p.x)*1.6)+uT*.25);c+=vec3(.7,.85,.9)*smoothstep(.76,.9,w)*.2;
  float g=n(p*2.3+vec2(uT*.8,uT*.3));c+=vec3(1.,.93,.8)*pow(g,14.)*1.2;
  c=mix(c,uHaze,smoothstep(30.,75.,length(vW.xz-uC)));gl_FragColor=vec4(c,1.);}`}));
sea.rotation.x=-Math.PI/2;sea.position.x=10;S.add(sea);

const MC={},M=c=>MC[c]||(MC[c]=new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.55,metalness:.05}));
const V=(x,y,z)=>new T.Vector3(x,y,z),UP=V(0,1,0),SPH=new T.SphereGeometry(1,9,6);
function limb(m,a,b,r){const d=b.clone().sub(a),L=d.length(),k=new T.Mesh(new T.CylinderGeometry(r,r*.75,L,5),m);k.position.copy(a).addScaledVector(d,.5);k.quaternion.setFromUnitVectors(UP,d.normalize());return k}
function blob(m,x,y,z,sx,sy,sz){const k=new T.Mesh(SPH,m);k.position.set(x,y,z);k.scale.set(sx,sy,sz);return k}
function crab(o){const g=new T.Group(),mb=M(o.body),mc=M(o.claw),mt=M(o.tip);
  const body=new T.Mesh(new T.CylinderGeometry(.5,.56,o.h,o.seg),mb);body.scale.set(o.len,1,o.wid);body.position.y=o.h/2;g.add(body);
  for(const s of[-1,1]){
    if(o.spine){const c=new T.Mesh(new T.ConeGeometry(.07,.45,4),mb);c.rotation.x=s*Math.PI/2;c.position.set(0,o.h*.6,s*(.5*o.wid+.18));g.add(c)}
    const a=V(.25,.08,s*.3),b=V(.65,.1,s*(.45+o.wid*.2)),c=V(1,.1,s*.35);
    g.add(limb(mc,a,b,.07*o.cs),limb(mc,b,c,.08*o.cs),blob(mc,c.x+.08,.1,c.z,.22*o.cs,.08,.11*o.cs),limb(mt,V(c.x+.15,.1,c.z),V(c.x+.42*o.cs,.1,c.z-s*.12),.05));
    for(let i=0;i<3;i++){const x=.12-i*.2;g.add(limb(mc,V(x,.06,s*.4*o.wid),V(x-.3,.02,s*(.55*o.wid+.45)),.035))}
    g.add(o.pad?blob(mc,-.6,.04,s*.75,.18,.03,.11):limb(mc,V(-.45,.06,s*.35),V(-.7,.02,s*.85),.035));}
  if(o.dots)for(const[x,z]of[[.05,.22],[-.15,-.25],[-.05,0],[.12,-.05]])g.add(blob(M(0xe8f0ff),x,o.h+.01,z,.06,.02,.06));
  return g}
function lobster(){const g=new T.Group(),mb=M(0x8c2a1a),md=M(0xd98b4a),ml=M(0x5e1a10);
  g.add(blob(mb,.35,.2,0,.55,.2,.24));
  for(let i=0;i<5;i++)g.add(blob(i%2?md:mb,-.25-i*.21,.17-i*.01,0,.13,.15-i*.012,.22-i*.02));
  for(const s of[-1,1]){g.add(blob(mb,-1.32,.08,s*.1,.2,.03,.1),limb(md,V(.8,.25,s*.12),V(1.5,.3,s*.45),.05),limb(md,V(1.5,.3,s*.45),V(2.4,.28,s*.75),.03),limb(ml,V(.85,.25,s*.06),V(1.15,.25,s*.2),.025));
    for(let i=0;i<4;i++){const x=.5-i*.17;g.add(limb(md,V(x,.1,s*.15),V(x-.15,.02,s*.5),.025))}
    const h=new T.Mesh(new T.ConeGeometry(.06,.22,4),ml);h.rotation.z=-Math.PI/2;h.position.set(.88,.33,s*.1);g.add(h);}
  g.add(blob(mb,-1.38,.08,0,.22,.03,.1));return g}
function flat(o){const g=new T.Group(),mb=M(o.c),md=M(o.d);
  const c=new T.Mesh(new T.CylinderGeometry(.5,.55,.16,8),mb);c.scale.set(o.l,1,o.w);c.position.y=.1;g.add(c);
  for(const s of[-1,1]){g.add(blob(md,.62*o.l+.1,.1,s*.22*o.w,.22,.04,.2*o.w));for(let i=0;i<3;i++){const x=.2-i*.25;g.add(limb(md,V(x,.08,s*.4*o.w),V(x-.2,.02,s*(.5*o.w+.3)),.035))}}
  for(let i=0;i<4;i++)g.add(blob(i%2?md:mb,-.55-i*.17,.1,0,.12,.09,.3-i*.04));
  g.add(blob(mb,-1.25,.06,0,.15,.03,.28));return g}
function star(){const g=new T.Group(),m=M(0x7b4bb4);g.add(blob(m,0,.08,0,.22,.08,.22));
  for(let i=0;i<5;i++){const a=i/5*Math.PI*2,k=new T.Mesh(new T.ConeGeometry(.15,.7,4),m);k.rotation.set(0,a,-Math.PI/2);k.scale.set(.45,1,1);k.position.set(Math.cos(a)*.42,.06,-Math.sin(a)*.42);g.add(k)}return g}
const TPL={crab:crab({body:0x3b5f9e,claw:0x4f80cf,tip:0xd2573a,h:.22,seg:6,len:.8,wid:1.35,cs:1,spine:1,pad:1,dots:1}),ise:lobster(),
  asahi:crab({body:0xe2482a,claw:0xf06a3c,tip:0xfff0e0,h:.36,seg:9,len:1.05,wid:.9,cs:.75}),
  uchiwa:flat({c:0x9a5a2c,d:0xc98a4f,l:1,w:1.45}),semi:flat({c:0x8f5a32,d:0xd7a15e,l:.95,w:1.1}),star:star()};
const RG=new T.RingGeometry(.85,1.02,40).rotateX(-Math.PI/2);
const RM=[...BC,STARC].map(c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.95,depthWrite:false}));

// boat
const boat=new T.Group();S.add(boat);
const HULL=new T.Shape();HULL.moveTo(-4,-1.15);HULL.lineTo(1.4,-1.3);HULL.quadraticCurveTo(3.7,-1.15,4.7,0);HULL.quadraticCurveTo(3.7,1.15,1.4,1.3);HULL.lineTo(-4,1.15);HULL.closePath();
function ext(d,c,y,s){const ge=new T.ExtrudeGeometry(HULL,{depth:d,bevelEnabled:false,curveSegments:10});ge.rotateX(-Math.PI/2);const k=new T.Mesh(ge,M(c));k.scale.set(s,1,s);k.position.y=y;boat.add(k);return k}
ext(.35,0xc23a2a,-.45,.97);ext(.95,0xf4f1ea,-.15,1);ext(.04,0xb58556,.8,.9);
const box=(w,h,d,c,x,y,z,p=boat)=>{const k=new T.Mesh(new T.BoxGeometry(w,h,d),M(c));k.position.set(x,y,z);p.add(k);return k};
box(1.7,1.1,1.7,0xf4f1ea,-2.3,1.35,0);box(.06,.38,1.3,0x1d3340,-1.43,1.55,0);box(2,.12,2,0x2c5f8f,-2.3,1.96,0);box(.08,1.7,.08,0xdddddd,-2.6,2.85,0);
const fc=document.createElement('canvas');fc.width=128;fc.height=80;{const x=fc.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,80);x.fillStyle='#1f5fbf';x.fillRect(0,54,128,26);x.fillStyle='#ffc21a';x.fillRect(0,48,128,6);x.fillStyle='#e23a2a';x.beginPath();x.arc(34,28,18,0,7);x.fill();x.fillStyle='#111';x.font='900 26px sans-serif';x.fillText(tr('大漁'),60,38)}
const flag=new T.Mesh(new T.PlaneGeometry(1.25,.78),new T.MeshBasicMaterial({map:new T.CanvasTexture(fc),side:T.DoubleSide}));flag.geometry.translate(-.63,0,0);flag.position.set(-2.62,3.25,0);boat.add(flag);
box(.5,.32,.5,0x3d4a52,HIT_X-.1,.98,-.45);box(.5,.32,.5,0x3d4a52,HIT_X-.1,.98,.45);
const roller=new T.Mesh(new T.CylinderGeometry(.2,.2,1.3,14).rotateX(Math.PI/2),M(0xf2c230));roller.position.set(HIT_X,HIT_Y-.2,0);boat.add(roller);
const TUB=[V(1.85,1.06,-.5),V(.75,1.06,-.5),V(-.35,1.06,-.5)],tubs=[[],[],[]];
TUB.forEach((p,i)=>{box(.95,.45,.8,[0x2a6fd0,0xd24a2a,0xe0a800][i],p.x,p.y,p.z);box(.82,.02,.68,0x10252e,p.x,p.y+.23,p.z)});
const pile=blob(M(0x1f4a3a),1.95,.86,.55,.6,.16,.42);boat.add(pile);
// net
const nc=document.createElement('canvas');nc.width=nc.height=64;{const x=nc.getContext('2d');x.strokeStyle='rgba(235,245,240,.8)';x.lineWidth=2;x.beginPath();x.moveTo(0,0);x.lineTo(64,64);x.moveTo(64,0);x.lineTo(0,64);x.stroke()}
const ntx=new T.CanvasTexture(nc);ntx.wrapS=ntx.wrapT=T.RepeatWrapping;ntx.repeat.set(VIEW,1.6);
const strip=new T.Mesh(new T.PlaneGeometry(VIEW,1.6).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:ntx,transparent:true,depthWrite:false,color:0xd8eee6}));
strip.position.set(HIT_X+RAMP+VIEW/2,.04,-.25);S.add(strip);
const under=new T.Mesh(new T.PlaneGeometry(VIEW,1.9).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x06303e,transparent:true,opacity:.35,depthWrite:false}));under.position.set(strip.position.x,.02,-.25);S.add(under);
const RL=Math.hypot(RAMP,HIT_Y-.04),rtx=ntx.clone();rtx.needsUpdate=true;rtx.repeat.set(RL,1.3);
const ramp=new T.Mesh(new T.PlaneGeometry(RL,1.3).rotateX(-Math.PI/2).rotateZ(-Math.atan2(HIT_Y-.04,RAMP)),new T.MeshBasicMaterial({map:rtx,transparent:true,depthWrite:false,color:0xd8eee6,side:T.DoubleSide}));
ramp.position.set(HIT_X+RAMP/2,(HIT_Y+.04)/2,-.15);S.add(ramp);
const target=new T.Mesh(new T.RingGeometry(1.0,1.12,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}));target.position.set(HIT_X,HIT_Y+.06,0);S.add(target);
// instanced: floats, wake, drops
const D=new T.Object3D(),FN=40,floats=new T.InstancedMesh(new T.SphereGeometry(.2,10,7),new T.MeshStandardMaterial({roughness:.4}),FN);S.add(floats);
const cOr=new T.Color(0xff6a1f),cWh=new T.Color(0xf6f6f0);for(let i=0;i<FN;i++)floats.setColorAt(i,cOr);
const WN=90,wk=new T.InstancedMesh(new T.CircleGeometry(.5,12).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xeaf7f7,transparent:true,opacity:.3,depthWrite:false}),WN);S.add(wk);
const W=[...Array(WN)].map(()=>({l:9,m:1,x:0,z:0,v:0}));let wi=0,wAcc=0;
function addWake(x,z,v,m){const w=W[wi=(wi+1)%WN];w.l=0;w.m=m;w.x=x;w.z=z;w.v=v}
const DN=100,dr=new T.InstancedMesh(new T.SphereGeometry(.07,5,4),new T.MeshBasicMaterial({color:0xe9f6ff}),DN);S.add(dr);
const DR=[...Array(DN)].map(()=>({on:0,p:V(0,0,0),v:V(0,0,0)}));let di=0;
function splash(x,y,z,k,up=4){for(let i=0;i<k;i++){const d=DR[di=(di+1)%DN];d.on=1;d.p.set(x,y,z);d.v.set((Math.random()-.5)*2.5,up*(.6+Math.random()*.6),(Math.random()-.5)*2.5)}}
const BR=[...Array(6)].map(()=>{const m=new T.Mesh(new T.RingGeometry(.8,1,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false}));m.visible=false;m.position.copy(target.position);S.add(m);return{m,t:9}});let bi=0;
function burst(c){const b=BR[bi=(bi+1)%6];b.t=0;b.m.material.color.setHex(c);b.m.visible=true}

function resize(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;
  const pt=cam.aspect<.75,f=pt?1.35:cam.aspect<1.1?1.22:1,c=pt?V(8.1,0,-.4):camT;cam.position.set(c.x-(pt?17:13)*f,21*f,c.z+(pt?6:13)*f);cam.lookAt(c);cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(cv);resize();

// ---------- game state ----------
let state='title',bpm=100,U=SPACING*100/60,notes=[],act=[],ni=0,cur=0,idleT=0,dist=0,slot=0,bars=0,endT=0,endAt=0,starting=false;
const song=new SongClock();
let yen=0,combo=0,maxC=0,maxYen=1,tally={},st={j:[0,0,0],miss:0,junk:0};
const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock=()=>song.pos-offMs/1000;
// 音が止まっていた間の拍は鳴らさずに飛ばす（戻ったときに一度に鳴らさない）
function sched(){if(state!=='play'||!song.sync(AC))return;const spb8=30/bpm,a=AC.currentTime;
  if(song.pos<spb8*8)song.lat+=(latency()-song.lat)*.1;
  for(let at;(at=song.audioTime(slot*spb8))<a+.15;slot++)if(at>=a)playSlot(slot,at,bars)}
setInterval(sched,25);
function clearCatch(){for(const n of act){if(n.m)S.remove(n.m);if(n.r)S.remove(n.r)}act=[];tubs.forEach(t=>{t.forEach(g=>boat.remove(g));t.length=0})}
async function start(){if(starting||!MG.begin())return;starting=true;
  if(!AC)try{initAudio()}catch(e){AC=null}
  await Promise.race([wake(),new Promise(r=>setTimeout(r,500))]);starting=false;const d=DIFF[diff];store.set('amiage-diff',diff);
  bpm=d.bpm;U=SPACING*bpm/60;bars=d.bars;notes=chart(d);makePhrase(d.seed+3);clearCatch();ni=0;
  yen=0;combo=0;maxC=0;st={j:[0,0,0],miss:0,junk:0};tally={};CRUST.forEach(k=>tally[k]={c:0,m:0,y:0});
  let k=0;maxYen=0;notes.forEach(n=>{if(n.b>=0){k++;maxYen+=Math.round(SP[n.sp].v*(1+Math.min(k,50)/100)/10)*10}});
  song.start(.35,latency());slot=0;cur=-.4;
  endT=(bars+1)*4*60/bpm;endAt=0;state='play';show();hud();if(document.hidden)pause()}
function show(){$('#title').hidden=state!=='title';$('#result').hidden=state!=='result';$('#pause').hidden=state!=='pause';
  $('#hud').hidden=$('#pads').hidden=!(state==='play'||state==='pause')}
function hud(){$('#yen').textContent=fmt(yen);$('#combo').firstChild.textContent=combo}
function anim(n,s){n.st=s;n.a0=performance.now()/1000;n.p0=n.m.position.clone();n.ry=n.m.rotation.y;if(n.r){S.remove(n.r);n.r=null}}
function miss(n,label){anim(n,2);combo=0;st.miss++;tally[n.sp].m++;pop(label,SP[n.sp].n,'x');sfx('miss');hud()}
function press(b){flash(b);if(state!=='play')return;wake();const s=clock(),n=pickNote(act,b,s,WIN[2]);
  if(!n){sfx('whiff');return}
  if(n.sp==='star'){combo=0;yen+=SP.star.v;st.junk++;anim(n,3);pop(tr('ゴミ!'),fmt(SP.star.v),'x');sfx('junk');hud();return}
  if(n.b!==b){miss(n,tr('外した'));return}
  const e=Math.abs(n.t-s),j=e<=WIN[0]?0:e<=WIN[1]?1:2;combo++;maxC=Math.max(maxC,combo);st.j[j]++;
  const v=Math.round(SP[n.sp].v*JM[j]*(1+Math.min(combo,50)/100)/10)*10;yen+=v;tally[n.sp].c++;tally[n.sp].y+=v;
  anim(n,1);pop(JN[j],SP[n.sp].n+' +'+fmt(v),'j'+j+(n.b==2?' rare':''));burst(BC[n.b]);splash(HIT_X,HIT_Y,0,8,3);hud()}
const pops=$('#pops');
function pop(a,b,c){const d=document.createElement('div');d.className='pop '+c;const x=document.createElement('b');x.textContent=a;d.append(x);if(b){const y=document.createElement('span');y.textContent=b;d.append(y)}
  pops.append(d);d.addEventListener('animationend',()=>d.remove());while(pops.children.length>4)pops.firstChild.remove()}
const padEls=[...document.querySelectorAll('.pad')];
function flash(b){const p=padEls[b];if(!p)return;p.classList.add('on');clearTimeout(p._t);p._t=setTimeout(()=>p.classList.remove('on'),90)}
function pause(){if(state!=='play')return;state='pause';song.pause();AC?.suspend().catch(()=>{});show()}
function resume(){if(state!=='pause')return;wake();song.resume();state='play';show()}
function toTitle(){state='title';clearCatch();wake();renderTitle();show()}
function finish(){state='result';const d=DIFF[diff],r=yen/maxYen,rk=r>=.9?['S',tr('大漁')]:r>=.72?['A',tr('上々')]:r>=.5?['B',tr('まずまず')]:['C',tr('坊主寸前')];
  const nb=yen>(best[d.n]||0);if(nb){best[d.n]=yen;store.set('amiage-best',best)}
  $('#rdiff').textContent=d.n+'　BPM '+d.bpm;$('#rnew').textContent=nb?tr('自己ベスト更新'):tr('自己ベスト ')+fmt(best[d.n]||0);
  $('#stamp b').textContent=rk[0];$('#stamp span').textContent=rk[1];
  const rows=CRUST.map(k=>`<tr><td>${SP[k].n}</td><td>${tally[k].c}</td><td>${tally[k].m}</td><td>${fmt(tally[k].y)}</td></tr>`);
  if(st.junk)rows.push(`<tr><td>${tr('ヒトデ巻き込み')}</td><td>${st.junk}</td><td></td><td>${fmt(st.junk*SP.star.v)}</td></tr>`);
  $('#rbody').innerHTML=rows.join('');$('#rtot').textContent=fmt(yen);
  MG.finish(Math.max(0,yen),{ratio:maxYen?yen/maxYen:0,diff});$('#rstats').innerHTML=`<span>${tr('最大コンボ')} <b>${maxC}</b></span><span>${tr('ピタリ {0}', [st.j[0]])}</span><span>${tr('上手い {0}', [st.j[1]])}</span><span>${tr('ギリ {0}', [st.j[2]])}</span><span>${tr('逃し {0}', [st.miss])}</span>`;
  show()}
function renderTitle(){$('#dif').innerHTML=DIFF.map((d,i)=>`<button data-i="${i}" aria-pressed="${i==diff}">${d.n}<small>BPM ${d.bpm}</small></button>`).join('');
  const b=best[DIFF[diff].n];$('#bestT').textContent=tr('自己ベスト ')+(b!=null?fmt(b):'—');$('#ov').textContent=(offMs>0?'+':'')+offMs+'ms'}
renderTitle();
$('#dif').addEventListener('click',e=>{const b=e.target.closest('button');if(b){diff=+b.dataset.i;renderTitle()}});
$('#om').onclick=()=>{offMs=Math.max(-200,offMs-10);store.set('amiage-off',offMs);renderTitle()};
$('#op').onclick=()=>{offMs=Math.min(200,offMs+10);store.set('amiage-off',offMs);renderTitle()};
$('#start').onclick=start;$('#again').onclick=start;$('#back').onclick=toTitle;$('#pz').onclick=pause;$('#resume').onclick=resume;$('#quit').onclick=()=>{MG.quit();toTitle()};MG.hideWhenHosted('#again,#back');
padEls.forEach(p=>p.addEventListener('pointerdown',e=>{e.preventDefault();press(+p.dataset.b)}));
const KM={KeyF:0,KeyD:0,KeyJ:1,KeyK:1,Space:2};
addEventListener('keydown',e=>{if(e.code in KM&&state==='play'){e.preventDefault();if(!e.repeat)press(KM[e.code]);return}
  if(e.code==='Escape'||e.code==='KeyP'){state==='play'?pause():state==='pause'&&resume()}
  else if(e.code==='Enter'&&(state==='title'||state==='result')&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();start()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
// 端末が描画の場所を取り上げたときは止めて待つ（戻ったら three が作り直し、「再開」で続けられる）
cv.addEventListener('webglcontextlost',pause);

// ---------- frame ----------
const tmp=V(0,0,0),hp=V(0,0,0);let last=performance.now(),wall=0,slowT=0,slowN=0;const lamps=[...document.querySelectorAll('#lamp b')];
// 遊んでいる間の描画が遅い端末（1秒に25コマ未満）では、細かさを下げて追いつかせる
function ease(ms){if(state!=='play'||ms>500){slowT=slowN=0;return}slowT+=ms;if(++slowN<45)return;
  if(slowT/slowN>40&&pr>.75){pr=Math.max(.75,pr-.5);R.setPixelRatio(pr)}slowT=slowN=0}
function path(dx,v,z){if(dx>=RAMP)v.set(HIT_X+dx,NET_Y,z);else if(dx>=0){const k=dx/RAMP;v.set(HIT_X+dx,HIT_Y+(NET_Y-HIT_Y)*k,z*k)}else v.set(HIT_X+dx*.6,HIT_Y+dx*.15,0);return v}
function frame(){requestAnimationFrame(frame);const p=performance.now(),dt=Math.min(.05,(p-last)/1000);ease(p-last);last=p;wall+=dt;const now=p/1000;
  const playing=state==='play'||state==='pause';
  if(state==='play')cur=clock();else if(!playing)idleT+=dt;
  const vT=playing?cur:idleT,vB=playing?bpm:100,spb=60/vB,vU=state==='pause'?0:SPACING/spb;
  dist+=vU*dt;seaU.uT.value=wall;seaU.uOff.value=dist;
  // boat
  const bob=red?0:1;boat.position.y=Math.sin(wall*1.6)*.06*bob;boat.rotation.z=Math.sin(wall*1.3)*.02*bob;boat.rotation.x=Math.sin(wall*1.1)*.015*bob;
  roller.rotation.z-=dt*vU/.2;flag.rotation.y=Math.sin(wall*5)*.25;pile.scale.y=.16+(playing?Math.min(1,Math.max(0,cur/endT)):0)*.18;
  // floats & net
  let i=0;for(let k=Math.ceil(vT/spb);i<FN;k++){const dx=(k*spb-vT)*SPACING/spb;if(dx>VIEW)break;
    path(dx,tmp,0);tmp.z=dx>=RAMP?-1:-.45-.55*(dx/RAMP);if(dx>=RAMP)tmp.y=.08+Math.sin(wall*2+k)*.05;
    D.position.copy(tmp);D.rotation.set(0,0,0);D.scale.setScalar(k%4==0?1.35:1);D.updateMatrix();floats.setMatrixAt(i,D.matrix);floats.setColorAt(i,k%4==0?cWh:cOr);i++}
  floats.count=i;floats.instanceMatrix.needsUpdate=true;if(floats.instanceColor)floats.instanceColor.needsUpdate=true;
  const off=vT*SPACING/spb;ntx.offset.x=off%1;rtx.offset.x=(off*RL/RAMP)%1;
  const fr=((vT/spb)%1+1)%1;target.scale.setScalar(1+.2*Math.pow(1-fr,4));target.material.opacity=.45+.45*Math.pow(1-fr,3);
  const bt=Math.floor(vT/spb);lamps.forEach((b,j)=>b.classList.toggle('on',playing&&((bt%4)+4)%4===j));
  // notes
  if(playing){const Up=SPACING*bpm/60;
    while(ni<notes.length&&(notes[ni].t-cur)*Up<VIEW){const n=notes[ni++],g=TPL[n.sp].clone();g.scale.setScalar(SP[n.sp].sc);
      g.rotation.y=(n.sp==='ise'||n.sp==='uchiwa'||n.sp==='semi'?(Math.random()<.5?0:Math.PI):Math.random()*6)+(Math.random()-.5)*.6;S.add(g);n.m=g;n.r=new T.Mesh(RG,RM[n.b<0?3:n.b]);S.add(n.r);act.push(n)}
    for(const n of act){
      if(n.st===0&&state==='play'&&location.hash==='#demo'&&n.b>=0&&cur>=n.t)press(n.b);
      if(n.st===0){const late=cur-n.t;
        if(late>WIN[2]){if(n.b<0)anim(n,3);else miss(n,tr('逃げた'))}
        else{path((n.t-cur)*Up,tmp,n.z);const inW=(n.t-cur)*Up>=RAMP;if(inW)tmp.y+=Math.sin(wall*2+n.t)*.04;n.m.position.copy(tmp);n.r.position.set(tmp.x,tmp.y+.01,tmp.z);continue}}
      const k=(now-n.a0)/(n.st===1?.42:n.st===2?.8:.9),m=n.m;
      if(n.st===1){const tw=boat.localToWorld(hp.copy(TUB[n.b]));const kk=Math.min(1,k);m.position.lerpVectors(n.p0,tw,kk);m.position.y+=1.6*Math.sin(Math.PI*kk);m.rotation.y=n.ry+kk*4;
        if(k>=1){S.remove(m);const t=tubs[n.b];m.scale.setScalar(SP[n.sp].ts);m.position.set(TUB[n.b].x+(Math.random()-.5)*.5,TUB[n.b].y+.2+Math.min(3,Math.floor(t.length/4))*.06,TUB[n.b].z+(Math.random()-.5)*.4);m.rotation.set(0,Math.random()*6,0);boat.add(m);t.push(m);if(t.length>12)boat.remove(t.shift());n.st=4}}
      else{const side=n.st===2?1:-1,kk=Math.min(1,k);m.position.set(n.p0.x-kk*(n.st===2?1.2:2),n.p0.y+kk*(n.st===2?1:3.5)-kk*kk*(n.p0.y+(n.st===2?2.4:5)),n.p0.z+side*kk*(n.st===2?2.4:5.5));m.rotation.x+=dt*6*side;
        if(m.position.y<0&&!n.sp_){n.sp_=1;splash(m.position.x,0,m.position.z,10);sfx('splash')}
        if(k>=1){S.remove(m);n.st=4}}}
    act=act.filter(n=>n.st!==4);
    if(state==='play'&&cur>endT){if(!endAt)endAt=now;else if(now-endAt>1.4)finish()}
    $('#prog').style.width=Math.min(100,Math.max(0,100-cur/endT*100))+'%';}
  // wake
  wAcc+=dt;while(wAcc>.045){wAcc-=.045;if(vU>0){addWake(-3.9,(Math.random()-.5)*1.6,(Math.random()-.5)*.8,2.6);addWake(4.3,.5,1.1,1.4);addWake(4.3,-.5,-1.1,1.4)}}
  for(let j=0;j<WN;j++){const w=W[j];if(w.l<w.m){w.l+=dt;w.x-=vU*.95*dt;w.z+=w.v*dt;const k=w.l/w.m;D.position.set(w.x,.03,w.z);D.scale.setScalar((.4+k*1.8)*(k>.75?(1-k)/.25:1))}else D.scale.setScalar(0);D.rotation.set(0,0,0);D.updateMatrix();wk.setMatrixAt(j,D.matrix)}
  wk.instanceMatrix.needsUpdate=true;
  for(let j=0;j<DN;j++){const d=DR[j];if(d.on){d.v.y-=12*dt;d.p.addScaledVector(d.v,dt);d.p.x-=vU*dt*.5;if(d.p.y<0)d.on=0;D.position.copy(d.p);D.scale.setScalar(1)}else D.scale.setScalar(0);D.updateMatrix();dr.setMatrixAt(j,D.matrix)}
  dr.instanceMatrix.needsUpdate=true;
  for(const b of BR)if(b.m.visible){b.t+=dt;const k=b.t/.45;if(k<1){b.m.scale.setScalar(1+k*1.6);b.m.material.opacity=1-k}else b.m.visible=false}
  hp.set(HIT_X,HIT_Y+.9,0);boat.updateMatrixWorld();hp.project(cam);pops.style.transform=`translate(${(hp.x*.5+.5)*cv.clientWidth}px,${(-hp.y*.5+.5)*cv.clientHeight}px)`;
  R.render(S,cam)}
show();frame();
}
}
