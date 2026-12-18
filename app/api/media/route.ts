import {context,json,failure} from '../../../lib/api';
export async function POST(req:Request){try{
 const {owner,db,bucket}=context(req),mime=req.headers.get('Content-Type')||'';
 if(!['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'].includes(mime))return json({error:'Valitse JPG-, PNG-, WebP-kuva tai MP4-, MOV- tai WebM-video.'},415);
 const max=mime.startsWith('image/')?10*1024*1024:100*1024*1024;const length=Number(req.headers.get('Content-Length'));if(!Number.isSafeInteger(length)||length<=0)return json({error:'Tiedoston koko puuttuu.'},411);if(length>max)return json({error:'Kuva voi olla enintään 10 Mt ja video 100 Mt.'},413);
 const quota=await db.prepare('SELECT COALESCE(SUM(size),0) AS total FROM media WHERE owner_id=?').bind(owner).first<{total:number}>();if((quota?.total||0)>1024*1024*1024-max)return json({error:'Tilin 1 Gt mediatila on täynnä.'},413);
 if(!req.body)return json({error:'Tiedosto puuttuu.'},400);let size=0;
 const stream=req.body.pipeThrough(new TransformStream({transform(chunk,controller){size+=chunk.byteLength;if(size>max)throw Error('MEDIA_SIZE_LIMIT');controller.enqueue(chunk)}}));
 const id=crypto.randomUUID();const fixed=new FixedLengthStream(length);const transfer=stream.pipeTo(fixed.writable);try{await Promise.all([transfer,bucket.put(owner+'/'+id,fixed.readable,{httpMetadata:{contentType:mime}})])}catch(e){await bucket.delete(owner+'/'+id);if(size>max)return json({error:'Tiedosto on liian suuri.'},413);throw e}
 if(!size){await bucket.delete(owner+'/'+id);return json({error:'Tiedosto on tyhjä.'},400)}
 try{await db.prepare('INSERT INTO media(id,owner_id,mime,size,created_at) VALUES(?,?,?,?,?)').bind(id,owner,mime,size,new Date().toISOString()).run()}catch(e){await bucket.delete(owner+'/'+id);throw e}
 return json({id,mime,size},201);
 }catch(e){return failure(e)}}
