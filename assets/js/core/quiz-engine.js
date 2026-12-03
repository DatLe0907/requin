// The attempt is independent of the DOM. Answers are canonical option indexes.
const QUIZ_TYPES = { grammar: { prefix: 'g', xp: 10 }, reading: { prefix: 'r', xp: 15 }, listening: { prefix: 'l', xp: 10 } };
function shuffleArray(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
    return result;
}
function hasOptionReferences(question) {
    // Do not shuffle options that explicitly depend on option labels/order.
    const text = [question.q, ...question.options, question.explain].join(' ');
    return /(?:đáp án|phương án|lựa chọn|option|answer|choice|réponse|choix)\s*(?:[:=]\s*)?[A-D]\b|\b[A-D]\s*(?:và|and|et|ou|or|&|\+)\s*[A-D]\b|all of the above|none of the above|tất cả (?:các )?(?:ý|đáp án|phương án) trên|aucune des réponses|toutes les réponses/i.test(text);
}
function newQuizAttempt(test) {
    let slots = [];
    return { chosen: {}, checked: {}, order: test.questions.map(q => {
        const indexes = q.options.map((_, i) => i);
        if (hasOptionReferences(q)) return indexes;
        if (indexes.length !== 4) return shuffleArray(indexes);
        if (!slots.length) slots = shuffleArray([0,1,2,3]);
        const order = shuffleArray(indexes.filter(i=>i!==q.answer));
        order.splice(slots.pop(),0,q.answer);
        return order;
    }), step: 0, submitted: false, score: 0, xp: 0 };
}
function isValidQuizAttempt(attempt, test) {
    const total = test.questions.length;
    const map = value => value && typeof value === 'object' && !Array.isArray(value);
    const validIndex = (key) => /^(0|[1-9]\d*)$/.test(key) && Number(key) < total;
    if (!map(attempt) || !map(attempt.chosen) || !map(attempt.checked) ||
        !Array.isArray(attempt.order) || attempt.order.length !== total ||
        !Number.isInteger(attempt.step) || attempt.step < 0 || attempt.step >= total ||
        typeof attempt.submitted !== 'boolean' || !Number.isInteger(attempt.score) ||
        attempt.score < 0 || attempt.score > total || !Number.isFinite(attempt.xp) || attempt.xp < 0) return false;
    for (const [key, answer] of Object.entries(attempt.chosen)) {
        if (!validIndex(key) || !Number.isInteger(answer) || answer < 0 || answer >= test.questions[Number(key)].options.length) return false;
    }
    for (const [key, checked] of Object.entries(attempt.checked)) {
        if (!validIndex(key) || typeof checked !== 'boolean' || (checked && !Object.hasOwn(attempt.chosen, key))) return false;
    }
    if (attempt.submitted && test.questions.some((_, i) => !Object.hasOwn(attempt.chosen, i) || attempt.checked[i] !== true)) return false;
    return attempt.order.every((order, i) => {
        const n = test.questions[i].options.length;
        return Array.isArray(order) && order.length === n && new Set(order).size === n && order.every(j => Number.isInteger(j) && j >= 0 && j < n);
    });
}
function quizContext(type, idx) {
    const lesson = activeLesson(); const test = lessonTests(lesson,type)[idx];
    if (!test) return null;
    const key = testKey(lesson, type, test);
    let attempt = learning.attempts[key];
    if (!isValidQuizAttempt(attempt, test)) {
        if (attempt !== undefined) console.warn('Reset invalid quiz attempt:', key);
        attempt = learning.attempts[key] = newQuizAttempt(test);
        saveLearning();
    }
    return { lesson, test, key, attempt, ...QUIZ_TYPES[type], type, idx };
}
function quizStepModeFor(type) { return quizModes[type]; }
function setQuizStepMode(isStep, type) {
    quizModes[type] = Boolean(isStep);
    renderQuizTest(type, type === 'grammar' ? activeGrammarIdx : type === 'listening' ? activeListeningIdx : activeReadingIdx);
}
function renderQuizTest(type, idx) { if (type === 'grammar') renderGrammarTest(idx); else if(type === 'listening') renderListeningTest(idx); else renderReadingTest(idx); }
function quizProgressMarkup(ctx) {
    const {prefix:p, idx, test, attempt, type} = ctx;
    const total = test.questions.length;
    const count = Object.keys(attempt.chosen).length;
    return `<div class="quiz-progress-header"><div class="quiz-mini-track"><div class="quiz-mini-fill" id="${p}-mini-fill-${idx}" style="width:${Math.round(count/total*100)}%"></div></div><span class="quiz-step-counter" id="${p}-step-badge-${idx}">${quizStepModeFor(type) ? `Câu ${attempt.step+1}/${total} · ` : ''}${count}/${total} đã chọn</span></div>`;
}
function renderQuizQuestions(ctx) {
    const {prefix:p, idx, test, attempt, type} = ctx;
    return test.questions.map((q, qi) => {
        const chosen = attempt.chosen[qi], checked = Boolean(attempt.checked[qi]);
        const opts = attempt.order[qi].map((oi, position) => {
            const cls = checked ? (oi === q.answer ? 'correct' : oi === chosen ? 'wrong' : '') : oi === chosen ? 'selected' : '';
            return `<label class="option-choice ${cls}" id="${p}opt-${idx}-${qi}-${oi}"><input type="radio" name="${p}-${idx}-${qi}" value="${oi}" ${oi === chosen ? 'checked' : ''} ${checked || attempt.submitted ? 'disabled' : ''} onchange="chooseQuizAnswer('${type}',${idx},${qi},${oi})"><span class="opt-key-badge">${String.fromCharCode(65+position)}</span><span>${escapeLearningHtml(q.options[oi])}</span></label>`;
        }).join('');
        const feedback = checked ? quizFeedback(q, chosen, attempt.order[qi]) : '';
        return `<div class="question-item ${quizStepModeFor(type) && qi !== attempt.step ? 'step-hidden' : ''}" id="${p}qitem-${idx}-${qi}"><div class="question-prompt">${escapeLearningHtml(q.q)}</div><div class="options-wrap ${type !== 'grammar' ? 'vertical' : ''}">${opts}</div><div class="feedback-note ${checked ? (chosen === q.answer ? 'fb-correct' : 'fb-wrong') : ''}" id="${p}exp-${idx}-${qi}" ${checked ? 'style="display:block"' : ''}>${feedback}</div></div>`;
    }).join('');
}
function quizFeedback(q, chosen, order) {
    const label = String.fromCharCode(65 + order.indexOf(q.answer));
    return `<div class="fb-status-title">${studioFeedback.icon(chosen === q.answer ? 'success':'error')}${chosen === q.answer ? 'Chính xác!' : 'Chưa chính xác'}</div><div><strong>Đáp án: ${label}. ${escapeLearningHtml(q.options[q.answer])}</strong></div><div data-l10n-preserve>${escapeLearningHtml(q.explain)}</div>`;
}
function quizFooter(ctx) {
    const {prefix:p, idx, test, attempt, type} = ctx;
    const t = `'${type}',${idx}`; const total = test.questions.length;
    const retry = `<button type="button" class="btn btn-blue" onclick="retryQuiz(${t})">Làm lại đề</button>`;
    let html = '<div class="quiz-footer">';
    if (quizStepModeFor(type)) {
        html += `<button type="button" class="btn" onclick="stepQuiz(${t},-1)" ${attempt.step===0?'disabled':''}>${requinIcon('arrow-left')} Câu trước</button><div style="display:flex;gap:8px;flex-wrap:wrap;">`;
        if (!attempt.submitted) html += `<button type="button" class="btn btn-blue" onclick="checkQuizAnswer(${t},${attempt.step})" ${attempt.checked[attempt.step]?'disabled':''}>Kiểm tra câu này</button>`;
        if (attempt.step < total-1) html += `<button type="button" class="btn btn-primary" onclick="stepQuiz(${t},1)">Tiếp tục ${requinIcon('arrow-right')}</button>`;
        else if (!attempt.submitted) html += `<button type="button" class="btn btn-primary" onclick="gradeQuiz(${t})">Hoàn thành đề</button>`;
        html += '</div>';
    } else if (!attempt.submitted) html += `<span class="score-badge">Chọn đủ đáp án và bấm chấm điểm</span><button type="button" class="btn btn-primary" onclick="gradeQuiz(${t})">Chấm điểm</button>`;
    if (!attempt.submitted && (Object.keys(attempt.chosen).length || Object.keys(attempt.checked).length)) html += retry;
    html += '</div>';
    if (attempt.submitted) html += `<div class="duo-result-banner show" id="${p}result-${idx}"><div><strong>Kết quả: ${attempt.score}/${total} câu đúng</strong><div>XP mới trong lượt: +${attempt.xp} XP. Câu đã nhận thưởng không cộng lại.</div></div>${retry}</div>`;
    return html;
}
function renderQuizBody(type, idx, title) {
    const ctx = quizContext(type, idx); if (!ctx) return '';
    return quizProgressMarkup(ctx) + `<div class="card-heading">${escapeLearningHtml(title)}</div>` + renderQuizQuestions(ctx) + quizFooter(ctx);
}
function chooseQuizAnswer(type, idx, qi, oi) {
    const ctx = quizContext(type, idx); if (!ctx) return;
    const {attempt, test} = ctx;
    if (attempt.submitted || attempt.checked[qi] || !Number.isInteger(oi) || oi < 0 || oi >= (test.questions[qi]?.options.length || 0)) return;
    attempt.chosen[qi] = oi; saveLearning();
    // Updating only the quiz prevents restarting reading audio while selecting options.
    refreshQuizBody(ctx);
}
function refreshQuizBody(ctx) {
    const title = ctx.type === 'grammar' ? ctx.test.title : `Câu hỏi — ${ctx.test.title}`;
    document.getElementById(`${ctx.type}QuizCard`).innerHTML = renderQuizBody(ctx.type, ctx.idx, title);
}
function stepQuiz(type, idx, delta) {
    const ctx = quizContext(type, idx); if (!ctx) return;
    const next = ctx.attempt.step + delta;
    if (next < 0 || next >= ctx.test.questions.length) return;
    ctx.attempt.step = next; saveLearning(); refreshQuizBody(ctx);
}
function checkQuizQuestion(ctx, qi) {
    const {attempt, lesson, type, test, xp} = ctx;
    if (attempt.checked[qi] || !Object.hasOwn(attempt.chosen, qi)) return;
    attempt.checked[qi] = true;
    recordCheckedQuestion(lesson,type,test,qi,attempt.chosen[qi]);
    if (attempt.chosen[qi] === test.questions[qi].answer) {
        const key = questionKey(lesson, type, test, qi);
        learning.mastery[key] = true;
        // Record the award and the attempt's XP together before persisting.
        if (!Object.hasOwn(learning.awards, key)) { learning.awards[key] = xp; learning.xp += xp; attempt.xp += xp; }
    }
}
function checkQuizAnswer(type, idx, qi) {
    const ctx = quizContext(type, idx); if (!ctx || ctx.attempt.submitted) return;
    if (!Object.hasOwn(ctx.attempt.chosen, qi)) { studioFeedback.toast('warning','Chưa chọn đáp án','Chọn một phương án trước khi kiểm tra.'); return; }
    checkQuizQuestion(ctx, qi); saveLearning(); updateGamifyHeader(); refreshQuizBody(ctx); refreshLearningProgress();
}
function gradeQuiz(type, idx) {
    const ctx = quizContext(type, idx); if (!ctx || ctx.attempt.submitted) return;
    const {attempt, test, lesson} = ctx;
    const missing = test.questions.findIndex((_, i) => !Object.hasOwn(attempt.chosen, i));
    if (missing >= 0) { if (quizStepModeFor(type)) { attempt.step = missing; saveLearning(); refreshQuizBody(ctx); } studioFeedback.toast('warning','Bài làm chưa hoàn thành',`Câu ${missing+1} chưa có đáp án. Hãy hoàn thành tất cả các câu.`); return; }
    test.questions.forEach((_, i) => checkQuizQuestion(ctx, i));
    attempt.score = test.questions.filter((q, i) => attempt.chosen[i] === q.answer).length;
    attempt.submitted = true;
    recordQuizResult(lesson, type, test, attempt.score, test.questions.length, attempt.xp);
    saveLearning(); updateGamifyHeader(); refreshQuizBody(ctx); refreshLearningProgress();
}
function retryQuiz(type, idx) {
    const ctx = quizContext(type, idx); if (!ctx) return;
    const restart=()=>{ if(quizContext(type,idx)?.key!==ctx.key)return; learning.attempts[ctx.key] = newQuizAttempt(ctx.test); saveLearning(); refreshQuizBody(quizContext(type, idx)); };
    if(ctx.attempt.submitted)restart();
    else studioFeedback.confirm({title:'Bắt đầu lượt làm mới?',message:'Các đáp án của lượt đang làm sẽ được xóa. XP và tiến độ đã ghi nhận vẫn được giữ.',action:'Làm lại đề',danger:true}).then(ok=>{if(ok)restart();});
}
