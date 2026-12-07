import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,markLips,sampleTrack} from '../ui/studio/voice.js';
import {Rig} from '../ui/studio/rig.js';

test('Kokoro vowel marks shape the mouth and are never mistaken for lip tucks',()=>{
 const audio=Float32Array.from({length:24000},(_,i)=>.3*Math.sin(2*Math.PI*500*i/24000));
 const tr=markLips(analyze(audio,24000),[[.1,.3,'ee'],[.4,.6,'ou'],[.7,.8,'p'],[.85,.95,'f']]);
 const ee=sampleTrack(tr,.2),ou=sampleTrack(tr,.5);
 assert.ok(ee.wide>.8 && ee.round===0 && ee.tuck===0);
 assert.ok(ou.round>.9 && ou.wide===0 && ou.tuck===0);
 assert.ok(sampleTrack(tr,.75).shut>.9 && sampleTrack(tr,.9).tuck>.9);
});
test('speech follows short vowels quickly and closures survive the smoothing',()=>{
 const rig=new Rig();
 rig.voice={open:.6,wide:0,round:1,teeth:0,energy:.6,pitch:0,vowels:{ou:1}};
 for(let i=0;i<3;i++)rig.tick(1/60);
 assert.ok(rig.out.round>.8 && rig.out.lipOU>.8);
 rig.voice={...rig.voice,shut:1};rig.tick(1/60);
 assert.equal(rig.out.jaw,0);assert.equal(rig.out.lipOU,0);
 rig.voice=null;for(let i=0;i<60;i++)rig.tick(1/60);
 assert.ok(rig.out.speech<.001 && Object.values(rig.out).every(Number.isFinite));
});
