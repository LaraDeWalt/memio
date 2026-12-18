import { env } from 'cloudflare:workers';
export function context(request:Request){
 const owner=request.headers.get('oai-authenticated-user-id');
 if(!owner)throw new Response(JSON.stringify({error:'Kirjaudu Memioon käyttääksesi omia tietojasi.'}),{status:401,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(request.method!=='GET'&&request.method!=='HEAD'){
  const origin=request.headers.get('Origin');
  if(!origin||origin!==new URL(request.url).origin)throw new Response('Forbidden',{status:403});
 }
 if(!env.DB||!env.BUCKET)throw new Response(JSON.stringify({error:'Pilvitallennus ei ole käytettävissä. Yritä myöhemmin uudelleen.'}),{status:503,headers:{'Content-Type':'application/json'}});
 return {owner,db:env.DB,bucket:env.BUCKET};
}
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function failure(e:unknown){if(e instanceof Response)return e;console.error('Memio API failure',e instanceof Error?e.message:'unknown');return json({error:'Tallennus ei onnistunut. Tietojasi ei korvattu. Yritä uudelleen.'},500)}
