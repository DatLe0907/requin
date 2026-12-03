// Optional on-demand AI locale endpoint; run behind HTTPS in production.
// Static GitHub Pages works without this server using the generated JSON packs.
// Fixed catalogue + finite locale list + persistent daily generation cap.
import http from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { catalog, targetLanguages, generatePack, validatePack, savePack } from '../scripts/generate-locales.mjs';
const origin=process.env.REQUIN_ALLOWED_ORIGIN;
const port=Number(process.env.PORT||8787);
const dir=resolve(process.env.REQUIN_LOCALE_CACHE||'.locale-cache');
const cap=Number(process.env.MAX_AI_PACKS_PER_DAY||2);
if(!origin || !/^https?:\/\/[^/]+$/.test(origin))throw new Error('REQUIN_ALLOWED_ORIGIN must be the exact origin, e.g. https://username.github.io');
if(!Number.isInteger(cap)||cap<1||cap>7)throw new Error('MAX_AI_PACKS_PER_DAY must be 1–7.');
if(!process.env.OPENAI_API_KEY||!process.env.OPENAI_TRANSLATION_MODEL)throw new Error('Configure server-side API key and model.');
await mkdir(dir,{recursive:true});
let pending=null;
const readJson=async file=>{try{return JSON.parse(await readFile(file,'utf8'));}catch{return null;}};
const quotaPath=resolve(dir,'quota.json');
async function consumeQuota(){
    const day=new Date().toISOString().slice(0,10);const old=await readJson(quotaPath);const used=old?.day===day?Number(old.used)||0:0;
    if(used>=cap)return false;await writeFile(quotaPath,JSON.stringify({day,used:used+1}));return true;
}
const server=http.createServer(async(req,res)=>{
    const headers={'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    const send=(status,value)=>{if(!res.writableEnded){res.writeHead(status,headers);res.end(JSON.stringify(value));}};
    if(req.headers.origin!==origin){send(403,{error:'Origin not allowed'});return;}
    if(req.method==='OPTIONS'){res.writeHead(204,{...headers,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'});res.end();return;}
    if(req.method!=='POST'||req.url!=='/translate-locale'){send(404,{error:'Not found'});return;}
    try{
        let body='';for await(const chunk of req){body+=chunk.toString();if(body.length>1024){send(413,{error:'Request too large'});return;}}
        const {language,version}=JSON.parse(body);
        if(!Object.hasOwn(targetLanguages,language)||version!==catalog.version){send(400,{error:'Unknown language or catalogue version'});return;}
        const path=resolve(dir,`${version}-${language}.json`);
        const cached=await readJson(path);if(validatePack(cached,language)){send(200,cached);return;}
        if(pending){send(429,{error:'A translation is already being generated; try again later'});return;}
        // Assign synchronously before awaiting quota. One generation at a time.
        pending=language;
        try{
            if(!await consumeQuota()){send(429,{error:'Daily translation budget reached'});return;}
            const pack=await generatePack(language);await savePack(path,pack);send(200,pack);
        }finally{pending=null;}
    }catch(error){console.error('Translation request failed:',error.message);send(503,{error:'Translation could not be generated'});}
});
server.requestTimeout=15000;server.headersTimeout=10000;
server.listen(port,()=>console.log(`Requin translation service listening on ${port}`));
