    // ================= TẬP NÓI =================
    const speaking = (() => {
        const get = id => document.getElementById(id);
        const wordKey = text => text.normalize('NFC').toLocaleLowerCase().replace(/’/g, "'");
        const tokens = text => text.normalize('NFC').match(/[\p{L}\p{M}\p{N}]+/gu) || [];
        let pool;
        let round = [];
        let index = 0;
        let vocabIpa;
        let session = null;
        const errors = {
            'not-allowed': 'Quyền dùng micro đang bị chặn. Cho phép micro trong trình duyệt rồi thử lại.',
            'service-not-allowed': 'Dịch vụ nhận dạng giọng nói đang bị chặn trong trình duyệt này.',
            'audio-capture': 'Không tìm thấy micro đang hoạt động. Kiểm tra thiết bị và cài đặt âm thanh.',
            'no-speech': 'Chưa nghe thấy giọng nói. Đưa micro lại gần và thử đọc lại.',
            'network': 'Không kết nối được dịch vụ nhận dạng. Kiểm tra mạng rồi thử lại.',
            'language-not-supported': 'Dịch vụ nhận dạng hiện không hỗ trợ ngôn ngữ của bài này.',
            'aborted': 'Phiên nghe đã dừng. Bạn có thể thử lại.'
        };
        const articulation = [
            ['fr', /[ɑɛɔœ]\u0303/u, 'Với nguyên âm mũi, để hơi thoát qua cả mũi và miệng. Đừng tự thêm một âm n hoặc m ở cuối nguyên âm.'],
            ['fr', /y/u, 'Với /y/, giữ lưỡi ở vị trí của /i/ và tròn môi. So sánh /y/ với /u/ trong mẫu nghe.'],
            ['fr', /ʁ/u, 'Với /ʁ/, đưa phần sau của lưỡi lên gần lưỡi gà và để hơi đi qua nhẹ.'],
            ['fr', /[øœ]/u, 'Với /ø/ hoặc /œ/, giữ lưỡi hướng về phía trước và tròn môi. /œ/ có độ mở miệng lớn hơn /ø/.'],
            ['fr', /ɲ/u, 'Với /ɲ/, áp phần giữa lưỡi lên vòm miệng cứng, gần âm “nh” trong tiếng Việt.'],
            ['en', /[θð]/u, 'Với /θ/ hoặc /ð/, đặt nhẹ đầu lưỡi giữa hai hàm răng rồi đẩy hơi ra. Rung thanh quản khi đọc /ð/.'],
            ['en', /[ɪi]/u, 'Đối chiếu /ɪ/ và /iː/ trong mẫu. Khi đọc /ɪ/, thả lỏng và hạ lưỡi nhẹ so với /iː/.'],
            ['en', /æ/u, 'Với /æ/, mở hàm và giữ lưỡi thấp, hướng về phía trước.'],
            ['en', /ˈ/u, 'Dấu /ˈ/ đứng ngay trước âm tiết mang trọng âm chính. Nghe mẫu và nhấn vào âm tiết đó.']
        ];

        function supported() {
            return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
        }

        function prepare(lesson) {
            cancel();
            round = [];
            index = 0;
            vocabIpa = new Map();
            pool = { word: [], sentence: [] };
            if (!lesson) return;

            const keys = new Set();
            const add = (type, text, ipa = '', tip = '', authored = false) => {
                if (typeof text !== 'string') return;
                text = sanitizeSpeechText(text, false);
                const key = tokens(text).map(wordKey).join(' ');
                if (!key || keys.has(key) || text.length > 250) return;
                keys.add(key);
                pool[type].push({
                    type, text, ipa: validIpa(ipa) || (type === 'word' ? vocabIpa.get(wordKey(text)) : '') || '',
                    tip: typeof tip === 'string' ? tip.trim() : '', authored
                });
            };

            for (const item of lesson.vocabulary || []) {
                if (typeof item.word !== 'string') continue;
                const word = item.word.split(/,\s*-/)[0].trim();
                const ipa = validIpa(item.phonetic);
                if (ipa) vocabIpa.set(wordKey(word), ipa);
            }

            for (const item of Array.isArray(lesson.speakingPrompts) ? lesson.speakingPrompts : []) {
                if (item?.type === 'word' || item?.type === 'sentence') add(item.type, item.text, item.ipa, item.tip, true);
            }
            const segmenter = typeof Intl.Segmenter === 'function'
                ? new Intl.Segmenter(getZoneConfig().defaultSpeechLang, { granularity: 'sentence' })
                : null;
            const customWords = pool.word.length;
            const customSentences = pool.sentence.length;
            for (const item of lesson.vocabulary || []) {
                if (typeof item.word !== 'string') continue;
                const word = item.word.split(/,\s*-/)[0].trim();
                if (customWords < 3) add('word', word, item.phonetic);
                const example = item.exampleEn || item.exampleFr || item.example;
                if (customSentences < 3 && typeof example === 'string' && !/\s[—–]\s/.test(example)) {
                    addSentences(example, add, segmenter);
                }
            }
            if (customSentences < 3 && pool.sentence.length < 6) {
                for (const test of lesson.readingTests || []) {
                    for (const paragraph of test.paragraphs || []) {
                        if (typeof paragraph === 'string') addSentences(paragraph, add, segmenter);
                    }
                }
            }
            startRound();
        }

        function addSentences(text, add, segmenter) {
            const clean = sanitizeSpeechText(text, false);
            const pieces = segmenter
                ? Array.from(segmenter.segment(clean), item => item.segment)
                : clean.match(/[^.!?…]+[.!?…]*/g) || [];
            for (const piece of pieces) {
                const count = tokens(piece).length;
                if (count >= 4 && count <= 22) add('sentence', piece);
            }
        }

        function validIpa(ipa) {
            return typeof ipa === 'string' && ipa.trim() && !/^[\s/.…-]+$/.test(ipa) ? ipa.trim() : '';
        }

        function sample(items, count) {
            const shuffled = items.slice();
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            return shuffled.slice(0, count);
        }

        function startRound() {
            if (!pool) return;
            cancel();
            stopReadingAudio(true);
            const previous = round.map(item => item.text).join('\n');
            round = ['word', 'sentence'].flatMap(type => {
                const authored = sample(pool[type].filter(item => item.authored), 3);
                return [...authored, ...sample(pool[type].filter(item => !item.authored), 3 - authored.length)];
            });
            if (round.length > 1 && round.map(item => item.text).join('\n') === previous) round.push(round.shift());
            index = 0;
            render();
        }

        function render() {
            const item = round[index];
            const audioAvailable = 'speechSynthesis' in window;
            get('speakingEmpty').hidden = Boolean(item);
            get('speakingExercise').hidden = !item;
            if (!item) return;

            get('speakingCounter').textContent = `${item.type === 'word' ? 'Từ / Cụm từ' : 'Câu'} · ${index + 1}/${round.length}`;
            get('speakingPrompt').textContent = item.text;
            get('speakingPrompt').lang = getZoneConfig().defaultSpeechLang;
            get('speakingIpa').textContent = item.ipa ? `IPA ${item.ipa}` : '';
            get('speakingHint').textContent = item.tip;
            get('speakingListen').disabled = !audioAvailable;
            get('speakingSlow').disabled = !audioAvailable;
            get('speakingPrev').disabled = index === 0;
            get('speakingNext').disabled = index >= round.length - 1;
            get('speakingFeedback').hidden = true;
            get('speakingChanges').replaceChildren();
            studioFeedback.status(get('speakingStatus'),supported() ? '' : 'Trình duyệt này chưa có nhận dạng giọng nói. Hãy thử Chrome có kết nối mạng hoặc dùng nút nghe mẫu để tự luyện.',supported()?'info':'warning');
            syncControls();
        }

        function move(offset) {
            const next = index + offset;
            if (next < 0 || next >= round.length) return;
            cancel();
            stopReadingAudio(true);
            index = next;
            render();
        }

        function listen(slow = false, text = round[index]?.text) {
            if (!text) return;
            cancel();
            speakTargetLanguage(text, slow ? 0.72 : 0.92, false);
        }

        function syncControls() {
            get('speakingStart').disabled = Boolean(session) || !supported();
            get('speakingStop').disabled = !session || session.finishing;
        }

        function cancel() {
            if (!session) return;
            const current = session;
            session = null;
            clearTimeout(current.timer);
            try { current.recognition.abort(); } catch {}
            get('speakingStatus').textContent = '';
            syncControls();
        }

        function finish(current, status, tone='warning') {
            if (session !== current) return false;
            session = null;
            clearTimeout(current.timer);
            studioFeedback.status(get('speakingStatus'),status,tone);
            syncControls();
            return true;
        }

        function start() {
            const item = round[index];
            const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!item || !Recognition || session) return;

            stopReadingAudio(true);
            get('speakingFeedback').hidden = true;
            try {
                const recognition = new Recognition();
                const current = { recognition, timer: null, finishing: false };
                session = current;
                recognition.lang = getZoneConfig().defaultSpeechLang;
                recognition.interimResults = false;
                recognition.continuous = false;
                recognition.onstart = () => {
                    if (session === current && !current.finishing) studioFeedback.status(get('speakingStatus'),'Đang nghe… Hãy đọc nội dung trên.');
                };
                recognition.onresult = event => {
                    const transcript = Array.from(event.results, result => result.isFinal ? result[0].transcript : '').join(' ').trim();
                    if (transcript && finish(current, 'Đã nhận dạng xong.','success')) {
                        showFeedback(item, transcript);
                        try { recognition.stop(); } catch {}
                    }
                };
                recognition.onerror = event => finish(current, errors[event.error] || 'Dịch vụ nhận dạng chưa sẵn sàng. Hãy thử lại.');
                recognition.onnomatch = () => finish(current, 'Máy chưa nhận ra lời đọc. Hãy nghe lại mẫu và thử đọc chậm hơn.');
                recognition.onend = () => finish(current, 'Chưa nhận được nội dung nào. Hãy bấm Nói và thử đọc lại.');
                current.timer = setTimeout(() => {
                    if (finish(current, 'Phiên nghe đã hết thời gian. Hãy bấm Nói để thử lại.')) {
                        try { recognition.abort(); } catch {}
                    }
                }, 20000);
                studioFeedback.status(get('speakingStatus'),'Đang mở micro…');
                syncControls();
                recognition.start();
            } catch (error) {
                const message = error.name === 'NotAllowedError' ? errors['not-allowed'] : 'Không thể mở micro ngay lúc này. Hãy thử lại.';
                if (session) finish(session, message);
                else studioFeedback.status(get('speakingStatus'),message,'error');
            }
        }

        function stop() {
            if (!session || session.finishing) return;
            const current = session;
            current.finishing = true;
            studioFeedback.status(get('speakingStatus'),'Đang nhận dạng…');
            syncControls();
            try { current.recognition.stop(); } catch { finish(current, 'Phiên nghe đã dừng.'); }
        }

        function compare(target, transcript) {
            const expected = tokens(target);
            const heard = tokens(transcript);
            const left = expected.map(wordKey);
            const right = heard.map(wordKey);
            const cost = [Array.from({ length: right.length + 1 }, (_, j) => j)];
            for (let i = 1; i <= left.length; i++) {
                cost[i] = [i];
                for (let j = 1; j <= right.length; j++) {
                    cost[i][j] = Math.min(cost[i - 1][j] + 1, cost[i][j - 1] + 1,
                        cost[i - 1][j - 1] + Number(left[i - 1] !== right[j - 1]));
                }
            }
            const changes = [];
            let i = left.length;
            let j = right.length;
            while (i || j) {
                if (i && j && left[i - 1] === right[j - 1]) {
                    i--; j--;
                } else if (i && j && cost[i][j] === cost[i - 1][j - 1] + 1) {
                    changes.push({ expected: expected[--i], heard: heard[--j], index: i });
                } else if (i && cost[i][j] === cost[i - 1][j] + 1) {
                    changes.push({ expected: expected[--i], index: i });
                } else {
                    changes.push({ heard: heard[--j] });
                }
            }
            return changes.reverse();
        }

        function showFeedback(item, transcript) {
            const changes = compare(item.text, transcript);
            get('speakingTranscript').textContent = transcript;
            get('speakingTranscript').lang = getZoneConfig().defaultSpeechLang;
            get('speakingResult').textContent = changes.length
                ? 'Các chỗ nên nghe lại'
                : 'Lời nhận dạng khớp với mẫu.';
            const list = get('speakingChanges');
            const phrases = (item.text.match(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu) || [])
                .flatMap(phrase => tokens(phrase).map(() => phrase));
            list.replaceChildren();
            for (const change of changes) {
                const row = document.createElement('li');
                const correction = document.createElement('p');
                correction.textContent = change.expected
                    ? change.heard
                        ? `Mẫu: «${change.expected}». Máy nghe: «${change.heard}».`
                        : `Máy chưa nhận ra «${change.expected}» trong lời đọc.`
                    : `Máy nhận thêm «${change.heard}». Thử đọc lại đúng nội dung mẫu.`;
                row.append(correction);
                if (change.expected) {
                    const target = item.type === 'word' ? item.text : phrases[change.index] || change.expected;
                    const ipa = item.type === 'word' ? item.ipa : vocabIpa.get(wordKey(target));
                    const advice = document.createElement('p');
                    const cues = ipa ? articulation.filter(([zone, regex]) => zone === activeZoneCode && regex.test(ipa)).map(([, , cue]) => cue).slice(0, 2) : [];
                    advice.textContent = [ipa ? `IPA ${ipa}.` : '', ...cues, 'Nghe mẫu chậm, đọc riêng đoạn này rồi ghép lại vào lời đọc.'].filter(Boolean).join(' ');
                    row.append(advice);
                    if ('speechSynthesis' in window) {
                        const audio = document.createElement('button');
                        audio.type = 'button';
                        audio.className = 'btn';
                        audio.innerHTML = requinIcon("volume-2"); audio.append(document.createTextNode(` Nghe chậm «${target}»`));
                        audio.addEventListener('click', () => listen(true, target));
                        row.append(audio);
                    }
                }
                list.append(row);
            }
            get('speakingFeedback').dataset.tone=changes.length?'warning':'success';
            get('speakingFeedback').hidden = false;
            recordSpeakingPractice(item, changes.length === 0);
        }

        return { prepare, startRound, move, listen, start, stop, cancel };
    })();

    window.addEventListener('pagehide', speaking.cancel);


