    // =========================================================================
    // KHỞI TẠO & CHUYỂN ĐỔI KHU NGÔN NGỮ (PHÁP <-> ANH)
    // =========================================================================
    function initApp() {
        loadCustomLessonsForZone('fr');
        loadCustomLessonsForZone('en');
        recordDailyStreak();
        updateGamifyHeader();
        switchLanguageZone('fr', true);
    }

    function switchLanguageZone(zoneCode, isInitial = false) {
        speaking.cancel();
        stopReadingAudio(true);
        stopListeningAudio();
        activeZoneCode = (zoneCode === 'en') ? 'en' : 'fr';
        const cfg = getZoneConfig();
        selectedCefrLevel = 'all';
        librarySource = 'all';

        // Update Body Theme Class
        document.body.classList.remove('zone-fr', 'zone-en');
        document.body.classList.add(`zone-${activeZoneCode}`);

        // Update Left Rail & Mobile Switchers
        const railFr = document.getElementById('railBtnFr');
        const railEn = document.getElementById('railBtnEn');
        if (railFr) railFr.className = `zone-rail-btn ${activeZoneCode === 'fr' ? 'active-fr' : ''}`;
        if (railEn) railEn.className = `zone-rail-btn ${activeZoneCode === 'en' ? 'active-en' : ''}`;

        const mobFr = document.getElementById('mobBtnFr');
        const mobEn = document.getElementById('mobBtnEn');
        if (mobFr) mobFr.className = `btn ${activeZoneCode === 'fr' ? 'btn-blue' : ''}`;
        if (mobEn) mobEn.className = `btn ${activeZoneCode === 'en' ? 'btn-blue' : ''}`;

        // Update Header & Sidebar Labels
        document.getElementById('zonePillBadge').innerHTML = `${renderFlag(activeZoneCode, 'svg-flag-pill')} <span>${cfg.name}</span>`;
        document.getElementById('zoneSubSubtitle').textContent = cfg.subtitle;
        document.getElementById('topCefrBadge').textContent = cfg.cefrBadge;

        document.getElementById('sidebarZoneTitle').innerHTML = `${renderFlag(activeZoneCode, 'svg-flag-banner')} <span>${cfg.name}</span>`;
        document.getElementById('sidebarZoneSub').textContent = cfg.sidebarSub;
        document.getElementById('sidebarZoneLevelRange').textContent = cfg.levelRange;
        document.getElementById('sidebarFooterNote').innerHTML = cfg.footerNote;
        document.getElementById('btnOpenUploadModal').title = cfg.uploadBtnText;
        railFr?.setAttribute('aria-pressed', String(activeZoneCode === 'fr'));
        railEn?.setAttribute('aria-pressed', String(activeZoneCode === 'en'));

        // Render CEFR Level Filter Pills (A2-B1 for French, B1-B2-C1-C2 for English)
        renderCefrLevelBar();
        syncYearMonthDropdowns();

        // Pick default lesson for this zone
        const archive = getActiveArchive();
        const unlocked = archive.filter(isLessonUnlocked);
        let targetId = getSelectedLessonId();
        if (!targetId || !archive.some(x => x.id === targetId && isLessonUnlocked(x))) {
            targetId = unlocked.length > 0 ? unlocked[0].id : null;
            setSelectedLessonId(targetId);
        }

        applyArchiveFilter();

        if (targetId) {
            loadLesson(targetId, false);
        } else {
            renderEmptyZoneWorkspace();
        }
        showStudioPage('dashboard');
    }

    function renderCefrLevelBar() {
        const cfg = getZoneConfig();
        const bar = document.getElementById('cefrLevelBar');
        if (!bar) return;
        bar.innerHTML = cfg.levels.map(lvl => {
            const label = lvl === 'all' ? `Tất cả (${cfg.levelRange})` : lvl;
            return `<button type="button" class="cefr-pill-btn ${selectedCefrLevel === lvl ? 'active' : ''}" onclick="setCefrLevelFilter('${lvl}')">${label}</button>`;
        }).join('');
    }

    function setCefrLevelFilter(lvl) {
        selectedCefrLevel = lvl;
        renderCefrLevelBar();
        applyArchiveFilter();
    }

    function syncYearMonthDropdowns() {
        const archive = getActiveArchive();
        const yearSel = document.getElementById('filterYear');
        const monthSel = document.getElementById('filterMonth');
        if (!yearSel || !monthSel) return;

        const years = Array.from(new Set(['2026', ...archive.map(x => x.year)])).sort();
        yearSel.innerHTML = `<option value="all" selected>Tất cả năm</option>` + years.map(y => `<option value="${y}">Năm ${y}</option>`).join('');

        const months = Array.from(new Set(archive.map(x => x.month))).sort();
        if (months.length === 0) {
            monthSel.innerHTML = `<option value="all" selected>Tất cả tháng</option>`;
        } else {
            const defaultMonth = 'all';
            monthSel.innerHTML = `<option value="all" ${defaultMonth === 'all' ? 'selected' : ''}>Tất cả tháng</option>` +
                months.map(m => `<option value="${m}" ${m === defaultMonth ? 'selected' : ''}>Tháng ${m}</option>`).join('');
        }
    }

    function renderEmptyZoneWorkspace() {
        const cfg = getZoneConfig();
        document.getElementById('lessonBannerCard').style.display = 'none';
        document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');

        document.getElementById('navVocabCount').innerText = '0';
        document.getElementById('navGrammarCount').innerText = '0 đề';
        document.getElementById('navReadingCount').innerText = '0 đề';
        document.getElementById('navListeningCount').innerText = '0';

        const emptyEl = document.getElementById('emptyZoneState');
        emptyEl.style.display = 'block';
        document.querySelector('.lesson-skill-nav').hidden = true;
        emptyEl.innerHTML = `<div class="empty-zone-card surface-card"><p class="eyebrow">${cfg.levelRange}</p><h2>Chưa có bài học mở khóa</h2><p>${cfg.name} đã sẵn sàng. Hãy nhập tài liệu Word hoặc xem bài học trong kho.</p><button class="btn btn-primary" onclick="openDocxUploadModal()">Nhập bài học</button> <button class="btn" onclick="showStudioPage('library')">Kho bài học</button></div>`;
    }

