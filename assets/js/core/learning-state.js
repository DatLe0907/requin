// Durable, browser-local learning state. Keep the old XP and vocabulary keys compatible.
const LEARNING_KEY = 'requin_learning_v2';
function readStoredJson(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (error) { console.warn('Cannot read', key, error); return fallback; }
}
function readLegacyXp() {
    try { const xp = Number(localStorage.getItem('fr_duo_xp')); return Number.isFinite(xp) && xp >= 0 ? xp : 0; }
    catch { return 0; }
}
const learning = (() => {
    const saved = readStoredJson(LEARNING_KEY, null);
    if (saved && saved.version === 2 && Number.isFinite(saved.xp) && saved.xp >= 0 && Array.isArray(saved.history) && ['awards','attempts','mastery','reviews','speaking'].every(k => saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]))) return saved;
    return { version: 2, xp: readLegacyXp(), awards: {}, attempts: {}, mastery: {}, history: [], reviews: {}, speaking: {} };
})();
function saveLearning() {
    try { localStorage.setItem(LEARNING_KEY, JSON.stringify(learning)); }
    catch (error) { console.warn('Cannot save progress', error); const status = document.getElementById('learningSaveStatus'); if (status) status.textContent = 'Không thể lưu tiến độ trên thiết bị này. Dữ liệu phiên hiện tại có thể mất khi tải lại.'; }
}
function contentHash(value) {
    // Two independent 32-bit accumulators; stable across reloads, not a security hash.
    const text = JSON.stringify(value);
    let a = 2166136261, b = 5381;
    for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; }
    return (a >>> 0).toString(36) + '-' + (b >>> 0).toString(36);
}
function lessonKey(lesson, zone = activeZoneCode) { return `${zone}:${lesson.id}`; }
function vocabKey(lesson, item, zone = activeZoneCode) {
    return `${lessonKey(lesson, zone)}:v:${item.id}:${contentHash([item.word, item.meaning])}`;
}
function testKey(lesson, type, test, zone = activeZoneCode) {
    return `${lessonKey(lesson, zone)}:${type}:${test.id}:${contentHash(test.questions.map(q => [q.q, q.options, q.answer]))}`;
}
function questionKey(lesson, type, test, index, zone = activeZoneCode) { return `${testKey(lesson, type, test, zone)}:${index}`; }
function activeLesson() { return getActiveArchive().find(l => l.id === getSelectedLessonId()); }
function awardOnce(key, amount) {
    if (Object.hasOwn(learning.awards, key)) return 0;
    learning.awards[key] = amount;
    learning.xp += amount;
    saveLearning();
    updateGamifyHeader();
    return amount;
}
function getSavedLearned(lesson, zone = activeZoneCode) {
    const stored = readStoredJson(`${getZoneConfig(zone).learnedPrefix}${lesson.id}`, []);
    const ids = new Set(Array.isArray(stored) ? stored : []);
    return new Set(lesson.vocabulary.filter(v => ids.has(v.id)).map(v => v.id));
}
function lessonTests(lesson,type) { return lesson?.[type === "listening" ? "readingTests" : `${type}Tests`] || []; }
function getLessonProgress(lesson, zone = activeZoneCode) {
    const vocab = { done: getSavedLearned(lesson, zone).size, total: lesson.vocabulary.length };
    const count = type => {
        const tests = lessonTests(lesson,type);
        let done = 0, total = 0;
        for (const test of tests) {
            const key = testKey(lesson, type, test, zone);
            test.questions.forEach((_, i) => { total++; if (learning.mastery[`${key}:${i}`]) done++; });
        }
        return {done, total};
    };
    const grammar = count('grammar'), reading = count('reading'), listening = count('listening');
    const done = vocab.done + grammar.done + reading.done, total = vocab.total + grammar.total + reading.total;
    return { vocab, grammar, reading, listening, done, total, percent: total ? Math.floor(100 * done / total) : 0 };
}
function updateLessonProgress() {
    const lesson = activeLesson(); if (!lesson) return;
    const p = getLessonProgress(lesson);
    const el = document.getElementById('progressCounter');
    if (el) el.textContent = `${p.done}/${p.total} mục (${p.percent}%)`;
    const fill = document.getElementById('lessonProgressFill'); if (fill) fill.style.width = `${p.percent}%`;
    const summary = document.getElementById('learningBreakdown');
    if (summary) summary.textContent = `Từ vựng ${p.vocab.done}/${p.vocab.total} · Ngữ pháp ${p.grammar.done}/${p.grammar.total} · Đọc hiểu ${p.reading.done}/${p.reading.total}`;
    renderLearningHistory();
    if (typeof refreshStudio === 'function') refreshStudio();
}
function refreshLearningProgress() { updateLessonProgress(); applyArchiveFilter(); }
function recordQuizResult(lesson, type, test, score, total, xp) {
    learning.history.push({ key: lessonKey(lesson), type, title: test.title, score, total, xp, date: new Date().toISOString() });
    if (learning.history.length > 500) learning.history.splice(0, learning.history.length - 500);
}
function renderLearningHistory() {
    const lesson = activeLesson(); const list = document.getElementById('learningHistory'); if (!lesson || !list) return;
    const key = lessonKey(lesson);
    const history = learning.history.filter(x => x.key === key).slice(-12).reverse();
    const practiced = Object.values(learning.speaking[key] || {});
    const speakingInfo = document.getElementById('speakingProgress');
    if (speakingInfo) speakingInfo.textContent = `Tập nói (riêng): ${practiced.length} mục đã luyện, ${practiced.filter(Boolean).length} mục nhận dạng khớp mẫu.`;
    list.replaceChildren();
    for (const row of history) {
        const li = document.createElement('li');
        li.textContent = `${new Date(row.date).toLocaleString(globalThis.requinI18n?.locale || 'en')} — ${row.type === 'grammar' ? 'Ngữ pháp' : row.type === 'listening' ? 'Listening' : 'Đọc hiểu'}: ${row.title} — ${row.score}/${row.total} · +${row.xp} XP`;
        list.append(li);
    }
    if (!history.length) { const li = document.createElement('li'); li.textContent = 'Chưa có bài đã chấm điểm.'; list.append(li); }
}
function recordSpeakingPractice(item, matched) {
    const lesson = activeLesson(); if (!lesson) return;
    const key = lessonKey(lesson); const id = contentHash([item.type, item.text]);
    const entries = learning.speaking[key] ||= {};
    entries[id] = Boolean(entries[id] || matched);
    saveLearning(); renderLearningHistory();
}
function escapeLearningHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function safeTheoryHtml(value) {
    return escapeLearningHtml(value).replace(/&lt;(\/?(?:b|strong|em|i|br)\s*\/?\s*)&gt;/gi, '<$1>');
}
