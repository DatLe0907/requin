    // =========================================================================
    // CƠ CHẾ TỰ MỞ KHOÁ THEO NGÀY (MỐC UTC+7, 06:00 GIỜ HÀ NỘI)
    // =========================================================================
    function isLessonUnlocked(lesson) {
        if (!lesson) return false;
        if (lesson.forceUnlocked === true) return true;
        const [y, m, d] = String(lesson.id).split('-').map(Number);
        if (!y || !m || !d) return !lesson.locked;
        const unlockUtcMs = Date.UTC(y, m - 1, d, 6 - 7, 0, 0);
        return Date.now() >= unlockUtcMs;
    }

    function getUnlockTimeText(lesson) {
        const [y, m, d] = String(lesson.id).split('-');
        return `06:00 (${d}/${m}/${y} • UTC+7)`;
    }

    function getLessonLevel(lesson, zone = activeZoneCode) {
        if (!lesson) return '';
        if (typeof lesson.cefrLevel === 'string' && lesson.cefrLevel.trim()) return lesson.cefrLevel.trim().toUpperCase();
        const m = String(lesson.dayCode || '').match(/\b(A1|A2|B1|B2|C1|C2)\b/i);
        if (m) return m[1].toUpperCase();
        if (Array.isArray(lesson.vocabulary) && lesson.vocabulary[0] && lesson.vocabulary[0].level) {
            return String(lesson.vocabulary[0].level).toUpperCase();
        }
        return zone === 'en' ? 'B1' : 'A2';
    }

