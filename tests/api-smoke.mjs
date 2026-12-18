// Run ONLY against a local preview. The identity headers emulate Sites dispatch.
import assert from 'node:assert/strict';
import {emptyData} from '../lib/model.mjs';
const origin='http://localhost';
import {Miniflare} from 'miniflare';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
const bundled=await build({stdin:{contents:`import * as state from './app/api/state/route.ts';import * as upload from './app/api/media/route.ts';import * as media from './app/api/media/[id]/route.ts';export default {fetch(req){const p=new URL(req.url).pathname;if(p==='/api/state')return state[req.method](req);if(p==='/api/media')return upload.POST(req);return media.GET(req,{params:Promise.resolve({id:p.split('/').pop()})})}}`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false,platform:'neutral',external:['cloudflare:workers']});
const mf=new Miniflare({modules:true,script:bundled.outputFiles[0].text,compatibilityDate:'2026-05-15',d1Databases:['DB'],r2Buckets:['BUCKET']});
const db=await mf.getD1Database('DB');
const schema=await readFile('drizzle/0000_violet_toxin.sql','utf8');
for(const sql of schema.split('--> statement-breakpoint'))await db.prepare(sql.trim()).run();
const dispatch=(url,options)=>mf.dispatchFetch(url,options);
if(!['127.0.0.1','localhost'].includes(new URL(origin).hostname))throw Error('Local test only');
const owner='test-'+crypto.randomUUID(),other='test-'+crypto.randomUUID();
const request=(path,options={},user=owner)=>dispatch(origin+path,{...options,headers:{...(user?{'oai-authenticated-user-id':user}:{}),...(options.method&&options.method!=='GET'?{Origin:origin}:{}),...options.headers}});
assert.equal((await request('/api/state',{},'')).status,401);
// Existing production-shaped records are upgraded on read without rewriting the row.
const legacyOwner='legacy-'+crypto.randomUUID(),legacy=emptyData();
legacy.persons=[{id:'living',fullName:'Synthetic Living Person',birthDate:'',deathDate:' Elossa '},{id:'dead',fullName:'Synthetic Deceased Person',birthDate:'',deathDate:'Noin 1956'},{id:'unknown',fullName:'Synthetic Unknown Person',birthDate:'',deathDate:''}];
await db.prepare('INSERT INTO workspaces(owner_id,revision,data,updated_at) VALUES(?,7,?,?)').bind(legacyOwner,JSON.stringify(legacy),'2026-01-01').run();
const upgraded=await (await request('/api/state',{},legacyOwner)).json();
assert.equal(upgraded.revision,7);assert.equal(upgraded.data.persons[0].lifeStatus,'alive');assert.equal(upgraded.data.persons[0].deathDate,'');assert.equal(upgraded.data.persons[1].lifeStatus,'deceased');assert.equal(upgraded.data.persons[1].deathDate,'Noin 1956');assert.equal(upgraded.data.persons[2].lifeStatus,'unknown');
const unchanged=await db.prepare('SELECT data FROM workspaces WHERE owner_id=?').bind(legacyOwner).first();assert.equal(JSON.parse(unchanged.data).persons[0].deathDate,' Elossa ');

let r=await request('/api/state');assert.equal(r.status,200);let initial=await r.json();assert.equal(initial.revision,0);
const d=emptyData();d.persons=[{id:'parent',fullName:'Synthetic Test Parent',birthDate:'1880',deathDate:'Kuollut'},...Array.from({length:14},(_,i)=>({id:'child'+i,fullName:'Synthetic Test Child '+i,birthDate:'',deathDate:''}))];d.relationships=d.persons.slice(1).map(p=>({from:p.id,to:'parent',type:'parent'}));
const put=(data,revision=0,user=owner)=>request('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,data})},user);
assert.equal((await put(upgraded.data,7,legacyOwner)).status,200);
assert.equal((await (await request('/api/state',{},legacyOwner)).json()).data.persons[0].lifeStatus,'alive');
const invalid=structuredClone(upgraded.data);invalid.persons[0].deathDate='1956';assert.equal((await put(invalid,8,legacyOwner)).status,400);
const confirmedDead=structuredClone(upgraded.data);confirmedDead.persons[0]={...confirmedDead.persons[0],lifeStatus:'deceased',deathDate:''};assert.equal((await put(confirmedDead,8,legacyOwner)).status,200);assert.equal((await (await request('/api/state',{},legacyOwner)).json()).data.persons[0].lifeStatus,'deceased');

r=await put(d);assert.equal(r.status,200);assert.equal((await r.json()).revision,1);
assert.equal((await put(d)).status,409,'stale updates must not overwrite data');
assert.equal((await (await request('/api/state',{},other)).json()).data.persons.length,0,'other account cannot read records');
assert.equal((await request('/api/state',{method:'PUT',headers:{Origin:'https://example.invalid','Content-Type':'application/json'},body:JSON.stringify({revision:1,data:d})})).status,403);
const image=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6zjQAAAAASUVORK5CYII=','base64'));
r=await request('/api/media',{method:'POST',headers:{'Content-Type':'image/png','Content-Length':String(image.byteLength)},body:image});assert.equal(r.status,201,await r.clone().text());const uploaded=await r.json();
assert.equal((await request('/api/media/'+uploaded.id,{},other)).status,404,'media ownership enforced');
r=await request('/api/media/'+uploaded.id);assert.equal(r.status,200);assert.equal((await r.arrayBuffer()).byteLength,image.byteLength);
r=await request('/api/media/'+uploaded.id,{headers:{Range:'bytes=0-9'}});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,10);
d.posts=[{id:'post',caption:'Synthetic upload test',tags:'#test',createdAt:new Date().toISOString(),media:[uploaded.id]}];assert.equal((await put(d,1)).status,200);
const foreign=emptyData();foreign.posts=d.posts;assert.equal((await put(foreign,0,other)).status,400,'cannot reference another account media');
const restored=await (await request('/api/state')).json();assert.equal(restored.data.persons.length,15);assert.equal(restored.data.posts[0].media[0],uploaded.id);assert.equal(restored.media.length,1);
console.log('PASS: legacy/explicit life status, death date preservation, authentication, ownership, 14 children, optimistic concurrency, CSRF, streamed upload, media range and reload.');

await mf.dispose();
