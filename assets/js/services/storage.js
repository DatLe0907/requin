// Import and restore validated custom lessons. Preserve bundled lessons on deletion.
function getBundledLessons(zoneCode = activeZoneCode) {
    return zoneCode === 'en' ? englishDefaultArchive : frenchDefaultArchive;
}
function isBundledLesson(lesson, zoneCode = activeZoneCode) {
    return getBundledLessons(zoneCode).includes(lesson);
}
function readCustomLessonsStrict(zoneCode) {
    const cfg = getZoneConfig(zoneCode);
    try {
        const raw = localStorage.getItem(cfg.storageKey);
        if (raw === null) return [];
        const list = JSON.parse(raw);
        if (!Array.isArray(list)) throw new Error('Expected an array');
        return list;
    } catch (error) {
        console.warn('Cannot read custom lessons:', error.message);
        throw new Error('Kho bài cũ lỗi định dạng. Hãy sao lưu trước khi ghi mới.');
    }
}
function loadCustomLessonsForZone(zoneCode) {
    const cfg = getZoneConfig(zoneCode);
    cfg.archive.splice(0, cfg.archive.length, ...getBundledLessons(zoneCode));
    let custom;
    try { custom = readCustomLessonsStrict(zoneCode); }
    catch { return; } // Do not modify storage; keep bundled lessons accessible.
    for (const lesson of custom) {
        try { validateLesson(lesson, zoneCode); }
        catch (error) { console.warn('Skipped invalid legacy lesson (original data retained):', error.message); continue; }
        const index = cfg.archive.findIndex(d => d.id === lesson.id);
        if (index >= 0) cfg.archive[index] = lesson; else cfg.archive.push(lesson);
    }
    cfg.archive.sort((a,b)=>a.id.localeCompare(b.id));
}
function saveLessonBatch(zoneCode, lessons) {
    validateLessonBatch(lessons, zoneCode);
    const cfg = getZoneConfig(zoneCode);
    const old = readCustomLessonsStrict(zoneCode);
    const ids = new Set(lessons.map(l=>l.id));
    const next = old.filter(l=>!ids.has(l?.id)).concat(lessons);
    const replaced = lessons.filter(l => cfg.archive.some(existing => existing.id === l.id && contentHash(existing.vocabulary.map(v=>[v.id,v.word,v.meaning])) !== contentHash(l.vocabulary.map(v=>[v.id,v.word,v.meaning]))));
    localStorage.setItem(cfg.storageKey, JSON.stringify(next));
    // Old numeric card IDs cannot be reused for a different vocabulary list.
    for (const lesson of replaced) localStorage.removeItem(`${cfg.learnedPrefix}${lesson.id}`);
    loadCustomLessonsForZone(zoneCode);
    if (zoneCode === activeZoneCode) { syncYearMonthDropdowns(); applyArchiveFilter(); }
}
window.appendDailyLessonToZone = function(zoneCode, lesson) {
    try { saveLessonBatch(zoneCode,[lesson]); return true; }
    catch (error) { console.error('Cannot import lesson:',error); studioFeedback.toast('error','Không thể lưu bài học',error.message); return false; }
};
