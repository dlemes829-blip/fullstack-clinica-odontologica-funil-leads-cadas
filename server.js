import express from 'express';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname=path.dirname(fileURLToPath(import.meta.url));
const app=express();
const PORT=Number(process.env.PORT||10000);
const JWT_SECRET=process.env.JWT_SECRET;
const TEAM_PIN=process.env.TEAM_PIN;
const SUPABASE_URL=process.env.SUPABASE_URL;
const SUPABASE_KEY=process.env.SUPABASE_PUBLISHABLE_KEY;
const DB_API_SECRET=process.env.DB_API_SECRET;
for(const [k,v] of Object.entries({JWT_SECRET,TEAM_PIN,SUPABASE_URL,SUPABASE_KEY,DB_API_SECRET})) if(!v) throw new Error(`${k} não configurada`);
if(JWT_SECRET.length<24) throw new Error('JWT_SECRET precisa ter pelo menos 24 caracteres');

app.set('trust proxy',1);
app.use(helmet({contentSecurityPolicy:false}));
app.use(express.json({limit:'512kb'}));
const assets={'/':['index.html.gz','text/html; charset=utf-8'],'/styles.css':['styles.css.gz','text/css; charset=utf-8'],'/app.js':['app.js.gz','application/javascript; charset=utf-8']};
for(const [route,[file,type]] of Object.entries(assets)) app.get(route,(_q,r)=>{r.set('Content-Type',type);r.set('Content-Encoding','gzip');r.set('Cache-Control',route==='/'?'no-cache':'public, max-age=3600');r.send(fs.readFileSync(path.join(__dirname,'public',file)));});

async function callRpc(fn,body){
  const res=await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`,{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:`Bearer ${SUPABASE_KEY}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const text=await res.text();
  if(!res.ok) throw new Error(`Supabase ${res.status}: ${text.slice(0,500)}`);
  return text?JSON.parse(text):null;
}
const db=(op,payload={})=>callRpc('oe_acoes_rpc',{p_secret:DB_API_SECRET,p_op:op,p_payload:payload});

async function ensureSeed(){
  const current=await db('bootstrap');
  if((current?.leads?.length||0)>=265) return;
  const raw=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'seed-data.json.gz')));
  const seed=JSON.parse(raw.toString('utf8'));
  await callRpc('oe_acoes_seed',{p_secret:DB_API_SECRET,p_seed:seed});
}

const attempts=new Map();
setInterval(()=>{const cut=Date.now()-15*60e3;for(const [k,a] of attempts){const n=a.filter(t=>t>cut);n.length?attempts.set(k,n):attempts.delete(k)}},10*60e3).unref();
const safeEqual=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)};
const text=(v,max=250)=>{const s=String(v??'').trim();return s?s.slice(0,max):null};
const money=v=>{if(v===null||v===undefined||v==='')return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)&&n>=0?Math.round(n*100)/100:null};
const digits=v=>{const d=String(v??'').replace(/\D/g,'');return d?(d.length>11?d.slice(-11):d):null};
function auth(req,res,next){try{const h=req.headers.authorization||'';req.user=jwt.verify(h.startsWith('Bearer ')?h.slice(7):'',JWT_SECRET);next()}catch{res.status(401).json({error:'Sessão expirada. Entre novamente.'})}}

app.get('/api/health',async(_q,r)=>{try{const x=await db('health');r.json({ok:true,service:'odonto-excellence-acoes',database:x?.db||'supabase',time:new Date().toISOString()})}catch(e){r.status(503).json({ok:false,error:e.message})}});
app.post('/api/login',(req,res)=>{const ip=req.ip||'unknown',now=Date.now(),recent=(attempts.get(ip)||[]).filter(t=>now-t<15*60e3);if(recent.length>=12)return res.status(429).json({error:'Muitas tentativas. Tente novamente em alguns minutos.'});const name=text(req.body?.name,80),pin=String(req.body?.pin??'');if(!name||!safeEqual(pin,TEAM_PIN)){recent.push(now);attempts.set(ip,recent);return res.status(401).json({error:'Nome ou código da equipe inválido.'})}const token=jwt.sign({name,role:'team'},JWT_SECRET,{expiresIn:'7d'});res.json({token,user:{name}})});
app.get('/api/me',auth,(req,res)=>res.json({user:{name:req.user.name}}));
app.get('/api/bootstrap',auth,async(_q,r)=>r.json(await db('bootstrap')));

app.post('/api/actions',auth,async(req,res)=>{const date=text(req.body?.date,10),location=text(req.body?.location,80)||'São Francisco';if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return res.status(400).json({error:'Data inválida.'});const display=new Intl.DateTimeFormat('pt-BR',{timeZone:'UTC'}).format(new Date(`${date}T00:00:00Z`));const name=text(req.body?.name,120)||`Ação São Francisco ${display}`;res.status(201).json(await db('create_action',{date,location,name,campaign:'Ação de Rua',actor:req.user.name}))});

app.post('/api/leads',auth,async(req,res)=>{const action_id=text(req.body?.action_id,100),name=text(req.body?.name,120);if(!action_id||!name)return res.status(400).json({error:'Ação e nome são obrigatórios.'});const phone_raw=text(req.body?.phone_raw,60);const payload={action_id,name,phone_raw,phone_normalized:digits(phone_raw),captured_by:text(req.body?.captured_by,80),appointment_note:text(req.body?.appointment_note,600),status:text(req.body?.status,50)||'Novo',scheduled_by:text(req.body?.scheduled_by,80),outcome:text(req.body?.outcome,50),outcome_date:text(req.body?.outcome_date,10),value:money(req.body?.value),actor:req.user.name};res.status(201).json(await db('create_lead',payload))});

app.patch('/api/leads/:id',auth,async(req,res)=>{const id=Number(req.params.id);if(!Number.isInteger(id)||id<1)return res.status(400).json({error:'Lead inválido.'});const allowed=['name','phone_raw','captured_by','appointment_note','status','scheduled_by','outcome','outcome_date','value','action_id'];const p={id,actor:req.user.name};for(const k of allowed)if(Object.hasOwn(req.body||{},k))p[k]=req.body[k];if(Object.keys(p).length===2)return res.status(400).json({error:'Nenhuma alteração informada.'});if('name'in p){p.name=text(p.name,120);if(!p.name)return res.status(400).json({error:'Nome não pode ficar vazio.'})}for(const [k,m] of [['phone_raw',60],['captured_by',80],['appointment_note',600],['status',50],['scheduled_by',80],['outcome',50],['outcome_date',10],['action_id',100]])if(k in p)p[k]=text(p[k],m);if('status'in p&&!p.status)p.status='Novo';if('value'in p)p.value=money(p.value);if('phone_raw'in p)p.phone_normalized=digits(p.phone_raw);res.json(await db('update_lead',p))});
app.get('/api/leads/:id/history',auth,async(req,res)=>res.json(await db('lead_history',{id:Number(req.params.id)})));

app.post('/api/conversions',auth,async(req,res)=>{const name=text(req.body?.name,140);if(!name)return res.status(400).json({error:'Nome do paciente é obrigatório.'});const p={name,effective_date:text(req.body?.effective_date,10),value:money(req.body?.value),tool:text(req.body?.tool,60),scheduled_by:text(req.body?.scheduled_by,80),converted_by:text(req.body?.converted_by,80),bonus:money(req.body?.bonus),actor:req.user.name};res.status(201).json(await db('create_conversion',p))});
app.patch('/api/conversions/:id',auth,async(req,res)=>{const id=Number(req.params.id),allowed=['name','effective_date','value','tool','scheduled_by','converted_by','bonus'],p={id,actor:req.user.name};for(const k of allowed)if(Object.hasOwn(req.body||{},k))p[k]=req.body[k];if(Object.keys(p).length===2)return res.status(400).json({error:'Nenhuma alteração informada.'});for(const [k,m] of [['name',140],['effective_date',10],['tool',60],['scheduled_by',80],['converted_by',80]])if(k in p)p[k]=text(p[k],m);if('value'in p)p.value=money(p.value);if('bonus'in p)p.bonus=money(p.bonus);res.json(await db('update_conversion',p))});

app.use('/api',(q,r)=>r.status(404).json({error:'Rota não encontrada.'}));
app.use((e,_q,r,_n)=>{console.error(e);const msg=String(e.message||'');if(msg.includes('action_not_found'))return r.status(400).json({error:'Ação inválida.'});if(msg.includes('not_found'))return r.status(404).json({error:'Registro não encontrado.'});r.status(500).json({error:'Erro interno. Tente novamente.'})});
app.use((_q,r)=>{r.set('Content-Type','text/html; charset=utf-8');r.set('Content-Encoding','gzip');r.send(fs.readFileSync(path.join(__dirname,'public','index.html.gz')))});

await ensureSeed();
app.listen(PORT,'0.0.0.0',()=>console.log(`Odonto Excellence Ações online na porta ${PORT}`));
