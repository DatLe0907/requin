    function renderGrammarTabs() {
        const lesson = getActiveArchive().find(x => x.id === getSelectedLessonId());
        const bar = document.getElementById('grammarTabs');
        bar.innerHTML = `
            <div class="subtest-pills-group">
                <span class="subtest-label">Chọn đề luyện tập:</span>
                ${lesson.grammarTests.map((t, idx) => `
                    <button class="subtest-pill ${idx === activeGrammarIdx ? 'active' : ''}" onclick="renderGrammarTest(${idx})">
                        ${escapeLearningHtml(t.shortLabel)}
                    </button>
                `).join('')}
            </div>
            <div class="quiz-view-toggle">
                <button class="quiz-mode-btn ${!quizModes.grammar ? 'active' : ''}" onclick="setQuizStepMode(false, 'grammar')">Cả đề</button>
                <button class="quiz-mode-btn ${quizModes.grammar ? 'active' : ''}" onclick="setQuizStepMode(true, 'grammar')">Từng câu</button>
            </div>
        `;
    }

    function renderGrammarTest(idx) {
        activeGrammarIdx = idx;
        renderGrammarTabs();
        const lesson = getActiveArchive().find(x => x.id === getSelectedLessonId());
        const test = lesson.grammarTests[idx];

        document.getElementById('grammarTheoryCard').innerHTML = `
            <span class="badge-cefr ${getLevelBadgeClass(test.level)}" style="display:inline-block;margin-bottom:10px;">CHUẨN ${escapeLearningHtml(test.level)}</span>
            <div class="card-heading" data-l10n-preserve>${escapeLearningHtml(test.theoryTitle)}</div>
            <p data-l10n-preserve style="font-size:14px;color:var(--text-muted);">${escapeLearningHtml(test.theoryRule)}</p>
            <div class="rule-callout">${safeTheoryHtml(test.theoryFormula)}</div>
            <p style="font-size:12.5px;color:var(--text-muted);font-weight:600;">${requinIcon('lightbulb')} Mẹo: Đối chiếu công thức trên rồi chọn thẻ đáp án bên phải.</p>
        `;

        document.getElementById('grammarQuizCard').innerHTML = renderQuizBody('grammar', idx, test.title);
    }
