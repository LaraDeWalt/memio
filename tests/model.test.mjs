import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyData,validateData,normalizePerson,lifeStatusLabel} from '../lib/model.mjs';
const p=(id)=>({id,fullName:'Example '+id,birthDate:'',deathDate:''});
test('only the agreed genealogy fields survive validation',()=>{const d=emptyData();d.persons=[{...p('one'),location:'not stored',gender:'not stored'}];assert.deepEqual(validateData(d).persons,[{...p('one'),lifeStatus:'unknown'}]);});
test('accepts 14 children without truncating family relationships',()=>{const d=emptyData();d.persons=[p('parent'),...Array.from({length:14},(_,i)=>p('child'+i))];d.relationships=d.persons.slice(1).map(p=>({from:p.id,to:'parent',type:'parent'}));assert.equal(validateData(d).relationships.length,14);});
test('rejects indirect ancestor loops',()=>{const d=emptyData();d.persons=['a','b','c'].map(p);d.relationships=[{from:'a',to:'b',type:'parent'},{from:'b',to:'c',type:'parent'},{from:'c',to:'a',type:'parent'}];assert.throws(()=>validateData(d),/kehä/);});
test('rejects links to missing people and duplicate spouse edges',()=>{const d=emptyData();d.persons=[p('a'),p('b')];d.relationships=[{from:'a',to:'missing',type:'parent'}];assert.throws(()=>validateData(d));d.relationships=[{from:'a',to:'b',type:'spouse'},{from:'b',to:'a',type:'spouse'}];assert.throws(()=>validateData(d));});
test('death is free text and unknown is preserved as unknown',()=>{const d=emptyData();d.persons=[{...p('a'),deathDate:'Kuollut'},{...p('b'),deathDate:'Noin 1956'},p('c')];assert.equal(validateData(d).persons[2].deathDate,'');});
test('a vote cannot refer to a missing suggestion',()=>{const d=emptyData();d.votes=[{suggestionId:'missing',value:'sure'}];assert.throws(()=>validateData(d));});
test('refuses oversized text and unexpected media identifiers',()=>{const d=emptyData();d.profile.bio='x'.repeat(601);assert.throws(()=>validateData(d));d.profile.bio='';d.posts=[{id:'p',caption:'',tags:'',createdAt:'',media:['../../other']}];assert.throws(()=>validateData(d));});

test('legacy Elossa is alive regardless of case/whitespace and has no death marker',()=>{
 for(const value of ['Elossa',' ELOSSA ','elossa']){
  const old={...p('a'),deathDate:value};const next=normalizePerson(old);
  assert.equal(next.lifeStatus,'alive');assert.equal(next.deathDate,'');assert.equal(lifeStatusLabel(old),'Elossa');
 }
});
test('explicit status distinguishes death with unknown date from unknown life status',()=>{
 const dead={...p('a'),lifeStatus:'deceased'},alive={...p('b'),lifeStatus:'alive'};
 assert.equal(lifeStatusLabel(dead),'† Kuollut');assert.equal(lifeStatusLabel(alive),'Elossa');
 assert.equal(normalizePerson(p('c')).lifeStatus,'unknown');assert.equal(lifeStatusLabel(p('c')),'Elossaolotieto ei tiedossa');
});
test('old death dates and free texts are preserved as deceased',()=>{
 for(const value of ['Kuollut','22.6.1956','Noin 1956']){const next=normalizePerson({...p('a'),deathDate:value});assert.equal(next.lifeStatus,'deceased');assert.equal(next.deathDate,value)}
});
test('rejects invalid status and conflicting living/death facts',()=>{
 assert.throws(()=>normalizePerson({...p('a'),lifeStatus:'other'}));
 assert.throws(()=>normalizePerson({...p('a'),lifeStatus:'alive',deathDate:'1956'}));
 assert.throws(()=>normalizePerson({...p('a'),lifeStatus:'unknown',deathDate:'1956'}));
 assert.throws(()=>normalizePerson({...p('a'),lifeStatus:'deceased',deathDate:'Elossa'}));
});
test('status normalization is idempotent and survives backup validation',()=>{
 const d=emptyData();d.persons=[{...p('a'),deathDate:'Elossa'},{...p('b'),deathDate:'Noin 1956'},p('c'),{...p('d'),lifeStatus:'deceased'}];
 const upgraded=validateData(d);assert.deepEqual(validateData(JSON.parse(JSON.stringify(upgraded))),upgraded);
});
