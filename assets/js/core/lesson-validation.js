// Validate shape at the import boundary; preserve content and reject ambiguous keys.
function validLessonDate(id) {
    if (typeof id !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(id)) return false;
    const date = new Date(id+'T00:00:00Z');
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0,10) === id;
}
function validateLesson(lesson, zone) {
    const fail = message => { throw new Error(`${lesson?.id || 'Bài học'}: ${message}`); };
    const text = (value, label, empty = false, max = 20000) => {
        if (typeof value !== 'string' || (!empty && !value.trim()) || value.length > max) fail(`${label} không hợp lệ.`);
    };
    const array = (value, label, min = 1, max = 500) => {
        if (!Array.isArray(value) || value.length < min || value.length > max) fail(`${label} phải có ${min}–${max} mục.`);
    };
    if (!lesson || typeof lesson !== 'object' || Array.isArray(lesson) || !validLessonDate(lesson.id)) fail('ID/ngày học phải đúng YYYY-MM-DD.');
    if (!['fr','en'].includes(zone)) fail('Khu ngôn ngữ không hợp lệ.');
    if (lesson.year !== lesson.id.slice(0,4) || lesson.month !== lesson.id.slice(5,7)) fail('Năm/tháng không khớp ngày học.');
    for (const key of ['monthLabel','dateLabel','dayCode','topicName']) text(lesson[key], key, false, 1000);
    if (!['work-society','environment-city','culture-travel'].includes(lesson.topicKey)) fail('Nhóm chủ đề không hợp lệ.');
    if (lesson.studyLanguage !== undefined && lesson.studyLanguage !== null && lesson.studyLanguage !== zone) fail('Khu ngôn ngữ không hợp lệ.');
    if (lesson.cefrLevel !== undefined && lesson.cefrLevel !== null) text(lesson.cefrLevel, 'CEFR', false, 2);
    const level = getLessonLevel(lesson, zone);
    if (level === 'all' || !getZoneConfig(zone).levels.includes(level)) fail(`CEFR ${level} không thuộc khu ngôn ngữ đã chọn.`);
    for (const field of ['forceUnlocked','locked']) if (lesson[field] !== undefined && typeof lesson[field] !== 'boolean') fail(`${field} phải là true/false.`);
    array(lesson.vocabulary, 'Từ vựng');
    const ids = new Set();
    lesson.vocabulary.forEach((v,i) => {
        if (!v || !Number.isSafeInteger(v.id) || v.id <= 0 || ids.has(v.id)) fail(`ID từ vựng ${i+1} không hợp lệ hoặc trùng.`);
        ids.add(v.id);
        for (const k of ['word','meaning','pos','level','phonetic']) text(v[k], `Từ ${i+1}: ${k}`, k === 'phonetic');
        for (const k of ['exampleFr','exampleEn','example','exampleVi']) if (v[k] !== undefined) text(v[k], k, true);
    });
    for (const type of ['grammar','reading']) {
        const tests = lesson[`${type}Tests`]; array(tests, type, 1, 50);
        const testIds = new Set();
        for (const [i,t] of tests.entries()) {
            if (!t || typeof t !== 'object') fail(`Đề ${type} ${i+1} không hợp lệ.`);
            for (const field of ['id','shortLabel','title']) text(t[field], `${type} ${field}`, false, 1000);
            if (testIds.has(t.id)) fail(`ID đề ${type} bị trùng.`);
            testIds.add(t.id);
            if (type === 'grammar') for (const k of ['level','theoryTitle','theoryRule','theoryFormula']) text(t[k], k);
            else {
                for (const k of ['type','passageTitle']) text(t[k], k);
                array(t.paragraphs, 'Đoạn đọc', 1, 100); t.paragraphs.forEach(x=>text(x,'Đoạn đọc'));
                array(t.glossary, 'Chú giải', 0, 500); t.glossary.forEach(x=>text(x,'Chú giải'));
            }
            array(t.questions, `Câu hỏi ${type}`, 1, 200);
            t.questions.forEach((q,n) => {
                if (!q || typeof q !== 'object') fail(`Câu ${n+1} không hợp lệ.`);
                text(q.q, `Câu ${n+1}`); text(q.explain, `Giải thích câu ${n+1}`);
                if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some(x=>typeof x!=='string' || !x.trim() || x.length > 20000 || /^(?:—|Option [A-D])$/.test(x.trim()))) fail(`Câu ${n+1} phải có đủ bốn phương án thật.`);
                if (new Set(q.options.map(x=>x.trim().normalize('NFC'))).size !== 4) fail(`Câu ${n+1} có phương án trùng.`);
                if (!Number.isInteger(q.answer) || q.answer<0 || q.answer>=4) fail(`Câu ${n+1} thiếu đáp án hợp lệ (0–3).`);
            });
        }
    }
    if (lesson.speakingPrompts !== undefined) {
        array(lesson.speakingPrompts, 'Tập nói', 0, 500);
        for (const p of lesson.speakingPrompts) {
            if (!p || !['word','sentence'].includes(p.type)) fail('Loại mục tập nói không hợp lệ.');
            text(p.text,'Mục tập nói',false,250); for (const k of ['ipa','tip']) if(p[k]!==undefined) text(p[k],k,true,2000);
        }
    }
    return lesson;
}
function validateLessonBatch(list, zone) {
    if (!Array.isArray(list) || !list.length || list.length > 365) throw new Error('File JSON cần danh sách 1–365 bài học.');
    const ids = new Set();
    for (const lesson of list) { validateLesson(lesson, zone); if (ids.has(lesson.id)) throw new Error(`Trùng ngày bài học: ${lesson.id}.`); ids.add(lesson.id); }
    return list;
}
