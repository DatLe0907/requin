    // =========================================================================
    // CẤU HÌNH 2 KHU NGÔN NGỮ ĐỘC LẬP (TIẾNG PHÁP A2-B1 & TIẾNG ANH B1-C2)
    // =========================================================================
    const FLAG_SVGS = {
        fr: `<svg viewBox="0 0 3 2" width="100%" height="100%"><rect width="1" height="2" x="0" fill="#002395"/><rect width="1" height="2" x="1" fill="#ffffff"/><rect width="1" height="2" x="2" fill="#ED2939"/></svg>`,
        en: `<svg viewBox="0 0 60 30" width="100%" height="100%"><rect width="60" height="30" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#ffffff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" stroke-width="3.6"/><path d="M30,0 v30 M0,15 h60" stroke="#ffffff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></svg>`
    };
    function renderFlag(code, cls = 'svg-flag-pill') {
        return `<span class="svg-flag ${cls}">${FLAG_SVGS[code] || FLAG_SVGS.fr}</span>`;
    }

    const LANGUAGE_ZONES = {
        fr: {
            code: 'fr',
            name: 'Khu Tiếng Pháp',
            flag: '🇫🇷',
            levelRange: 'A2 – B1',
            cefrBadge: 'CEFR A2–B1',
            levels: ['all', 'A2', 'B1'],
            defaultLevel: 'all',
            subtitle: 'Lộ trình Tiếng Pháp chuẩn CEFR A2 – B1 • Luyện Từ vựng, Ngữ pháp & Đọc hiểu',
            sidebarSub: 'Trọn bộ 15 ngày (A2–B1) & Gói tổng hợp',
            footerNote: '<strong>Cập nhật tự động 06:00 (UTC+7):</strong><br>Khu Tiếng Pháp (<strong>A2–B1</strong>) & Import Word.',
            uploadBtnText: '📤 Import bài Tiếng Pháp (.docx)',
            storageKey: 'atelier_fr_custom_days_v1',
            learnedPrefix: 'fr_learned_',
            speechLangPrefix: 'fr',
            defaultSpeechLang: 'fr-FR',
            preferredVoices: /Google|Microsoft|Natural|Denise|Henri|Thomas|Amelie|Audrey/i,
            archive: [...frenchDefaultArchive]
        },
        en: {
            code: 'en',
            name: 'Khu Tiếng Anh',
            flag: '🇬🇧',
            levelRange: 'B1 – C2',
            cefrBadge: 'CEFR B1–C2',
            levels: ['all', 'B1', 'B2', 'C1', 'C2'],
            defaultLevel: 'all',
            subtitle: 'Lộ trình Tiếng Anh nâng cao chuẩn CEFR B1 – C2 • Vocabulary, Grammar & Reading',
            sidebarSub: 'Starter lessons at every level: B1 · B2 · C1 · C2',
            footerNote: '<strong>Khu Tiếng Anh (B1 → C2):</strong><br>Start with Requin courses or import your own lesson.',
            uploadBtnText: '📤 Import bài Tiếng Anh (.docx)',
            storageKey: 'atelier_en_custom_days_v1',
            learnedPrefix: 'en_learned_',
            speechLangPrefix: 'en',
            defaultSpeechLang: 'en-US',
            preferredVoices: /Google|Microsoft|Natural|Jenny|Guy|Aria|Sonia|Ryan|Daniel|Samantha/i,
            archive: [...englishDefaultArchive]
        }
    };

