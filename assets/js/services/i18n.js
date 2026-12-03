/* UI localization only. The English catalogue is canonical; Vietnamese aliases
 * allow existing renderers to keep stable learning data and parser semantics.
 * No lesson text, learner response, filename or transcript is sent to an AI.
 */
const requinI18n = (() => {
    const { version, messages } = globalThis.REQUIN_LOCALE_CATALOG;
    const languages = { en:'English', vi:'Tiếng Việt', fr:'Français', es:'Español', de:'Deutsch', it:'Italiano', pt:'Português', ja:'日本語', ko:'한국어', zh:'简体中文' };
    const preferenceKey = 'requin_ui_locale_v1';
    const builtins = globalThis.REQUIN_BUNDLED_LOCALES || {};
    const packs = new Map([['en',Object.fromEntries(messages.map(m=>[m.id,m.en]))],['vi',Object.fromEntries(messages.map(m=>[m.id,m.vi]))]]);
    const placeholders = s=>[...s.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort().join('|');
    const validatePack = (pack,language) => {
        if (pack?.version!==version || pack.language!==language || !pack.messages || Object.keys(pack.messages).length!==messages.length) return false;
        return messages.every(m=>{const val=pack.messages[m.id];return typeof val==='string'&&val.trim()&&val.length<=Math.max(500,m.en.length*5)&&placeholders(val)===placeholders(m.en)&&!/[<>]/.test(val);});
    };
    for(const [lang,pack] of Object.entries(builtins)) if(validatePack(pack,lang))packs.set(lang,pack.messages);
    const exact = new Map(), patterns = [];
    const norm = s=>s.trim().replace(/\s+/g,' ').normalize('NFC');
    const escRe = s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    for (const m of messages) for (const original of new Set([m.en,m.vi,...m.aliases])) {
        const source=norm(original);
        if (!/\{\d+\}/.test(source)) {if(!exact.has(source))exact.set(source,m);continue;}
        const params=[];
        const regex=source.split(/(\{\d+\})/).map(part=>{
            const match=part.match(/^\{(\d+)\}$/); if(!match)return escRe(part);
            params.push(Number(match[1]));return '(.+?)';
        }).join('');
        patterns.push({m,params,regex:new RegExp('^'+regex+'$','u'),weight:source.replace(/\{\d+\}/g,'').length});
    }
    patterns.sort((a,b)=>b.weight-a.weight);
    let locale='en', request=0, started=false, queued=false;
    const textRecords=new WeakMap(), attrRecords=new WeakMap();
    const attrs=['title','aria-label','placeholder'];
    // These are lesson/authored content, not app copy. Attribute labels on a
    // vocabulary card remain translatable independently of its word/meaning.
    const protectedText='[data-l10n-preserve], [data-l10n-fixed], script, style, .vocab-lemma, .vocab-ipa, .vocab-def, .vocab-ex-vi, .vocab-ex-fr > span, .badge-pos, .question-prompt, .option-choice, .reading-body, .reading-headline, .hint-chip, .rule-callout, .lesson-item-title, .lesson-item-subtitle, .hero-translation, #contextHeading, #contextSubtitle, #speakingPrompt, #speakingIpa, #speakingHint, #speakingTranscript, .owl-quiz-opt, .quick-prompt.question, .quick-prompt-row > strong, .activity-row b, .review-row h3, .custom-lesson-chip > span, code, #uiLocaleSelect';
    function find(source) {
        const m=exact.get(source);if(m)return {m,values:[]};
        // The full pattern must match, with a literal label and placeholders.
        for(const p of patterns){const hit=source.match(p.regex);if(hit){const values=[];p.params.forEach((param,i)=>values[param]=hit[i+1]);return {m:p.m,values};}}
        return null;
    }
    function translate(source, language=locale, depth=0) {
        if(typeof source!=='string'||!source.trim()||depth>2)return source;
        const trimmed=norm(source);const hit=find(trimmed);if(!hit)return source;
        const value=(packs.get(language)||packs.get('en'))[hit.m.id] || hit.m.en;
        // Only local interpolation. Dynamic values never enter the AI request.
        const translated=value.replace(/\{(\d+)\}/g,(_,n)=>{
            const val=hit.values[Number(n)]??'';
            // Only known course labels and structural day labels may be translated
            // inside a variable. Authored answers, names and transcripts stay literal.
            return depth<2 && /^(?:Khu Tiếng (?:Pháp|Anh)|French course|English course|Ngày \d+ \([A-C][12]\))$/.test(val) ? translate(val,language,depth+1) : val;
        });
        return (source.match(/^\s*/)||[''])[0]+translated+(source.match(/\s*$/)||[''])[0];
    }
    function processText(node){
        const el=node.parentElement;if(!el||el.closest(protectedText))return;
        const current=node.data, prev=textRecords.get(node);
        if(prev && current===prev.last && prev.locale===locale)return;
        const source=prev&&current===prev.last?prev.source:current;
        const next=translate(source);textRecords.set(node,{source,last:next,locale});
        if(current!==next)node.data=next;
    }
    function processAttrs(el){
        if(el.closest('[data-l10n-fixed],#uiLocaleSelect'))return;
        const rec=attrRecords.get(el)||{};
        for(const key of attrs){
            if(!el.hasAttribute(key))continue;
            // Imported and built-in lesson titles are authored data.
            if(key==='title'&&el.matches('.lesson-item:not(.locked)'))continue;
            const current=el.getAttribute(key), prev=rec[key];const source=prev&&current===prev.last?prev.source:current;
            if(prev && current===prev.last && prev.locale===locale)continue;
            const next=translate(source);rec[key]={source,last:next,locale};if(current!==next)el.setAttribute(key,next);
        }
        attrRecords.set(el,rec);
    }
    function refresh(){
        if(!document.body)return;
        const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node;
        while((node=walker.nextNode()))processText(node);
        document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(processAttrs);
        const label=translate('Chạm hoặc di chuột để hiện nghĩa');
        document.documentElement.style.setProperty('--reveal-meaning-label',JSON.stringify(label));
    }
    function schedule(){if(!queued){queued=true;queueMicrotask(()=>{queued=false;refresh();});}}
    function dateFormat(date,opts={}){return new Intl.DateTimeFormat(locale,opts).format(date);}
    function cacheRead(lang){try{const p=JSON.parse(localStorage.getItem(`requin_locale_${version}_${lang}`));return validatePack(p,lang)?p:null;}catch{return null;}}
    function cacheWrite(lang,pack){try{localStorage.setItem(`requin_locale_${version}_${lang}`,JSON.stringify(pack));}catch{}}
    async function getPack(lang){
        if(packs.has(lang))return packs.get(lang);
        let pack=cacheRead(lang);
        if(!pack){
            try {
                const url=new URL(`assets/i18n/locales/${lang}.json`,document.baseURI);
                const res=await fetch(url,{signal:AbortSignal.timeout(12000)});
                if(res.ok)pack=await res.json();
            } catch { /* optional API fallback below */ }
            if(!validatePack(pack,lang)){
                const endpoint=globalThis.REQUIN_TRANSLATION_CONFIG?.endpoint;
                if(!endpoint)throw new Error('Language pack not generated');
                const apiUrl=new URL(endpoint,document.baseURI);
                if(apiUrl.protocol!=='https:'&&!(apiUrl.protocol==='http:'&&['localhost','127.0.0.1'].includes(apiUrl.hostname)))throw new Error('Use HTTPS for AI translations');
                const res=await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:lang,version}),signal:AbortSignal.timeout(180000)});
                if(!res.ok)throw new Error('Translation service unavailable');pack=await res.json();
            }
            if(!validatePack(pack,lang))throw new Error('Language pack invalid or outdated');
            cacheWrite(lang,pack);
        }
        packs.set(lang,pack.messages);return pack.messages;
    }
    async function setLocale(lang,{notify=true}={}){
        if(!Object.hasOwn(languages,lang))return false;
        const id=++request, select=document.getElementById('uiLocaleSelect'), status=document.getElementById('uiLocaleStatus');
        if(status){status.textContent='Bản dịch AI đang được tạo hoặc tải xuống…';status.hidden=false;}
        if(select)select.setAttribute('aria-busy','true');
        try{
            await getPack(lang);if(id!==request)return false;
            locale=lang;document.documentElement.lang=lang;
            if(select)select.value=lang;
            try{localStorage.setItem(preferenceKey,lang);}catch{}
            // Refresh presentation only. Never reload a lesson or touch quiz state.
            if(typeof refreshStudio==='function')refreshStudio();
            if(typeof renderLearningHistory==='function')renderLearningHistory();
            refresh();
            if(notify&&typeof studioFeedback!=='undefined')studioFeedback.toast('success','Ngôn ngữ đã cập nhật','Giao diện đã đổi ngôn ngữ. Bài học và tiến độ được giữ nguyên.');
            return true;
        }catch(error){
            if(id===request){if(select)select.value=locale;if(typeof studioFeedback!=='undefined')studioFeedback.toast('warning','Bản dịch chưa khả dụng','Bản dịch chưa được tạo hoặc dịch vụ AI đang bận. Vui lòng thử lại hoặc chọn ngôn ngữ khác.');}
            return false;
        }finally{if(id===request){if(select)select.removeAttribute('aria-busy');if(status)status.hidden=true;}}
    }
    function init(){
        if(started)return;started=true;
        const select=document.getElementById('uiLocaleSelect');
        if(select){select.replaceChildren(...Object.entries(languages).map(([code,name])=>{const o=document.createElement('option');o.value=code;o.textContent=name;return o;}));select.addEventListener('change',()=>void setLocale(select.value));select.value='en';}
        document.documentElement.lang='en';refresh();
        new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
        let saved;try{saved=localStorage.getItem(preferenceKey);}catch{}
        if(saved&&saved!=='en'&&Object.hasOwn(languages,saved))void setLocale(saved,{notify:false});
    }
    return {init,setLocale,translate,dateFormat,validatePack,get locale(){return locale;},languages,version};
})();
globalThis.requinI18n=requinI18n;
