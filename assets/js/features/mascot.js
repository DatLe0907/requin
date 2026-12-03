    // =========================================================================
    // SHARK MASCOT CONTROLLER (SUPPORTS BOTH FRENCH & ENGLISH ZONES)
    // =========================================================================
    (function () {
        const owlTipsByZone = {
            fr: [
                "Bon courage ! Hãy bấm 🔊 Nghe đọc bài ở tab Đọc hiểu để luyện ngữ điệu tiếng Pháp nhé!",
                "Mẹo nhỏ: Dùng chế độ 'Ẩn nghĩa tiếng Việt' ở tab Từ vựng để kiểm tra trí nhớ chủ động!",
                "Bạn có thể chuyển sang Khu Tiếng Anh (B1 → C2) ở thanh bên trái bất cứ lúc nào!",
                "Đừng quên thử chế độ 'Từng câu' ở Ngữ pháp & Đọc hiểu để luyện tập tập trung hơn!"
            ],
            en: [
                "Welcome to the English Zone (B1 → C2)! Hãy bấm 'Import bài Tiếng Anh (.docx)' để nạp bộ đề đầu tiên nhé!",
                "Mẹo luyện B2–C2: Khi đã nạp bài, hãy dùng chế độ 'Từng câu' để luyện phản xạ đọc hiểu học thuật!",
                "Bạn muốn ôn lại tiếng Pháp (A2–B1)? Bấm vào lá cờ 🇫🇷 PHÁP ở thanh bên trái nhé!"
            ]
        };

        let owlTipIdx = 0;
        let owlQuizAnswered = false;
        let owlCurrentQuestionState = null;

        function escapeHtmlAttr(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        }

        function getActiveOwlLesson() {
            const archive = getActiveArchive();
            if (Array.isArray(archive) && archive.length > 0) {
                return archive.find(x => x.id === getSelectedLessonId() && isLessonUnlocked(x))
                    || archive.find(x => isLessonUnlocked(x));
            }
            return null;
        }

        window.rotateOwlBubbleTip = function () {
            const bubble = document.getElementById('duoOwlBubble');
            const textEl = document.getElementById('duoOwlBubbleText');
            if (!bubble || !textEl || bubble.classList.contains('hidden')) return;
            const tips = owlTipsByZone[activeZoneCode] || owlTipsByZone.fr;
            owlTipIdx = (owlTipIdx + 1) % tips.length;
            textEl.innerHTML = tips[owlTipIdx];
        };
        setInterval(window.rotateOwlBubbleTip, 14000);

        window.hideOwlBubble = function () {
            const bubble = document.getElementById('duoOwlBubble');
            if (bubble) bubble.classList.add('hidden');
        };

        window.openOwlInteractiveHub = function (mode = 'quiz') {
            speaking.cancel();
            const bubble = document.getElementById('duoOwlBubble');
            if (bubble) bubble.classList.remove('hidden');
            const backdrop = document.getElementById('owlModalBackdrop');
            if (backdrop) studioFeedback.open('owlModalBackdrop',window.closeOwlModal);
            if (mode === 'guide') {
                window.renderOwlGuidePanel();
            } else {
                window.renderOwlMiniQuiz();
            }
        };

        window.closeOwlModal = function () {
            const backdrop = document.getElementById('owlModalBackdrop');
            if (backdrop) studioFeedback.close('owlModalBackdrop');
        };

        window.speakOwlWord = function () {
            if (!owlCurrentQuestionState || !owlCurrentQuestionState.audioText) return;
            speakTargetLanguage(owlCurrentQuestionState.audioText);
        };

        function setOwlTab(mode) {
            for(const [id,name] of [['owlQuizTab','quiz'],['owlGuideTab','guide']]){
                const tab=document.getElementById(id);tab.classList.toggle('active',mode===name);tab.setAttribute('aria-pressed',String(mode===name));
            }
        }
        window.renderOwlMiniQuiz = function () {
            setOwlTab('quiz');
            owlQuizAnswered = false;
            owlCurrentQuestionState = null;

            const cfg = getZoneConfig();
            const lesson = getActiveOwlLesson();
            const titleEl = document.getElementById('owlModalTitle');
            const subEl = document.getElementById('owlModalSub');
            const body = document.getElementById('owlModalBody');
            if (!body) return;

            if (!lesson) {
                if (titleEl) titleEl.textContent = `Quiz nhanh · ${cfg.name}`;
                if (subEl) subEl.textContent = `Khu vực ${cfg.levelRange} đang chờ dữ liệu bài học`;
                body.innerHTML = `
                    <div class="notice" data-tone="info">
                        <strong>${cfg.name} (${cfg.levelRange})</strong> hiện chưa có bài học nào được nạp vào. Bạn hãy import file Word (<code>.docx</code>) hoặc chuyển sang khu học khác để luyện Quiz ngay nhé!
                    </div>
                    <div class="dialog-actions">
                        <button type="button" class="btn btn-primary" onclick="closeOwlModal(); openDocxUploadModal();">Nhập bài học</button>
                        <button type="button" class="btn btn-blue" onclick="closeOwlModal(); switchLanguageZone('${activeZoneCode === 'en' ? 'fr' : 'en'}');">Đổi ngôn ngữ</button>
                    </div>
                `;
                return;
            }

            if (titleEl) titleEl.textContent = `Thử thách Cá Mập`;
            if (subEl) subEl.textContent = `${lesson.dayCode || ''} · +15 XP cho mỗi câu đúng lần đầu.`;

            const vocabList = Array.isArray(lesson.vocabulary) ? lesson.vocabulary : [];
            const extraQuestions = ['grammar','reading'].flatMap(type => (lesson[`${type}Tests`] || []).flatMap(test => test.questions.map((question, qi) => ({question, key: questionKey(lesson, type, test, qi)}))));

            const canUseVocab = vocabList.length >= 2;
            const chooseVocab = canUseVocab && (extraQuestions.length === 0 || Math.random() < 0.55);

            if (chooseVocab) {
                const shuffled = shuffleArray(vocabList);
                const target = shuffled[0];
                const distractors = shuffled
                    .slice(1)
                    .map(v => v.meaning)
                    .filter(m => m && m !== target.meaning)
                    .slice(0, 3);

                const optionPool = shuffleArray(Array.from(new Set([target.meaning, ...distractors])));
                const correctIdx = optionPool.indexOf(target.meaning);
                const exSample = target.exampleFr || target.exampleEn || '';

                owlCurrentQuestionState = {
                    correctIdx,
                    rewardKey: `owl:${vocabKey(lesson, target)}`,
                    audioText: target.word || '',
                    detailText: exSample
                        ? `Ví dụ: <em>« ${escapeHtmlAttr(exSample)} »</em>${target.exampleVi ? ` — ${escapeHtmlAttr(target.exampleVi)}` : ''}`
                        : `Từ vựng: <strong>${escapeHtmlAttr(target.word)}</strong> (${escapeHtmlAttr(target.phonetic || '')})`
                };

                body.innerHTML = `
                    <div class="quick-prompt vocab">
                        <p class="eyebrow">TỪ VỰNG · ${cfg.name.toUpperCase()}</p>
                        <div class="quick-prompt-row"><strong>${escapeHtmlAttr(target.word)}</strong><button type="button" class="btn" onclick="speakOwlWord()">Nghe mẫu</button></div>
                        <p>Chọn nghĩa tiếng Việt chính xác của từ này.</p>
                    </div>
                    <div id="owlQuizOpts">
                        ${optionPool.map((opt, idx) => `
                            <button type="button" class="owl-quiz-opt" data-opt-idx="${idx}" onclick="answerOwlQuiz(${idx})">
                                <span class="opt-key-badge">${['A', 'B', 'C', 'D'][idx] || (idx + 1)}</span>
                                <span>${escapeHtmlAttr(opt)}</span>
                            </button>
                        `).join('')}
                    </div>
                    <div id="owlQuizFeedback" class="feedback-note" role="status"></div>
                `;
                return;
            }

            if (extraQuestions.length > 0) {
                const {question: qObj, key} = extraQuestions[Math.floor(Math.random() * extraQuestions.length)];
                const indexes = qObj.options.map((_, i) => i);
                const order = hasOptionReferences(qObj) ? indexes : shuffleArray(indexes);
                const ansIdx = order.indexOf(qObj.answer);

                owlCurrentQuestionState = {
                    correctIdx: ansIdx,
                    rewardKey: `owl:${key}`,
                    audioText: '',
                    detailText: escapeHtmlAttr(qObj.explain || 'Hãy đối chiếu lại ngữ cảnh trong bài học nhé.')
                };

                body.innerHTML = `
                    <div class="quick-prompt question">
                        ${escapeHtmlAttr(qObj.q)}
                    </div>
                    <div id="owlQuizOpts">
                        ${order.map((oi, idx) => `
                            <button type="button" class="owl-quiz-opt" data-opt-idx="${idx}" onclick="answerOwlQuiz(${idx})">
                                <span class="opt-key-badge">${['A', 'B', 'C', 'D'][idx] || (idx + 1)}</span>
                                <span>${escapeHtmlAttr(qObj.options[oi])}</span>
                            </button>
                        `).join('')}
                    </div>
                    <div id="owlQuizFeedback" class="feedback-note" role="status"></div>
                `;
            } else {
                body.innerHTML='<div class="notice" data-tone="info">Bài này chưa có đủ nội dung để tạo Quiz nhanh.</div>';
            }
        };

        window.answerOwlQuiz = function (chosenIdx) {
            if (owlQuizAnswered || !owlCurrentQuestionState) return;
            owlQuizAnswered = true;

            const { correctIdx, detailText } = owlCurrentQuestionState;
            const btns = document.querySelectorAll('#owlQuizOpts .owl-quiz-opt');
            btns.forEach((b) => {
                const idx = parseInt(b.getAttribute('data-opt-idx') || '-1', 10);
                b.disabled = true;
                if (idx === correctIdx) b.classList.add('correct');
                else if (idx === chosenIdx && chosenIdx !== correctIdx) b.classList.add('wrong');
            });

            const fb = document.getElementById('owlQuizFeedback');
            const isOk = chosenIdx === correctIdx;
            const gained = isOk ? awardOnce(owlCurrentQuestionState.rewardKey, 15) : 0;

            if (fb) {
                fb.className = `feedback-note ${isOk ? 'fb-correct' : 'fb-wrong'}`;
                fb.style.display = 'block';
                fb.innerHTML = `
                    <div class="fb-status-title">${studioFeedback.icon(isOk?'success':'error')}${isOk ? (gained ? 'Chính xác! +15 XP' : 'Chính xác! XP đã được ghi nhận trước đó.') : 'Chưa chính xác. Xem giải thích bên dưới.'}</div>
                    <div data-l10n-preserve>${detailText}</div>
                    <div class="dialog-actions">
                        <button type="button" class="btn btn-primary"  onclick="renderOwlMiniQuiz()">Câu tiếp theo ${requinIcon('arrow-right')}</button>
                        <button type="button" class="btn btn-blue"  onclick="renderOwlGuidePanel()">Lộ trình học</button>
                    </div>
                `;
            }
        };

        window.owlNavigateTo = function (tabName, subIdx = 0) {
            window.closeOwlModal();
            const tabBtns = document.querySelectorAll('.nav-tab');
            if (tabName === 'vocab' && tabBtns[0]) switchMode('vocab', tabBtns[0]);
            if (tabName === 'grammar' && tabBtns[1]) {
                switchMode('grammar', tabBtns[1]);
                renderGrammarTest(subIdx);
            }
            if (tabName === 'reading' && tabBtns[2]) {
                switchMode('reading', tabBtns[2]);
                renderReadingTest(subIdx);
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        window.owlJumpNextUnfinishedLesson = function () {
            const cfg = getZoneConfig();
            const archive = getActiveArchive();
            if (!Array.isArray(archive) || archive.length === 0) return;
            const nextLesson = archive.find(l => {
                if (!isLessonUnlocked(l)) return false;
                const p = getLessonProgress(l);
                return p.done < p.total;
            }) || archive.find(l => isLessonUnlocked(l));

            if (nextLesson) {
                window.closeOwlModal();
                loadLesson(nextLesson.id);
            }
        };

        window.renderOwlGuidePanel = function () {
            setOwlTab('guide');
            const cfg = getZoneConfig();
            const lesson = getActiveOwlLesson();
            const titleEl = document.getElementById('owlModalTitle');
            const subEl = document.getElementById('owlModalSub');
            const body = document.getElementById('owlModalBody');
            if (!body) return;

            if (!lesson) {
                if (titleEl) titleEl.textContent = 'Khám phá lộ trình';
                if (subEl) subEl.textContent = `Đang ở: ${cfg.flag} ${cfg.name} (${cfg.levelRange})`;
                body.innerHTML = `
                    <div class="notice" data-tone="info">
                        Bạn đang ở <strong>${cfg.name} (${cfg.levelRange})</strong>. Khu vực này chưa có bài học nào được nạp vào.
                    </div>
                    <div class="owl-nav-grid">
                        <button type="button" class="btn btn-primary" onclick="closeOwlModal(); openDocxUploadModal();">
                            Nhập bài học
                        </button>
                        <button type="button" class="btn btn-blue" onclick="closeOwlModal(); switchLanguageZone('fr');">
                            ${renderFlag('fr', 'svg-flag-pill')} Sang Khu Tiếng Pháp (A2–B1)
                        </button>
                    </div>
                `;
                return;
            }

            const totalV = Array.isArray(lesson.vocabulary) ? lesson.vocabulary.length : 10;
            const progress = getLessonProgress(lesson);
            const learnedV = progress.vocab.done;

            const recommendation = learnedV < totalV
                ? `Bạn mới thuộc <strong>${learnedV}/${totalV} từ vựng</strong> của ${escapeHtmlAttr(lesson.dayCode)}. Hãy hoàn thành thẻ từ vựng trước khi làm bài tập nhé!`
                : progress.grammar.done < progress.grammar.total ? `Bạn đã thuộc hết từ vựng. Hãy hoàn thành Ngữ pháp (${progress.grammar.done}/${progress.grammar.total}).` : progress.reading.done < progress.reading.total ? `Hãy hoàn thành Đọc hiểu (${progress.reading.done}/${progress.reading.total}).` : `Tuyệt vời! Bạn đã hoàn thành 3 phần chính. Hãy ôn từ đến hạn hoặc luyện nói tiếp!`;

            if (titleEl) titleEl.textContent = 'Lộ trình học của bạn';
            if (subEl) subEl.textContent = `${cfg.flag} ${cfg.name} • ${lesson.dayCode || ''}`;

            body.innerHTML = `
                <div class="notice" data-tone="info">
                    <strong>Lời khuyên từ Cá Mập:</strong><br>${recommendation}
                </div>
                <div class="dialog-section-label">
                    Đi tới nhanh khu vực học tập:
                </div>
                <div class="owl-nav-grid">
                    <button type="button" class="btn" onclick="owlNavigateTo('vocab')">
                        Từ vựng (${learnedV}/${totalV})
                    </button>
                    <button type="button" class="btn" onclick="owlNavigateTo('grammar', 0)">
                        Ngữ pháp
                    </button>
                    <button type="button" class="btn" onclick="owlNavigateTo('reading', 0)">
                        Đọc hiểu & nghe
                    </button>
                    <button type="button" class="btn btn-primary" onclick="owlJumpNextUnfinishedLesson()">
                        Bài chưa hoàn thành ${requinIcon('arrow-right')}
                    </button>
                </div>
            `;
        };
    })();

