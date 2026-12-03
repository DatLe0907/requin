    // ================= 3. READING (DUOLINGO QUIZ ENGINE) =================
    function renderReadingTabs() {
        const lesson = getActiveArchive().find(x => x.id === getSelectedLessonId());
        const bar = document.getElementById('readingTabs');
        bar.innerHTML = `
            <div class="subtest-pills-group">
                <span class="subtest-label">Chọn bài đọc hiểu:</span>
                ${lesson.readingTests.map((t, idx) => `
                    <button class="subtest-pill ${idx === activeReadingIdx ? 'active' : ''}" onclick="renderReadingTest(${idx})">
                        ${escapeLearningHtml(t.shortLabel)}
                    </button>
                `).join('')}
            </div>
            <div class="quiz-view-toggle">
                <button class="quiz-mode-btn ${!quizModes.reading ? 'active' : ''}" onclick="setQuizStepMode(false, 'reading')">Cả bài</button>
                <button class="quiz-mode-btn ${quizModes.reading ? 'active' : ''}" onclick="setQuizStepMode(true, 'reading')">Từng câu</button>
            </div>
        `;
    }

    function renderReadingTest(idx) {
        activeReadingIdx = idx;
        renderReadingTabs();
        const lesson = getActiveArchive().find(x => x.id === getSelectedLessonId());
        const test = lesson.readingTests[idx];

        stopReadingAudio(true);

        document.getElementById('readingPassageCard').innerHTML = `
            <div class="reading-top-meta" style="flex-wrap:wrap; gap:8px;">
                <span class="reading-kicker">${escapeLearningHtml(test.type)}</span>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <select id="readingRateSelect" onchange="changeReadingRate(this.value)" title="Tốc độ đọc" style="padding:6px 8px; border-radius:10px; border:2px solid var(--border); font-size:12px; font-weight:800; color:var(--text-main); background:#fff; cursor:pointer;">
                        <option value="0.75" ${readingSpeechRate === 0.75 ? 'selected' : ''}>0.75x</option>
                        <option value="0.92" ${readingSpeechRate === 0.92 ? 'selected' : ''}>0.9x</option>
                        <option value="1.05" ${readingSpeechRate === 1.05 ? 'selected' : ''}>1.05x</option>
                    </select>
                    <button type="button" id="btnReadPlayPause" class="btn btn-blue" style="padding:7px 13px; font-size:12.5px;" onclick="toggleReadingPassageAudio(${idx})">${requinIcon('volume-2')} Nghe đọc bài</button>
                    <button type="button" id="btnReadStop" class="btn" style="padding:7px 10px; font-size:12.5px; display:none;" onclick="stopReadingAudio()">${requinIcon('square')} Dừng</button>
                </div>
            </div>
            <div id="readingAudioStatus" class="inline-status" role="status"></div>
            <h2 class="reading-headline">${escapeLearningHtml(test.passageTitle)}</h2>
            <div class="reading-body">
                ${test.paragraphs.map(p => `<p>${safeTheoryHtml(p)}</p>`).join('')}
            </div>
            <div class="vocab-hints">
                <span class="vocab-hints-label">${requinIcon('pin')} Từ vựng gợi ý</span>
                <div class="hint-chips">
                    ${test.glossary.map(g => `<span class="hint-chip">${escapeLearningHtml(g)}</span>`).join('')}
                </div>
            </div>
        `;

        document.getElementById('readingQuizCard').innerHTML = renderQuizBody('reading', idx, `Câu hỏi — ${test.title}`);
    }
