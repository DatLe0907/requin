    // ================= 1. VOCABULARY =================
    function getLevelBadgeClass(lvl) {
        const up = String(lvl || '').toUpperCase();
        if (up.includes('C2')) return 'c2';
        if (up.includes('C1')) return 'c1';
        if (up.includes('B2')) return 'b2';
        if (up.includes('B1')) return 'b1';
        return '';
    }

    function toggleCardMeaning(button) {
        if(!hideMeanings)return;
        const revealed=button.classList.toggle('revealed');
        button.setAttribute('aria-pressed',String(revealed));
    }
    function renderVocab() {
        const grid = document.getElementById('vocabGrid');
        const lesson = activeLesson();
        if (!lesson) return;
        const due = currentVocab.filter(item => isReviewDue(lesson, item) && (!studioScheduledReview || learnedSet.has(item.id) || learning.reviews[vocabKey(lesson,item)]));
        const visible = reviewDueOnly ? due : currentVocab;
        const dueBtn = document.getElementById('btnDueReview');
        if (dueBtn) dueBtn.textContent = reviewDueOnly ? `Hiện tất cả (${currentVocab.length})` : `Ôn đến hạn (${due.length})`;
        grid.innerHTML = visible.map(item => {
            const isLearned = learnedSet.has(item.id);
            const encWord = encodeURIComponent(item.word || '');
            const exText = item.exampleFr || item.exampleEn || item.example || '';
            const encEx = encodeURIComponent(exText);

            return `
                <div class="vocab-card ${isLearned ? 'is-learned' : ''}" id="vcard-${item.id}">
                    <div>
                        <div class="vocab-top">
                            <div>
                                <div class="vocab-lemma">${escapeLearningHtml(item.word)}</div>
                                <div class="vocab-ipa">${escapeLearningHtml(item.phonetic)}</div>
                            </div>
                            <div class="vocab-tags">
                                <span class="badge-pos">${escapeLearningHtml(item.pos)}</span>
                                <span class="badge-cefr ${getLevelBadgeClass(item.level)}">${escapeLearningHtml(item.level)}</span>
                                <button type="button" class="icon-audio" title="Nghe phát âm" aria-label="Nghe phát âm" data-speak="${escapeLearningHtml(encWord)}" onclick="speakVocabElement(this)">${requinIcon('volume-2')}</button>
                            </div>
                        </div>
                        <button type="button" class="vocab-def" aria-label="Show or hide meaning" aria-pressed="false" onclick="toggleCardMeaning(this)">${escapeLearningHtml(item.meaning)}</button>
                        <div class="vocab-ex">
                            <div class="vocab-ex-fr">
                                <button type="button" class="icon-audio" style="width:26px;height:26px;font-size:11px;border-radius:8px;flex-shrink:0;" title="Nghe câu ví dụ" data-speak="${escapeLearningHtml(encEx)}" onclick="speakVocabElement(this)">${requinIcon('play')}</button>
                                <span>« ${escapeLearningHtml(exText)} »</span>
                            </div>
                            <div class="vocab-ex-vi">${escapeLearningHtml(item.exampleVi)}</div>
                        </div>
                    </div>
                    <div class="vocab-bottom">
                        <span>${isLearned ? 'Đã ghi nhớ' : 'Đang học'}</span>
                        <button type="button" class="learned-pill-btn ${isLearned ? 'checked' : ''}" id="lbtn-${item.id}" onclick="toggleLearned(${item.id}, ${!isLearned})">
                            ${requinIcon(isLearned ? 'check' : 'circle')} ${isLearned ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
                        </button>
                    </div>
                    <div class="vocab-review"><span>${reviewLabel(lesson, item)}</span>${reviewDueOnly ? `<div class="vocab-review-actions"><button type="button" class="btn" onclick="submitVocabReview(${item.id},false)">Chưa nhớ</button><button type="button" class="btn btn-primary" onclick="submitVocabReview(${item.id},true)">Nhớ rồi</button></div>` : ''}</div>
                </div>
            `;
        }).join('');
        if (!visible.length) grid.innerHTML = '<div class="surface-card">Đã ôn hết các từ đến hạn trong bài này. Hãy quay lại khi đến lịch ôn tiếp theo.</div>';
        grid.classList.toggle('blur-active',hideMeanings);
        updateVocabCounter();
    }

    function toggleLearned(id, checked) {
        const lesson = activeLesson();
        const item = lesson?.vocabulary.find(v => v.id === id);
        if (!item) return;
        const cfg = getZoneConfig();
        if (checked) learnedSet.add(id); else learnedSet.delete(id);
        scheduleReview(lesson, item, checked);
        try { localStorage.setItem(`${cfg.learnedPrefix}${lesson.id}`, JSON.stringify([...learnedSet])); }
        catch (error) { console.warn('Cannot save learned cards', error); }
        if (checked) awardOnce(vocabKey(lesson, item), 5);
        saveLearning();
        renderVocab();
        applyArchiveFilter();
    }

    function updateVocabCounter() { updateLessonProgress(); }

    function toggleHideMeanings() {
        hideMeanings = !hideMeanings;
        document.getElementById('vocabGrid').classList.toggle('blur-active', hideMeanings);
        document.querySelectorAll('.vocab-def').forEach(b=>{b.classList.remove('revealed');b.setAttribute('aria-pressed','false');});
        document.getElementById('btnBlurToggle').setAttribute('aria-pressed', String(hideMeanings));
        document.getElementById('btnBlurToggle').innerHTML =
            `${requinIcon(hideMeanings ? 'eye' : 'eye-off')} ${hideMeanings ? 'Show meaning' : 'Hide meaning'}`;
    }

    function shuffleVocab() {
        for (let i = currentVocab.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [currentVocab[i], currentVocab[j]] = [currentVocab[j], currentVocab[i]];
        }
        renderVocab();
    }

