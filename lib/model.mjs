// The only genealogical facts retained are name, date texts and relationships.
export const emptyData = () => ({version:1,profile:{name:'Oma profiili',bio:''},persons:[],relationships:[],posts:[],comments:[],suggestions:[],votes:[],likes:[],saved:[]});
export class ValidationError extends Error {}
function check(ok,msg){if(!ok)throw new ValidationError(msg)}
function text(v,max=180){check(typeof v==='string'&&v.length<=max,'Tekstikenttä on virheellinen tai liian pitkä.');return v.trim()}
function id(v){check(typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v),'Virheellinen tunniste.');return v}
function list(v,max){check(Array.isArray(v)&&v.length<=max,'Tietoja on liikaa tai niiden muoto on väärä.');return v}
function unique(rows){check(new Set(rows.map(r=>r.id)).size===rows.length,'Tunniste esiintyy useammin kuin kerran.');return rows}
// Upgrade old snapshots/backups without treating missing death information as alive.
// This also repairs the legacy free-text value "Elossa" on read and on save.
export function normalizePerson(p){
 const deathDate=text(p.deathDate,80);
 const legacyAlive=deathDate.toLocaleLowerCase('fi-FI')==='elossa';
 const explicit=p.lifeStatus!==undefined;
 const lifeStatus=explicit?p.lifeStatus:legacyAlive?'alive':deathDate?'deceased':'unknown';
 check(['alive','deceased','unknown'].includes(lifeStatus),'Valitse Elossa, Kuollut tai Ei tiedossa.');
 check(!explicit||!legacyAlive||lifeStatus==='alive','Valitse Elossa erillisestä Elossaolotieto-valinnasta.');
 check(lifeStatus==='deceased'||!deathDate||legacyAlive,'Kuolinaika voidaan antaa vain kuolleelle henkilölle.');
 return {id:id(p.id),fullName:text(p.fullName),birthDate:text(p.birthDate,80),deathDate:legacyAlive?'':deathDate,lifeStatus};
}
export function upgradeLifeStatuses(data){return {...data,persons:data.persons.map(normalizePerson)}}
export function lifeStatusLabel(person){
 const p=normalizePerson(person);
 if(p.lifeStatus==='alive')return 'Elossa';
 if(p.lifeStatus==='unknown')return 'Elossaolotieto ei tiedossa';
 return p.deathDate?'† '+p.deathDate:'† Kuollut';
}
export function validateData(raw){
 check(raw&&raw.version===1,'Varmuuskopion versio ei ole tuettu.');
 const d=emptyData();d.profile={name:text(raw.profile?.name,100),bio:text(raw.profile?.bio,600)};check(d.profile.name,'Anna profiilille nimi.');
 d.persons=unique(list(raw.persons,10000).map(normalizePerson));
 check(d.persons.every(p=>p.fullName),'Jokaisella henkilöllä pitää olla nimi.');const persons=new Set(d.persons.map(p=>p.id));
 d.relationships=list(raw.relationships,40000).map(r=>({from:id(r.from),to:id(r.to),type:r.type}));
 const edges=new Set(), parents=new Map();
 for(const r of d.relationships){check(persons.has(r.from)&&persons.has(r.to)&&r.from!==r.to,'Suhteen henkilö puuttuu tai suhde osoittaa henkilöön itseensä.');check(['parent','spouse','sibling'].includes(r.type),'Suhteen tyyppi on virheellinen.');const k=r.type==='parent'?`${r.type}:${r.from}:${r.to}`:`${r.type}:${[r.from,r.to].sort().join(':')}`;check(!edges.has(k),'Perhesuhde esiintyy kahdesti.');edges.add(k);if(r.type==='parent'){if(!parents.has(r.from))parents.set(r.from,[]);parents.get(r.from).push(r.to)}}
 const visiting=new Set(),done=new Set();function visit(p){check(!visiting.has(p),'Vanhempi- ja lapsisuhteista muodostuu kehä.');if(done.has(p))return;visiting.add(p);for(const q of parents.get(p)||[])visit(q);visiting.delete(p);done.add(p)}for(const p of persons)visit(p);
 d.posts=unique(list(raw.posts,5000).map(p=>({id:id(p.id),caption:text(p.caption,4000),tags:text(p.tags,500),createdAt:text(p.createdAt,50),media:list(p.media,8).map(id)})));check(d.posts.every(p=>p.media.length),'Julkaisulta puuttuu kuva tai video.');const posts=new Set(d.posts.map(p=>p.id));
 d.comments=unique(list(raw.comments,20000).map(c=>({id:id(c.id),postId:id(c.postId),text:text(c.text,1500),createdAt:text(c.createdAt,50)})));check(d.comments.every(c=>posts.has(c.postId)&&c.text),'Kommentin julkaisu puuttuu tai teksti on tyhjä.');
 d.suggestions=unique(list(raw.suggestions,20000).map(s=>{check(['person','place'].includes(s.type),'Virheellinen ehdotuksen tyyppi.');check(Number.isFinite(s.x)&&Number.isFinite(s.y)&&s.x>=0&&s.x<=100&&s.y>=0&&s.y<=100,'Merkinnän sijainti ei kelpaa.');return {id:id(s.id),postId:id(s.postId),mediaId:id(s.mediaId),type:s.type,name:text(s.name),reason:text(s.reason,800),x:s.x,y:s.y}}));
 check(d.suggestions.every(s=>d.posts.some(p=>p.id===s.postId&&p.media.includes(s.mediaId))&&s.name),'Ehdotuksen kuva tai nimi puuttuu.');const suggestions=new Set(d.suggestions.map(s=>s.id));
 d.votes=list(raw.votes,20000).map(v=>({suggestionId:id(v.suggestionId),value:v.value}));check(new Set(d.votes.map(v=>v.suggestionId)).size===d.votes.length&&d.votes.every(v=>suggestions.has(v.suggestionId)&&['sure','fail'].includes(v.value)),'Ehdotuksen ääni ei kelpaa.');
 for(const key of ['likes','saved']){d[key]=list(raw[key],5000).map(id);check(new Set(d[key]).size===d[key].length&&d[key].every(x=>posts.has(x)),'Julkaisuviittaus ei kelpaa.')}
 return d;
}
