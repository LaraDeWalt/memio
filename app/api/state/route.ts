import {context,json,failure} from '../../../lib/api';
import {emptyData,validateData,ValidationError,upgradeLifeStatuses} from '../../../lib/model.mjs';
export async function GET(req:Request){try{const {owner,db}=context(req);const row=await db.prepare('SELECT revision,data,updated_at FROM workspaces WHERE owner_id=?').bind(owner).first<{revision:number,data:string,updated_at:string}>();const inventory=await db.prepare('SELECT id,mime,size FROM media WHERE owner_id=? ORDER BY created_at').bind(owner).all();return json({revision:row?.revision||0,data:row?upgradeLifeStatuses(JSON.parse(row.data)):emptyData(),media:inventory.results,updatedAt:row?.updated_at||null});}catch(e){return failure(e)}}
export async function PUT(req:Request){try{
 const {owner,db}=context(req);if(!req.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Käytä JSON-muotoa.'},415);
 // Bound request reads even when Content-Length is missing or forged.
 const reader=req.body?.getReader();let size=0;const chunks=[];if(!reader)return json({error:'Tietoja puuttuu.'},400);while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>6*1024*1024){await reader.cancel();return json({error:'Tietueiden koko ylittää 6 Mt rajan.'},413)}chunks.push(value)}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}let body;try{body=JSON.parse(new TextDecoder().decode(bytes))}catch{return json({error:'Virheellinen JSON.'},400)}
 if(!Number.isSafeInteger(body.revision)||body.revision<0)return json({error:'Tallennusversio puuttuu.'},400);
 const data=validateData(body.data);const ids=new Set(data.posts.flatMap((p:any)=>p.media));
 const media=await db.prepare('SELECT id FROM media WHERE owner_id=?').bind(owner).all<{id:string}>();const owned=new Set(media.results.map(x=>x.id));if([...ids].some(x=>!owned.has(x)))return json({error:'Julkaisun kuva ei kuulu tähän tiliin tai sen lataus on kesken.'},400);
 const now=new Date().toISOString();let result;
 if(body.revision===0){result=await db.prepare('INSERT OR IGNORE INTO workspaces(owner_id,revision,data,updated_at) VALUES(?,1,?,?)').bind(owner,JSON.stringify(data),now).run()}
 else{result=await db.prepare('UPDATE workspaces SET revision=revision+1,data=?,updated_at=? WHERE owner_id=? AND revision=?').bind(JSON.stringify(data),now,owner,body.revision).run()}
 if(result.meta.changes!==1)return json({error:'Tietoja muutettiin toisella laitteella. Kopioi keskeneräinen teksti talteen ja päivitä näkymä. Muutoksiasi ei tallennettu.'},409);
 return json({revision:body.revision+1,updatedAt:now,data});
 }catch(e){return e instanceof ValidationError?json({error:e.message},400):failure(e)}}
