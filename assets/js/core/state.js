    let activeZoneCode = 'fr';
    let selectedCefrLevel = 'all';
    const zoneSelectedLessonMap = {
        fr: '2026-11-01',
        en: null
    };

    let currentVocab = [];
    let learnedSet = new Set();
    let hideMeanings = false;
    let activeGrammarIdx = 0;
    let activeReadingIdx = 0;
    let activeListeningIdx = 0;
    const quizModes = { grammar: false, reading: false, listening: false };

    function getZoneConfig(code = activeZoneCode) {
        return LANGUAGE_ZONES[code] || LANGUAGE_ZONES.fr;
    }

    function getActiveArchive() {
        return getZoneConfig().archive;
    }

    function getSelectedLessonId() {
        return zoneSelectedLessonMap[activeZoneCode];
    }

    function setSelectedLessonId(id) {
        zoneSelectedLessonMap[activeZoneCode] = id;
    }

