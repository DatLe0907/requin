// Simple Leitner-style spaced review, scoped to the currently selected lesson.
const REVIEW_INTERVALS = [1, 3, 7, 14, 30];
let reviewDueOnly = false;
function isReviewDue(lesson, item, now = Date.now()) {
    const entry = learning.reviews[vocabKey(lesson, item)];
    return !entry || entry.due <= now;
}
function scheduleReview(lesson, item, remembered, now = Date.now()) {
    const key = vocabKey(lesson, item);
    const previous = learning.reviews[key];
    // Repeated clicks before a scheduled review do not skip intervals.
    if (remembered && previous?.due > now && previous.stage >= 0) return previous;
    const stage = remembered ? Math.min((previous?.stage ?? -1) + 1, REVIEW_INTERVALS.length - 1) : -1;
    const delay = remembered ? REVIEW_INTERVALS[stage] * 86400000 : 10 * 60000;
    return learning.reviews[key] = { stage, due: now + delay };
}
function reviewLabel(lesson, item) {
    const entry = learning.reviews[vocabKey(lesson, item)];
    if (!entry || entry.due <= Date.now()) return 'Đến hạn ôn';
    return `Ôn lại: ${new Date(entry.due).toLocaleString(globalThis.requinI18n?.locale || 'en', {dateStyle:'short', timeStyle:'short'})}`;
}
function toggleDueReview() { reviewDueOnly = !reviewDueOnly; studioScheduledReview = false; renderVocab(); }
function submitVocabReview(id, remembered) { toggleLearned(id, remembered); }
