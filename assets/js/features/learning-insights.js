// Local learning insights and mistake practice. No external requests, no extra XP.
const insightSkillNames = {grammar:'Grammar',reading:'Reading',listening:'Listening'};
let mistakeFilter='all', mistakeSelection=null, mistakeFeedback=null;
function resetMistakePractice(){mistakeFilter='all';mistakeSelection=null;mistakeFeedback=null;}
function setMistakeFilter(value){
    if (!['all',...Object.keys(insightSkillNames)].includes(value)) return;
    mistakeFilter=value; mistakeSelection=null; mistakeFeedback=null; renderMistakeNotebook(getMistakeEntries());
}
function renderMistakeNotebook(entries=getMistakeEntries()){
    const root=document.getElementById('studio-mistakes');
    const esc=escapeLearningHtml;
    const filtered=entries.filter(e=>mistakeFilter==='all'||e.type===mistakeFilter);
    const entry=filtered.find(e=>e.key===mistakeSelection)||filtered[0];
    mistakeSelection=entry?.key||null;
    if (mistakeFeedback?.key!==mistakeSelection && !mistakeFeedback?.resolved) mistakeFeedback=null;
    const visible=mistakeFeedback?.resolved ? mistakeFeedback.entry : entry;
    const filters=['all',...Object.keys(insightSkillNames)].map(type=>`<button type="button" class="source-tab ${mistakeFilter===type?'active':''}" aria-pressed="${mistakeFilter===type}" onclick="setMistakeFilter('${type}')"><span>${type==='all'?'All skills':insightSkillNames[type]}</span><span class="source-count">${type==='all'?entries.length:entries.filter(e=>e.type===type).length}</span></button>`).join('');
    const question=visible?`<article class="surface-card mistake-practice"><div class="insight-card-header"><span class="eyebrow">${insightSkillNames[visible.type]}</span><span class="muted">${Math.max(0,Math.floor(Number(visible.record.wrongCount)||0))} incorrect attempts</span></div><p class="muted" data-l10n-preserve>${esc(visible.lesson.topicName)}</p><h2 class="question-prompt" data-l10n-preserve>${esc(visible.q.q)}</h2>${visible.type==='reading'||visible.type==='listening'?`<details class="mistake-context"><summary>Review source passage</summary><div class="reading-body" data-l10n-preserve>${visible.test.paragraphs.map(p=>`<p>${safeTheoryHtml(p)}</p>`).join('')}</div></details>`:''}<div class="mistake-options">${visible.q.options.map((option,index)=>{const checked=mistakeFeedback?.key===visible.key;const cls=checked?(index===mistakeFeedback.chosen?(mistakeFeedback.resolved?'correct':'wrong'):''):'';return `<button type="button" class="option-choice ${cls}" onclick="answerMistake(${index})" ${mistakeFeedback?.resolved?'disabled':''}><span class="opt-key-badge">${String.fromCharCode(65+index)}</span><span data-l10n-preserve>${esc(option)}</span></button>`;}).join('')}</div>${mistakeFeedback?.key===visible.key?`<div class="feedback-note ${mistakeFeedback.resolved?'fb-correct':'fb-wrong'}" style="display:block"><div class="fb-status-title">${studioFeedback.icon(mistakeFeedback.resolved?'success':'error')}${mistakeFeedback.resolved?'Mistake corrected':'Try again'}</div>${mistakeFeedback.resolved?`<p data-l10n-preserve>${esc(visible.q.explain)}</p>`:''}</div>`:''}<div class="quiz-footer"><span class="muted">Practice here does not award XP.</span><button class="btn btn-blue" onclick="nextMistake()">${mistakeFeedback?.resolved?'Continue':'Skip for now'} ${requinIcon('arrow-right')}</button></div></article>`:`<div class="surface-card empty-activity"><h3>No unresolved mistakes</h3><p>Incorrect quiz answers will appear here when you check them.</p><button class="btn btn-primary" onclick="showStudioPage('library')">Choose a lesson</button></div>`;
    root.innerHTML=`<div class="page-intro"><div><p class="eyebrow">PRACTICE</p><h1>Mistake notebook</h1><p>Revisit mistakes from grammar, reading and listening. Repeated mistakes come first.</p></div><span class="date-tag">${entries.length} to practise</span></div><div class="source-tabs insight-filters" role="group" aria-label="Filter by skill">${filters}</div>${question}`;
}
function answerMistake(index){
    if (mistakeFeedback?.resolved) return;
    const entry=getMistakeEntries().find(e=>e.key===mistakeSelection);
    if (!entry || !Number.isInteger(index)||index<0||index>=entry.q.options.length) return;
    const resolved=index===entry.q.answer;
    recordCheckedQuestion(entry.lesson,entry.type,entry.test,entry.index,index);
    mistakeFeedback={key:entry.key,entry,chosen:index,resolved};
    saveLearning(); refreshStudio();
}
function nextMistake(){
    const entries=getMistakeEntries().filter(e=>mistakeFilter==='all'||e.type===mistakeFilter);
    const idx=entries.findIndex(e=>e.key===mistakeSelection);
    mistakeSelection=entries.length?entries[mistakeFeedback?.resolved ? Math.max(0,idx) : (idx+1)%entries.length].key:null;
    mistakeFeedback=null; renderMistakeNotebook(getMistakeEntries());
}
function learningAnalytics(zone=activeZoneCode){
    const rows=learning.history.filter(h=>typeof h?.key==='string'&&h.key.startsWith(zone+':')&&Object.hasOwn(insightSkillNames,h.type)&&Number.isInteger(h.total)&&h.total>0&&Number.isInteger(h.score)&&h.score>=0&&h.score<=h.total);
    return Object.keys(insightSkillNames).map(type=>{
        const tests=rows.filter(h=>h.type===type), correct=tests.reduce((n,h)=>n+h.score,0), total=tests.reduce((n,h)=>n+h.total,0);
        return {type,attempts:tests.length,correct,total,percent:total?Math.round(correct/total*100):null};
    });
}
function setDailyGoal(value){
    const goal=Number(value); if(![5,10,20,30].includes(goal))return;
    learning.dailyGoals[activeZoneCode]=goal; saveLearning(); refreshStudio();
}
function learningSummaryMarkup(){
    const done=dailyQuestionCount(), target=getDailyGoal(), count=getMistakeEntries().length;
    return `<section class="insight-summary"><button class="surface-card insight-tile" onclick="showStudioPage('insights')"><span class="stat-icon stat-teal">${requinIcon('circle-check')}</span><div><h3>Daily question goal</h3><p>${done}/${target} questions checked today</p>${studioProgress(Math.min(100,Math.floor(done/target*100)))}</div>${requinIcon('arrow-right')}</button><button class="surface-card insight-tile" onclick="showStudioPage('mistakes')"><span class="stat-icon stat-amber">${requinIcon('notebook-pen')}</span><div><h3>Mistake notebook</h3><p>${count} to practise</p></div>${requinIcon('arrow-right')}</button></section>`;
}
function renderLearningInsights(entries=getMistakeEntries()){
    const stats=learningAnalytics(), goal=getDailyGoal(), done=dailyQuestionCount();
    const correct=stats.reduce((a,x)=>a+x.correct,0), total=stats.reduce((a,x)=>a+x.total,0);
    const root=document.getElementById('studio-insights');
    root.innerHTML=`<div class="page-intro"><div><p class="eyebrow">LEARNING INSIGHTS</p><h1>Learning insights</h1><p>Understand your practice and set a daily goal.</p></div><span class="date-tag">${getZoneConfig().levelRange}</span></div><section class="surface-card goal-card"><div class="insight-card-header"><h2>Daily question goal</h2><label class="insight-goal-label"><span>Daily target</span><select class="form-select" onchange="setDailyGoal(this.value)">${[5,10,20,30].map(v=>`<option value="${v}" ${goal===v?'selected':''}>${v}</option>`).join('')}</select></label></div><div class="insight-metric">${done}<small> / ${goal}</small></div><p>${done>=goal?'Daily goal reached':'Keep practising'}</p>${studioProgress(Math.min(100,Math.floor(done/goal*100)))}<p class="muted">Unique questions checked today, including mistake practice. Counts start with this update.</p></section><div class="section-heading"><div><h2>Quiz accuracy</h2><p>Based on submitted quiz attempts, including retries. Not a CEFR assessment.</p></div></div><div class="insight-stat-grid">${stats.map(x=>`<article class="surface-card insight-stat"><h3>${insightSkillNames[x.type]}</h3><div class="insight-metric">${x.percent===null?'—':x.percent+'%'}</div>${studioProgress(x.percent??0)}<p>${x.correct}/${x.total} correct answers</p><small class="muted">${x.attempts} submitted attempts</small></article>`).join('')}</div><div class="surface-card insight-total"><div><h3>Overall quiz accuracy</h3><p>${total?Math.round(correct/total*100)+'%':'—'} · ${correct}/${total}</p></div><button class="btn btn-blue" onclick="showStudioPage('mistakes')">Mistake notebook · ${entries.length}</button></div>`;
}
