/* Fælles motor til Klaverregnbuen (børn) og Nordlysklaveret (voksne): toner, lyd, MIDI og tangenter */
const $=i=>document.getElementById(i),TAU=Math.PI*2,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- Toner. C4 = c' = MIDI 60 ---------- */
const LET={C:0,D:2,E:4,F:5,G:7,A:9,B:11},WI=[0,0,1,1,2,3,3,4,4,5,5,6],isB=m=>[1,3,6,8,10].includes(m%12);
const n2m=s=>{const m=/^([A-G])(##|#|bb|b)?(-?\d)$/.exec(s);if(!m)throw Error('Ukendt tone: '+s);return LET[m[1]]+({'#':1,'##':2,b:-1,bb:-2}[m[2]]||0)+12*(+m[3]+1)};
const hz=m=>440*2**((m-69)/12),wi=m=>Math.floor(m/12)*7+WI[m%12];
const whiteDown=m=>isB(m)?m-1:m,whiteUp=m=>isB(m)?m+1:m;
/* 'C5/1 D5+F5/2 -/1' -> [{b,d,m:[..],s:[navne]}]. u = taktslag pr. enhed */
function trk(str,u=1){let b=0;const o=[];for(const t of str.trim().split(/[\s|]+/)){if(!t)continue;const[a,d]=t.split('/'),L=(d===undefined?1:+d)*u;if(a!=='-'){const s=a.split('+');o.push({b,d:L,m:s.map(n2m),s})}b+=L}o.len=b;return o}
/* ---------- Akkorder ---------- */
const TYP={'':[0,4,7],m:[0,3,7],7:[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],sus4:[0,5,7],sus2:[0,2,7],add9:[0,4,7,2],dim:[0,3,6],m7b5:[0,3,6,10],6:[0,4,7,9]};
const PCN={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11,Cb:11};
function chord(n){const m=/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(n);if(!m||!TYP[m[2]])throw Error('Ukendt akkord: '+n);const r=PCN[m[1]],pcs=TYP[m[2]].map(i=>(r+i)%12);return{n,r,q:m[2],pcs,bass:m[3]!==undefined?PCN[m[3]]:r}}
/* ---------- Lyd ---------- */
let ctx,mus,pia,nz,pw;
function audio(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});const c=ctx.createDynamicsCompressor();c.threshold.value=-16;c.connect(ctx.destination);mus=ctx.createGain();mus.gain.value=.5;mus.connect(c);pia=ctx.createGain();pia.gain.value=.75;pia.connect(c);
 nz=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const h=new Float32Array([0,1,.46,.3,.17,.11,.08,.05,.035,.025,.015]);pw=ctx.createPeriodicWave(new Float32Array(h.length),h)}if(ctx.state!=='running')ctx.resume();return ctx}
function env(t,v,a,d,out){const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(out);return g}
function osc(t,f,d,type,v,a,out,f2){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+Math.min(d,.14));o.connect(env(t,v,a,d,out));o.start(t);o.stop(t+a+d+.05)}
function saw(t,f,d,v,cut,out){const o=ctx.createOscillator(),q=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;q.type='lowpass';q.frequency.setValueAtTime(cut,t);q.frequency.exponentialRampToValueAtTime(Math.max(120,cut*.3),t+d);o.connect(q);q.connect(env(t,v,.006,d,out));o.start(t);o.stop(t+d+.08)}
function hiss(t,d,v,type,f,out){const s=ctx.createBufferSource(),q=ctx.createBiquadFilter();s.buffer=nz;q.type=type;q.frequency.value=f;s.connect(q);q.connect(env(t,v,.001,d,out));s.start(t,Math.random()*.4);s.stop(t+d+.1)}
/* Klavertone: to let forstemte bølger gennem et filter. d udeladt = holdes, til off() kaldes */
function piano(t,m,d,v=.7){t=Math.max(t,ctx.currentTime);const f=hz(m),g=ctx.createGain(),q=ctx.createBiquadFilter(),L=Math.max(.5,3.4-(m-36)*.045),V=.34*v*(m<48?1.15:1);q.type='lowpass';q.frequency.setValueAtTime(Math.min(9000,f*3+700+v*4200),t);q.frequency.exponentialRampToValueAtTime(Math.min(4000,f*2+400),t+L);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(V,t+.004);g.gain.exponentialRampToValueAtTime(V*.5,t+.16);g.gain.exponentialRampToValueAtTime(.0004,t+L+.3);q.connect(g);g.connect(pia);
 const os=[-2.5,2.5].map(c=>{const o=ctx.createOscillator();o.setPeriodicWave(pw);o.frequency.value=f;o.detune.value=c;o.connect(q);o.start(t);o.stop(t+L+.35);return o});hiss(t,.018,.05*v,'bandpass',Math.min(6000,f*5),pia);
 const off=x=>{x=Math.max(x??ctx.currentTime,ctx.currentTime);try{g.gain.cancelAndHoldAtTime?g.gain.cancelAndHoldAtTime(x):g.gain.cancelScheduledValues(x);g.gain.setTargetAtTime(.0001,x,.05);os.forEach(o=>o.stop(x+.4))}catch(e){}};if(d)off(t+d);return{off}}
const click=(t,hi)=>osc(t,hi?1900:1300,.045,'square',hi?.18:.11,.001,mus);
const trom={k:(t,v=1)=>osc(t,130,.26,'sine',.8*v,.002,mus,45),s:(t,v=1)=>{hiss(t,.14,.36*v,'highpass',1600,mus);osc(t,210,.09,'triangle',.25*v,.001,mus,150)},h:(t,v=1)=>hiss(t,.04,.18*v,'highpass',8000,mus)};
/* ---------- Skærm ---------- */
const star=on=>`<svg viewBox="0 0 24 24" class="${on?'on':''}"><path d="M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7l-6.4 3.5L7 14.1l-5.3-5 7.2-.9z"/></svg>`,starsOf=(n,k)=>Array.from({length:k},(_,i)=>star(i<n)).join('');
const load=(k,d)=>{try{return Object.assign(d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(e){return d}},store=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const avg=a=>a.reduce((x,y)=>x+y,0)/(a.length||1),sd=a=>{const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)))},pick=a=>a[Math.random()*a.length|0],cap=(x,a,b)=>Math.max(a,Math.min(b,x));
const Wake={l:null,on(){try{navigator.wakeLock.request('screen').then(l=>Wake.l=l,()=>{})}catch(e){}},off(){try{Wake.l&&Wake.l.release()}catch(e){}Wake.l=null}};
const fuld=fail=>(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()??Promise.reject()).catch(fail);
/* ---------- MIDI ---------- */
const pol=document.permissionsPolicy||document.featurePolicy,cable=!!navigator.requestMIDIAccess&&(!pol?.allowsFeature||pol.allowsFeature('midi'));
const Midi={n:0,acc:null,on(){},off(){},async start(){if(!navigator.requestMIDIAccess)return'Denne browser kan ikke tale med klaveret. Brug Chrome på Android eller computer.';try{Midi.acc=await navigator.requestMIDIAccess()}catch(e){return'Browseren fik ikke lov til at bruge kablet. Sig ja, når den spørger.'}
 const bind=()=>{Midi.n=0;for(const i of Midi.acc.inputs.values()){Midi.n++;i.onmidimessage=ev=>{const[s,n,v]=ev.data,k=s&240;if(k===144&&v>0)Midi.on(n,v);else if(k===128||k===144)Midi.off(n)}}};Midi.acc.onstatechange=bind;bind();return Midi.n?'':'Jeg kan ikke finde klaveret. Tjek kablet, og at klaveret er tændt.'}};
/* Computerens tastatur som klaver fra c' */
const TAST=Object.fromEntries([...'awsedftgyhujkolp'].map((k,i)=>[k,60+i]));
/* ---------- Tangenter på skærmen: hvide er lige brede, sorte sidder på kanten ---------- */
class Tangenter{constructor(lo,hi){this.lo=whiteDown(lo);this.hi=whiteUp(hi);this.n=wi(this.hi)-wi(this.lo)+1}
 place(x,y,w,h){Object.assign(this,{x,y,w,h,kw:w/this.n})}
 cx(m){return this.x+(wi(m)-wi(this.lo)+(isB(m)?1:.5))*this.kw}
 has(m){return m>=this.lo&&m<=this.hi}
 at(px,py){if(py<this.y||py>this.y+this.h||px<this.x||px>this.x+this.w)return null;if(py<this.y+this.h*.6)for(let m=this.lo;m<=this.hi;m++)if(isB(m)&&Math.abs(px-this.cx(m))<this.kw*.31)return m;const k=Math.floor((px-this.x)/this.kw)+wi(this.lo);for(let m=this.lo;m<=this.hi;m++)if(!isB(m)&&wi(m)===k)return m;return null}
 whites(){const a=[];for(let m=this.lo;m<=this.hi;m++)if(!isB(m))a.push(m);return a}
 blacks(){const a=[];for(let m=this.lo;m<=this.hi;m++)if(isB(m))a.push(m);return a}}
/* Fingre på skærmens tangenter: flere ad gangen, og man kan glide */
function touchKeys(el,find,down,up){const f=new Map(),rel=e=>{const m=f.get(e.pointerId);if(m!=null){f.delete(e.pointerId);up(m)}};
 el.addEventListener('pointerdown',e=>{const m=find(e.clientX,e.clientY);if(m!=null){f.set(e.pointerId,m);try{el.setPointerCapture(e.pointerId)}catch(x){}down(m)}});
 el.addEventListener('pointermove',e=>{if(!f.has(e.pointerId))return;const m=find(e.clientX,e.clientY),o=f.get(e.pointerId);if(m!=null&&m!==o){f.set(e.pointerId,m);up(o);down(m)}});el.addEventListener('pointerup',rel);el.addEventListener('pointercancel',rel)}
