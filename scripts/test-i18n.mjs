import assert from 'node:assert/strict';
import '../assets/i18n/fr.js';
import {catalog, generatePack, validatePack} from './generate-locales.mjs';
const {messages,version}=catalog;
assert.equal(new Set(messages.map(m=>m.id)).size,messages.length);
assert.equal(validatePack(globalThis.REQUIN_BUNDLED_LOCALES.fr,'fr'),true);
const broken=structuredClone(globalThis.REQUIN_BUNDLED_LOCALES.fr);broken.version='old';assert.equal(validatePack(broken,'fr'),false);
const placeholder=messages.find(m=>m.en.includes('{0}'));const bad=structuredClone(globalThis.REQUIN_BUNDLED_LOCALES.fr);bad.messages[placeholder.id]='missing';assert.equal(validatePack(bad,'fr'),false);
const allowed=new Set(messages.map(m=>m.id));let seen=new Set(),calls=0;
const mock=async(url,opts)=>{
    assert.equal(url,'https://api.openai.com/v1/chat/completions');
    assert.equal(opts.headers.Authorization,'Bearer test-key');
    const body=JSON.parse(opts.body);const source=JSON.parse(body.messages[1].content);calls++;
    for(const [id,en] of Object.entries(source)){assert.ok(allowed.has(id));assert.equal(en,messages.find(m=>m.id===id).en);assert.ok(!seen.has(id));seen.add(id);}
    return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(source)}}]})};
};
const generated=await generatePack('ja',{apiKey:'test-key',model:'mock-model',fetcher:mock});assert.equal(generated.version,version);assert.equal(validatePack(generated,'ja'),true);assert.equal(seen.size,messages.length);assert.ok(calls>1);
await assert.rejects(()=>generatePack('xx',{apiKey:'x',model:'x',fetcher:()=>{throw new Error('must not call')}}),/Unsupported/);
await assert.rejects(()=>generatePack('es',{apiKey:'x',model:'x',fetcher:async()=>({ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'{}'}}]})})}),/Invalid AI translation/);
console.log(`I18n: ${messages.length} strings; French pack, placeholder validation, mock AI generation (${calls} batches) passed.`);
