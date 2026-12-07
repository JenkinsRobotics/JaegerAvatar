// Compile the pack's authored math into portable vector drawing data, never pixels.
// Only this build imports authored code. Consumers interpret a fixed drawing vocabulary.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const avatar = process.argv.includes('--jaeger') ? 'jaeger' : 'mochi';
const {CLIPS, DURATION} = await import(`../avatars/${avatar}/assets/vector/source/mochi-scenes.js`);
const {W,H} = await import(`../avatars/${avatar}/assets/vector/source/mochi-face.js`);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pack = path.join(root, `avatars/${avatar}/assets/vector`);
const names = ['squint_wink','pong','sleep_bubble','tongue','anger','speedometer','scare','tired','hearts_kiss','yawn'];
const methods = new Set('arc beginPath bezierCurveTo clip closePath ellipse fill fillRect fillText lineTo moveTo quadraticCurveTo rect restore rotate roundRect save scale setTransform stroke translate'.split(' '));
const props = new Set('fillStyle font globalAlpha globalCompositeOperation lineCap lineJoin lineWidth shadowBlur shadowColor strokeStyle textAlign textBaseline'.split(' '));
const round = v => typeof v === 'number' ? Math.round(v * 1e5) / 1e5 : Array.isArray(v) ? v.map(round) : v;
function recorder() {
  const commands = [], stack = []; let m = [1,0,0,1,0,0];
  const mul = n => {const [a,b,c,d,e,f]=m,[A,B,C,D,E,F]=n;m=[a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f];};
  const target = {canvas:{width:W,height:H},getTransform:()=>({a:m[0],b:m[1],c:m[2],d:m[3],e:m[4],f:m[5]})};
  const ctx = new Proxy(target, {
    get(o,k) {
      if(k in o)return o[k];
      if(['createConicGradient','createRadialGradient'].includes(k))return (...args)=>{
        const gradient={gradient:k,args:args.map(round),stops:[]};
        Object.defineProperty(gradient,'addColorStop',{value:(at,color)=>gradient.stops.push([round(at),color])});return gradient;
      };
      if(!methods.has(k))throw Error('Unsupported drawing operation '+String(k));
      return (...args)=>{
        if(k==='save')stack.push([...m]); if(k==='restore')m=stack.pop();
        if(k==='setTransform')m=[...args];
        if(k==='translate')mul([1,0,0,1,...args]);
        if(k==='scale')mul([args[0],0,0,args[1],0,0]);
        if(k==='rotate'){const c=Math.cos(args[0]),s=Math.sin(args[0]);mul([c,s,-s,c,0,0]);}
        commands.push([k,...args.map(round)]);
      };
    },
    set(o,k,v){if(!props.has(k))throw Error('Unsupported drawing property '+String(k));commands.push(['set',k,round(v)]);o[k]=v;return true;}
  });
  return {ctx,commands};
}

const data={schema:'vector-clip/v1',viewbox:[W,H],default_clip:'squint_wink',commands:[],drawings:[],clips:{}};
if(avatar==='jaeger')data.ink_colors=['#fbfefb','#fff','#ffffff'];
const commandIndex=new Map(), drawingIndex=new Map();
function intern(value, list, lookup){const key=JSON.stringify(value);if(!lookup.has(key)){lookup.set(key,list.length);list.push(value);}return lookup.get(key);}
for(const [i,[id,clip]] of Object.entries(CLIPS).entries()){
  const frames=[];
  for(let f=0;f<Math.ceil(DURATION*24);f++){
    const {ctx,commands}=recorder();clip.draw(ctx,f/24,{});
    frames.push(intern(commands.map(c=>intern(c,data.commands,commandIndex)),data.drawings,drawingIndex));
  }
  data.clips[names[i]]={title:clip.title,source:id,duration_s:DURATION,fps:24,frames};
}
const output=JSON.stringify(data)+'\n';
if(process.argv.includes('--check')){
  if(fs.readFileSync(path.join(pack,'classic.json'),'utf8')!==output)throw Error(avatar+' vector asset needs rebuilding');
}else fs.writeFileSync(path.join(pack,'classic.json'),output);
if(avatar==='mochi'){
  const pairs={schema:'vector-video-pairs/v1',avatar:'mochi',vector_asset:'assets/vector/classic.json',vector_sha256:createHash('sha256').update(output).digest('hex'),pairs:Object.entries(data.clips).map(([name,c])=>({name:c.title,source_clip:c.source,vector_clip:name,video:`assets/classic/${c.source}.mp4`,video_sha256:createHash('sha256').update(fs.readFileSync(path.join(pack,'..','classic',c.source+'.mp4'))).digest('hex')}))};
  const text=JSON.stringify(pairs,null,2)+'\n',file=path.join(pack,'pairs.json');
  if(process.argv.includes('--check')){if(fs.readFileSync(file,'utf8')!==text)throw Error('Stale video/vector pairing manifest');}else fs.writeFileSync(file,text);
}
// Studio and the existing portable consumer still use statically imported math.
// Keep their generated copies byte-identical; there is only one authoring source.
if(avatar==='mochi') for(const rel of ['mochi-face.js','mochi-scenes.js',...Object.keys(CLIPS).map(id=>'mochi/'+id+'.js')]){
  const authored=fs.readFileSync(path.join(pack,'source',rel));
  const target=path.join(root,'ui/studio/performances',rel);
  if(process.argv.includes('--check')){if(!authored.equals(fs.readFileSync(target)))throw Error('Stale Studio copy: '+rel);}
  else fs.writeFileSync(target,authored);
}
console.log(JSON.stringify({bytes:Buffer.byteLength(output),clips:Object.keys(data.clips).length,drawings:data.drawings.length,commands:data.commands.length,sha256:createHash('sha256').update(output).digest('hex')}));
