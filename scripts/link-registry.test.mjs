import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
function fixture(callback) {
  const dir=mkdtempSync(path.join(tmpdir(),'link-registry-'));
  try {
    mkdirSync(path.join(dir,'scripts'));
    for(const file of ['guide-content.json','video-content.json','link-registry.json','scripts/build-link-registry.mjs']) copyFileSync(path.join(root,file),path.join(dir,file));
    const read=name=>JSON.parse(readFileSync(path.join(dir,name),'utf8'));
    const write=(name,value)=>writeFileSync(path.join(dir,name),JSON.stringify(value));
    const run=()=>spawnSync(process.execPath,[path.join(dir,'scripts/build-link-registry.mjs')],{encoding:'utf8'});
    callback({read,write,run});
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
test('existing printed URLs remain stable when a title changes',()=>fixture(({read,write,run})=>{
  const videos=read('video-content.json'); videos.videos[0].title='更新后的视频标题'; write('video-content.json',videos);
  assert.equal(run().status,0);
  const entry=read('link-registry.json').entries.find(e=>e.code==='V001');
  assert.equal(entry.url,'https://dongshenzhou.com/v/001/'); assert.equal(entry.title,'更新后的视频标题');
}));
test('duplicate IDs fail without replacing the published registry',()=>fixture(({read,write,run})=>{
  const original=read('link-registry.json'); const videos=read('video-content.json'); videos.videos.push({...videos.videos[0]}); write('video-content.json',videos);
  assert.notEqual(run().status,0); assert.deepEqual(read('link-registry.json'),original);
}));
test('removing an allocated video is rejected',()=>fixture(({write,run})=>{
  write('video-content.json',{videos:[]}); const result=run();
  assert.notEqual(result.status,0); assert.match(result.stderr,/Keep allocated ID/);
}));
test('a previously allocated path cannot be silently rewritten',()=>fixture(({read,write,run})=>{
  const registry=read('link-registry.json'); registry.entries.find(e=>e.code==='V001').path='/previously-printed/'; write('link-registry.json',registry);
  const result=run(); assert.notEqual(result.status,0); assert.match(result.stderr,/Printed URL cannot change/);
}));
