// Generates an AI-translated interface pack. Only the checked-in English UI
// catalogue goes to the API. Run locally or in the manual GitHub workflow.
import '../assets/i18n/catalog.js';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const catalog = globalThis.REQUIN_LOCALE_CATALOG;
export const targetLanguages = Object.freeze({es:'Spanish (neutral)',de:'German',it:'Italian',pt:'Portuguese (Brazil)',ja:'Japanese',ko:'Korean',zh:'Simplified Chinese'});
const tokens = text => [...text.matchAll(/\{\d+\}/g)].map(x=>x[0]).sort().join('|');
export function validatePack(pack, language) {
    return Boolean(pack?.version===catalog.version && pack.language===language && pack.messages && Object.keys(pack.messages).length===catalog.messages.length && catalog.messages.every(({id,en})=>validMessage(pack.messages[id],en)));
}
function validMessage(value, source) {
    return typeof value==='string' && value.trim().length>0 && value.length<=Math.max(500,source.length*5) && !/[<>]/.test(value) && tokens(value)===tokens(source);
}
export async function generatePack(language, {apiKey=process.env.OPENAI_API_KEY, model=process.env.OPENAI_TRANSLATION_MODEL, fetcher=fetch}={}) {
    if(!Object.hasOwn(targetLanguages,language))throw new Error('Unsupported AI language');
    if(!apiKey||!model)throw new Error('Set OPENAI_API_KEY and OPENAI_TRANSLATION_MODEL on the server or in CI.');
    const translated={};
    // Bounded batches keep output manageable and make validation deterministic.
    for(let i=0;i<catalog.messages.length;i+=50){
        const batch=catalog.messages.slice(i,i+50); const source=Object.fromEntries(batch.map(m=>[m.id,m.en]));
        const response=await fetcher('https://api.openai.com/v1/chat/completions',{
            method:'POST',signal:AbortSignal.timeout(120000),headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},
            body:JSON.stringify({model,messages:[{role:'system',content:`You localize a modern language learning web application into ${targetLanguages[language]}. Output a JSON object with exactly the same keys. Translate only the string values as clear, concise interface copy. Preserve every numbered placeholder such as {0} and {1} exactly, once each. Preserve Requin, XP, CEFR, IPA, DOCX, JSON and technical format tokens. Never introduce HTML or Markdown. Some values are fragments of sentences, translate accordingly. Distinguish interface language from study language.`},{role:'user',content:JSON.stringify(source)}],response_format:{type:'json_object'}})
        });
        if(!response.ok)throw new Error(`AI provider returned HTTP ${response.status}`);
        const result=await response.json();
        if(result.choices?.[0]?.finish_reason!=='stop')throw new Error('Translation response incomplete');
        const values=JSON.parse(result.choices[0].message.content);
        if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).length!==batch.length||batch.some(m=>!validMessage(values[m.id],m.en)))throw new Error(`Invalid AI translation in batch ${i/50+1}`);
        Object.assign(translated,values);
    }
    const pack={version:catalog.version,language,messages:translated};
    if(!validatePack(pack,language))throw new Error('Generated pack failed validation');
    return pack;
}
export async function savePack(path,pack){
    await mkdir(dirname(path),{recursive:true}); const temp=path+'.tmp';await writeFile(temp,JSON.stringify(pack,null,2)+'\n','utf8');await rename(temp,path);
}
const invoked=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url);
if(invoked){
    const languages=[...new Set(process.argv.slice(2))];
    if(!languages.length||languages.some(l=>!Object.hasOwn(targetLanguages,l))){console.error('Usage: node scripts/generate-locales.mjs '+Object.keys(targetLanguages).join('|'));process.exitCode=1;}
    else for(const language of languages){
        const path=fileURLToPath(new URL(`../assets/i18n/locales/${language}.json`,import.meta.url));
        let existing;try{existing=JSON.parse(await readFile(path,'utf8'));}catch{}
        if(validatePack(existing,language)){console.log(`${language}: valid pack already exists; no AI call needed.`);continue;}
        const pack=await generatePack(language);await savePack(path,pack);console.log(`${language}: generated and validated ${catalog.messages.length} UI strings.`);
    }
}
