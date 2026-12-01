import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateVectorClip, drawVectorClip, VectorClip} from '../app/web/render-vector-clip.js';
const data=JSON.parse(fs.readFileSync(new URL('../avatars/mochi/assets/vector/classic.json',import.meta.url)));

test('all compiled poses replay finite vector operations with balanced state',()=>{
  validateVectorClip(data);
  for(const name of Object.keys(data.clips)){
    for(let f=0;f<data.clips[name].frames.length;f++){
      let depth=0;
      const ctx=new Proxy({canvas:{width:1440,height:936}},{get(o,k){
        if(k in o)return o[k];
        if(['drawImage','putImageData','createPattern'].includes(k))throw Error('Raster input');
        return (...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v));if(k==='save')depth++;if(k==='restore')assert.ok(--depth>=0);return {addColorStop(){}};};
      },set(o,k,v){o[k]=v;return true;}});
      drawVectorClip(ctx,data,name,f/data.clips[name].fps);
      assert.equal(depth,0);
    }
  }
});

test('vector performances restart, replace, stop and end at rest',async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>({ok:true,json:async()=>data});
  try{
    const ctx=new Proxy({},{get:()=>()=>({addColorStop(){}})});
    const face=new VectorClip({getContext:()=>ctx},{asset:'local.json'});await face.loaded;
    face.pose('pong');face.draw({},360,234,4);assert.equal(face.time_s,4);
    face.pose('pong');assert.equal(face.time_s,0);
    face.pose('yawn');assert.equal(face.active,'yawn');
    face.stop();assert.equal(face.active,null);
    face.pose('hearts_kiss');face.draw({},360,234,17);assert.equal(face.active,null);
  }finally{globalThis.fetch=original;}
});

test('vector assets cannot name executable drawing operations',()=>{
  const bad=structuredClone(data);bad.commands.push(['eval','alert(1)']);
  assert.throws(()=>validateVectorClip(bad),/Unsupported/);
});
