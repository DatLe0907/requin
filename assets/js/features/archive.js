    function toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('open');
        document.getElementById('sidebarBackdrop').classList.toggle('open');
        document.getElementById('menuToggle').setAttribute('aria-expanded',String(document.getElementById('sidebar').classList.contains('open')));
    }

    let librarySource = 'all';
    function setLibrarySource(source) {
        if (!['all','bundled','personal'].includes(source)) return;
        librarySource = source;
        applyArchiveFilter();
    }
    function openLibrarySource(source) {
        document.getElementById('filterSearch').value = '';
        document.getElementById('filterYear').value = 'all';
        document.getElementById('filterMonth').value = 'all';
        document.getElementById('filterTopic').value = 'all';
        selectedCefrLevel = 'all';
        renderCefrLevelBar();
        librarySource = source;
        showStudioPage('library');
    }
    function applyArchiveFilter() {
        const cfg = getZoneConfig();
        const archive = getActiveArchive();
        const yearVal = document.getElementById('filterYear').value;
        const monthVal = document.getElementById('filterMonth').value;
        const topicVal = document.getElementById('filterTopic').value;
        const searchVal = (document.getElementById('filterSearch')?.value || '').trim().toLowerCase();

        const bundled = archive.filter(item => isBundledLesson(item));
        const counts = {all:archive.length,bundled:bundled.length,personal:archive.length-bundled.length};
        document.querySelectorAll('[data-library-source]').forEach(btn=>{
            const key=btn.dataset.librarySource;
            btn.classList.toggle('active',key===librarySource);
            btn.setAttribute('aria-pressed',String(key===librarySource));
            btn.querySelector('.source-count').textContent=counts[key];
        });
        const scope = archive.filter(item => librarySource === 'all' || (librarySource === 'bundled') === isBundledLesson(item));
        const filtered = scope.filter(item => {
            const itemLvl = getLessonLevel(item);
            const matchLevel = (selectedCefrLevel === 'all' || itemLvl === selectedCefrLevel || String(item.dayCode).toUpperCase().includes(selectedCefrLevel));
            const matchYear = (yearVal === 'all' || item.year === yearVal);
            const matchMonth = (monthVal === 'all' || item.month === monthVal);
            const matchTopic = (topicVal === 'all' || item.topicKey === topicVal);
            const matchSearch = !searchVal ||
                item.dayCode.toLowerCase().includes(searchVal) ||
                item.dateLabel.toLowerCase().includes(searchVal) ||
                item.topicName.toLowerCase().includes(searchVal);
            return matchLevel && matchYear && matchMonth && matchTopic && matchSearch;
        });

        const treeEl = document.getElementById('archiveTree');
        document.getElementById('libraryResultCount').textContent = `${filtered.length} / ${scope.length} bài`;
        refreshStudio();
        if (filtered.length === 0) {
            if (!scope.length && librarySource === 'personal') {
                treeEl.innerHTML = `<div class="surface-card library-empty"><span class="library-source-icon">${requinIcon('folder-open')}</span><h3>No personal lessons yet</h3><p>Download a Word template or import your own lesson. You can always study the Requin courses without uploading anything.</p><button class="btn btn-primary" onclick="openDocxUploadModal()">${requinIcon('upload')} Import Word file</button><button class="btn" onclick="setLibrarySource('bundled')">Browse Requin courses</button></div>`;
                return;
            }
            const emptyMsg = archive.length === 0
                ? `${renderFlag(activeZoneCode, 'svg-flag-pill')} <strong>${cfg.name} (${cfg.levelRange})</strong> hiện chưa có bài học nào.<br><span style="font-size:12px;font-weight:600;">Hãy bấm nút <strong>Import bài học (.docx)</strong> bên dưới để thêm bài mới!</span>`
                : `Không tìm thấy bài học phù hợp với bộ lọc hiện tại.`;
            treeEl.innerHTML = `<div style="font-size:13px; color:#64748b; padding:18px 12px; text-align:center; font-weight:700; line-height:1.55;">${emptyMsg}</div>`;
            return;
        }

        const groups = Object.create(null);
        filtered.forEach(item => {
            if (!groups[item.monthLabel]) groups[item.monthLabel] = [];
            groups[item.monthLabel].push(item);
        });

        let html = '';
        for (const [mLabel, items] of Object.entries(groups)) {
            html += `<div class="month-divider"><span>${escapeLearningHtml(mLabel)}</span><span>${items.length} bài</span></div>`;
            items.forEach(item => {
                const unlocked = isLessonUnlocked(item);
                const isActive = item.id === getSelectedLessonId() && unlocked;
                const vCount = item.vocabulary ? item.vocabulary.length : 10;
                const gCount = item.grammarTests ? item.grammarTests.reduce((s, t) => s + t.questions.length, 0) : 8;
                const rCount = item.readingTests ? item.readingTests.reduce((s, t) => s + t.questions.length, 0) : 3;

                const progress = getLessonProgress(item);
                const isCompleted = unlocked && progress.total > 0 && progress.done === progress.total;
                const statusBadge = !unlocked
                    ? 'Chưa mở'
                    : (isCompleted ? 'Hoàn thành' : progress.done ? `${progress.percent}%` : 'Sẵn sàng');

                html += `
                    <button class="lesson-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''} ${!unlocked ? 'locked' : ''}"
                            title="${escapeLearningHtml(!unlocked ? `Mở khoá lúc ${getUnlockTimeText(item)}` : item.topicName)}"
                            ${!unlocked ? 'disabled' : `onclick="loadLesson('${item.id}')"`}>
                        <div class="lesson-item-head">
                            <span>${escapeLearningHtml(item.dayCode)} • ${escapeLearningHtml(item.dateLabel)}</span>
                            <span class="lesson-status-dot">${statusBadge}</span>
                        </div>
                        <div><div class="lesson-item-title">${escapeLearningHtml(studioTopicParts(item.topicName).title)}</div>${studioTopicParts(item.topicName).subtitle?`<div class="lesson-item-subtitle">${escapeLearningHtml(studioTopicParts(item.topicName).subtitle)}</div>`:''}</div>
                        <div class="lesson-source"><span>${requinIcon(isBundledLesson(item)?'book-open':'file-text')}</span><span>${isBundledLesson(item)?'Requin course':'My lesson'}</span></div>
                        <div class="lesson-item-stats">
                            <span>${vCount} từ</span>
                            <span>•</span>
                            <span>${gCount} ngữ pháp</span>
                            <span>•</span>
                            <span>${rCount} đọc hiểu</span>
                        </div>
                        ${studioProgress(progress.percent)}
                    </button>
                `;
            });
        }
        treeEl.innerHTML = html;
    }

    function loadLesson(lessonId, navigate = true) {
        const cfg = getZoneConfig();
        const archive = getActiveArchive();
        const lesson = archive.find(x => x.id === lessonId);
        if (!lesson || !isLessonUnlocked(lesson)) return;

        document.getElementById('emptyZoneState').style.display = 'none';
        document.querySelector('.lesson-skill-nav').hidden = false;
        document.getElementById('lessonBannerCard').style.display = 'flex';
        document.querySelectorAll('.tab-panel').forEach(p => p.style.display = '');

        setSelectedLessonId(lessonId);
        learnedSet = getSavedLearned(lesson);
        // Legacy learned cards already earned their reward before this upgrade.
        for (const item of lesson.vocabulary) if (learnedSet.has(item.id)) {
            const key = vocabKey(lesson, item);
            if (!Object.hasOwn(learning.awards, key)) learning.awards[key] = 0;
        }
        saveLearning();
        reviewDueOnly = false;
        studioScheduledReview = false;
        currentVocab = [...lesson.vocabulary];
        activeGrammarIdx = 0;
        activeReadingIdx = 0;
        activeListeningIdx = 0;
        stopListeningAudio();

        document.getElementById('breadcrumbPath').innerHTML =
            `${escapeLearningHtml(lesson.dayCode)} · ${escapeLearningHtml(lesson.dateLabel)} · ${escapeLearningHtml(getLessonLevel(lesson))}`;
        const topic = studioTopicParts(lesson.topicName);
        document.getElementById('contextHeading').innerText = topic.title;
        const subtitle = document.getElementById('contextSubtitle');
        subtitle.textContent = topic.subtitle; subtitle.hidden = !topic.subtitle;
        document.getElementById('navVocabCount').innerText = lesson.vocabulary.length;
        document.getElementById('navGrammarCount').innerText = lesson.grammarTests.length + ' đề';
        document.getElementById('navReadingCount').innerText = lesson.readingTests.length + ' đề';
        document.getElementById('navListeningCount').innerText = lessonTests(lesson,'listening').length;

        applyArchiveFilter();
        renderVocab();
        renderGrammarTabs();
        renderGrammarTest(0);
        renderReadingTabs();
        renderReadingTest(0);
        renderListeningTest(0);
        speaking.prepare(lesson);
        updateLessonProgress();

        if (navigate) switchMode('vocab', document.querySelector('[data-mode=vocab]'));
    }

    function switchMode(mode, btn) {
        if (!Object.hasOwn(studioModeNames, mode)) return;
        studioMode = mode;
        const lesson = activeLesson();
        if (!lesson || !isLessonUnlocked(lesson)) renderEmptyZoneWorkspace();
        else {
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active',p.id===`panel-${mode}`));
            document.getElementById('vocabToolbar').style.display = mode === 'vocab' ? 'flex' : 'none';
        }
        showStudioPage('lesson');
    }
