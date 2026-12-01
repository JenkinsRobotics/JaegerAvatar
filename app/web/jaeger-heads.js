import { JaegerHead } from './render-jaeger-head.js';
import { Rig } from './rig.js';
const $=id=>document.getElementById(id),rig=new Rig();rig.setEmotion('joy');
const faces=[['flat','2d'],['solid','3d'],['led','led']].map(([id,preset])=>new JaegerHead($(id),{preset,defaults:{accent:'#5b8fff'}}));
const recolor=()=>{faces.forEach(face=>face.setAccent($('accent').value));localStorage.setItem('jaeger-mascot-accent',$('accent').value);};
$('accent').value=localStorage.getItem('jaeger-mascot-accent')||'#5b8fff';recolor();
$('accent').oninput=recolor;
for(const [id,color] of [['blue','#5b8fff'],['pink','#ff589c']])$(id).onclick=()=>{$('accent').value=color;recolor();};
$('emotion').onchange=()=>rig.setEmotion($('emotion').value);
$('blink').onclick=()=>rig.blink();
$('stop').onclick=()=>{$('talk').checked=false;rig.voice=null;rig.stopMove();rig.look(0,0);rig.setEmotion('neutral');$('emotion').value='neutral';};
document.querySelectorAll('.stage').forEach(stage=>{stage.onpointermove=e=>{const r=stage.getBoundingClientRect();rig.look((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);};stage.onpointerleave=()=>rig.look(0,0);});
let last=performance.now();function tick(now){const dt=Math.min(.05,(now-last)/1000);last=now;
rig.voice=$('talk').checked?{open:.15+.65*Math.abs(Math.sin(now/115))*Math.abs(Math.sin(now/430)),wide:.2,round:0,teeth:0,energy:.4,pitch:0,shut:0,tuck:0}:null;rig.tick(dt);
for(const face of faces){const size=face.mode==='led'?Number($('resolution').value):512;if(!face.gl&&face.c.width!==size)face.c.width=face.c.height=size;face.draw(rig,size,size,dt);}requestAnimationFrame(tick);}
requestAnimationFrame(tick);
addEventListener('pagehide',()=>faces.forEach(face=>face.dispose()),{once:true});
