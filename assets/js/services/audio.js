    // ================= MULTI-LANGUAGE TTS ENGINE (FRENCH & ENGLISH) =================
    let allVoicesCache = [];
    let currentReadingUtterance = null;
    let isReadingAudioPlaying = false;
    let readingAudioPaused = false;
    let readingSpeechRate = 0.92;
    let readingChunksQueue = [];
    let readingChunkIndex = 0;
    let readingKeepAliveTimer = null;
    let vocabSpeechFallbackTimer = null;

    function loadSystemVoices() {
        if (!('speechSynthesis' in window)) return [];
        try {
            allVoicesCache = window.speechSynthesis.getVoices() || [];
        } catch (e) {
            allVoicesCache = [];
        }
        return allVoicesCache;
    }

    if ('speechSynthesis' in window) {
        loadSystemVoices();
        try {
            window.speechSynthesis.onvoiceschanged = () => {
                loadSystemVoices();
            };
        } catch (e) {}
    }

    function getBestZoneVoice() {
        const cfg = getZoneConfig();
        const voices = allVoicesCache.length ? allVoicesCache : loadSystemVoices();
        const zoneVoices = voices.filter(v => v && v.lang && v.lang.toLowerCase().startsWith(cfg.speechLangPrefix));
        if (!zoneVoices.length) return null;
        return (
            zoneVoices.find(v => new RegExp(cfg.defaultSpeechLang, 'i').test(v.lang) && cfg.preferredVoices.test(v.name)) ||
            zoneVoices.find(v => new RegExp(cfg.defaultSpeechLang, 'i').test(v.lang)) ||
            zoneVoices[0]
        );
    }

    function sanitizeSpeechText(raw, stripTranslation = true) {
        if (!raw) return '';
        let txt = String(raw)
            .replace(/<[^>]*>?/gm, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&quot;/gi, '"')
            .replace(/&#39;|&apos;/gi, "'");

        if (stripTranslation && /\s+[—–]\s+/.test(txt)) {
            const parts = txt.split(/\s+[—–]\s+/);
            if (parts[0] && parts[0].trim().length > 0) {
                txt = parts[0];
            }
        }

        txt = txt
            .replace(/[’‘`´]/g, "'")
            .replace(/[“”«»]/g, ' ')
            .replace(/\s*\((qqn|qc|qch|q\.|qqch\.|sb|sth)\)\s*/gi, ' ')
            .replace(/…/g, '.')
            .replace(/\s+/g, ' ')
            .trim();

        return txt;
    }

    function splitTextIntoSpeechChunks(text, maxLen = 175) {
        let rest = String(text || '').replace(/\s+/g, ' ').trim();
        const chunks = [];
        const limit = Math.max(2, Math.floor(Number(maxLen) || 175));
        while (rest.length > limit) {
            const prefix = rest.slice(0, limit + 1);
            // Prefer a sentence boundary; otherwise split at a word boundary.
            const sentenceEnds = [...prefix.matchAll(/[.!?…;](?=\s)/g)].map(m => m.index + 1);
            let cut = sentenceEnds.at(-1) || prefix.lastIndexOf(' ');
            if (cut <= 0 || cut > limit) cut = limit;
            // Avoid splitting a UTF-16 surrogate pair in the long-token fallback.
            if (/[\uD800-\uDBFF]/.test(rest[cut - 1]) && /[\uDC00-\uDFFF]/.test(rest[cut])) cut--;
            chunks.push(rest.slice(0, cut).trim());
            rest = rest.slice(cut).trimStart();
        }
        if (rest) chunks.push(rest);
        return chunks;
    }

    function clearReadingKeepAlive() {
        if (readingKeepAliveTimer) {
            clearInterval(readingKeepAliveTimer);
            readingKeepAliveTimer = null;
        }
    }

    function clearVocabSpeechTimer() {
        if (vocabSpeechFallbackTimer) {
            clearTimeout(vocabSpeechFallbackTimer);
            vocabSpeechFallbackTimer = null;
        }
    }

    function updateReadingAudioUI(statusText) {
        const btnPlay = document.getElementById('btnReadPlayPause');
        const btnStop = document.getElementById('btnReadStop');
        const statusEl = document.getElementById('readingAudioStatus');
        if (btnPlay) {
            if (isReadingAudioPlaying && !readingAudioPaused) {
                btnPlay.innerHTML = `${requinIcon('pause')} Tạm dừng`;
                btnPlay.classList.remove('btn-blue');
                btnPlay.classList.add('btn-orange');
            } else if (isReadingAudioPlaying && readingAudioPaused) {
                btnPlay.innerHTML = `${requinIcon('play')} Tiếp tục đọc`;
                btnPlay.classList.remove('btn-orange');
                btnPlay.classList.add('btn-blue');
            } else {
                btnPlay.innerHTML = `${requinIcon('volume-2')} Nghe đọc bài`;
                btnPlay.classList.remove('btn-orange');
                btnPlay.classList.add('btn-blue');
            }
        }
        if (btnStop) {
            btnStop.style.display = isReadingAudioPlaying ? 'inline-flex' : 'none';
        }
        if (statusEl && statusText !== undefined) {
            studioFeedback.status(statusEl,statusText.replace(/^(?:⚠️|✅|⏸️|🎙️)\s*/,''),statusText.startsWith('⚠️')?'warning':statusText.startsWith('✅')?'success':'info');
        }
    }

    function stopReadingAudio(silent = false) {
        clearReadingKeepAlive();
        clearVocabSpeechTimer();
        readingChunksQueue = [];
        readingChunkIndex = 0;
        isReadingAudioPlaying = false;
        readingAudioPaused = false;
        currentReadingUtterance = null;
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (e) {}
        }
        if (!silent) updateReadingAudioUI('');
    }

    function speakNextReadingChunk() {
        if (!isReadingAudioPlaying || readingAudioPaused) return;
        if (readingChunkIndex >= readingChunksQueue.length) {
            stopReadingAudio(true);
            updateReadingAudioUI('✅ Đã đọc xong toàn bài');
            setTimeout(() => {
                const st = document.getElementById('readingAudioStatus');
                if (st && !isReadingAudioPlaying && !readingAudioPaused) st.textContent = '';
            }, 3000);
            return;
        }

        const cfg = getZoneConfig();
        const chunkText = readingChunksQueue[readingChunkIndex];
        const utter = new SpeechSynthesisUtterance(chunkText);
        currentReadingUtterance = utter;
        const voice = getBestZoneVoice();
        if (voice) utter.voice = voice;
        utter.lang = voice ? voice.lang : cfg.defaultSpeechLang;
        utter.rate = readingSpeechRate;
        utter.pitch = 1.0;

        updateReadingAudioUI(`🎙️ Đang đọc đoạn ${readingChunkIndex + 1}/${readingChunksQueue.length}...`);

        utter.onend = () => {
            if (!isReadingAudioPlaying || readingAudioPaused) return;
            readingChunkIndex++;
            speakNextReadingChunk();
        };

        utter.onerror = (ev) => {
            if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) return;
            stopReadingAudio(true);
            updateReadingAudioUI('⚠️ Trình duyệt chưa hỗ trợ giọng đọc tự động cho ngôn ngữ này.');
        };

        try {
            window.speechSynthesis.speak(utter);
        } catch (e) {
            stopReadingAudio(true);
            updateReadingAudioUI('⚠️ Không thể khởi chạy bộ đọc âm thanh.');
        }
    }

    function toggleReadingPassageAudio(idx) {
        if (!('speechSynthesis' in window)) {
            updateReadingAudioUI('⚠️ Trình duyệt không hỗ trợ đọc văn bản (Web Speech API).');
            return;
        }

        if (isReadingAudioPlaying) {
            if (!readingAudioPaused) {
                readingAudioPaused = true;
                try { window.speechSynthesis.pause(); } catch (e) {}
                updateReadingAudioUI('⏸️ Đã tạm dừng');
            } else {
                readingAudioPaused = false;
                try { window.speechSynthesis.resume(); } catch (e) {}
                updateReadingAudioUI(`🎙️ Đang đọc đoạn ${readingChunkIndex + 1}/${readingChunksQueue.length}...`);
                setTimeout(() => {
                    if (isReadingAudioPlaying && !readingAudioPaused && !window.speechSynthesis.speaking) {
                        speakNextReadingChunk();
                    }
                }, 250);
            }
            return;
        }

        const lesson = getActiveArchive().find(x => x.id === getSelectedLessonId());
        if (!lesson || !lesson.readingTests || !lesson.readingTests[idx]) return;
        const test = lesson.readingTests[idx];
        const rawText = sanitizeSpeechText([test.passageTitle, ...(test.paragraphs || [])].join('. '), false);
        if (!rawText) return;

        stopReadingAudio(true);
        loadSystemVoices();
        readingChunksQueue = splitTextIntoSpeechChunks(rawText, 175);
        readingChunkIndex = 0;
        isReadingAudioPlaying = true;
        readingAudioPaused = false;

        clearReadingKeepAlive();
        readingKeepAliveTimer = setInterval(() => {
            if (isReadingAudioPlaying && !readingAudioPaused && window.speechSynthesis.speaking) {
                try {
                    window.speechSynthesis.pause();
                    window.speechSynthesis.resume();
                } catch (e) {}
            }
        }, 10000);

        setTimeout(() => {
            if (isReadingAudioPlaying) speakNextReadingChunk();
        }, 80);
    }

    function changeReadingRate(val) {
        readingSpeechRate = parseFloat(val) || 0.92;
        if (isReadingAudioPlaying) {
            const savedIdx = readingChunkIndex;
            const savedQueue = [...readingChunksQueue];
            stopReadingAudio(true);
            readingChunksQueue = savedQueue;
            readingChunkIndex = savedIdx;
            isReadingAudioPlaying = true;
            readingAudioPaused = false;
            setTimeout(() => speakNextReadingChunk(), 80);
        }
    }

    function speakTargetLanguage(text, rate = 0.92, stripTranslation = true) {
        if (!('speechSynthesis' in window)) { studioFeedback.toast('warning','Không thể phát âm thanh','Trình duyệt này chưa hỗ trợ giọng đọc tự động.'); return; }
        const cleanText = sanitizeSpeechText(text, stripTranslation);
        if (!cleanText) return;

        const cfg = getZoneConfig();
        clearReadingKeepAlive();
        clearVocabSpeechTimer();
        readingChunksQueue = [];
        readingChunkIndex = 0;
        isReadingAudioPlaying = false;
        readingAudioPaused = false;
        updateReadingAudioUI('');

        try {
            window.speechSynthesis.cancel();
        } catch (e) {}

        loadSystemVoices();
        const chunks = splitTextIntoSpeechChunks(cleanText, 180);
        let idx = 0;
        const activeSession = {};
        currentReadingUtterance = activeSession;

        function playNext() {
            if (currentReadingUtterance !== activeSession || idx >= chunks.length) return;
            const utter = new SpeechSynthesisUtterance(chunks[idx]);
            activeSession.utter = utter;

            const voice = getBestZoneVoice();
            if (voice) {
                utter.voice = voice;
                utter.lang = voice.lang;
            } else {
                utter.lang = cfg.defaultSpeechLang;
            }
            utter.rate = rate;
            utter.pitch = 1.0;

            let advanced = false;
            const goNext = () => {
                if (advanced || currentReadingUtterance !== activeSession) return;
                advanced = true;
                clearVocabSpeechTimer();
                idx++;
                playNext();
            };

            utter.onend = goNext;
            utter.onerror = (ev) => {
                if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) {
                    clearVocabSpeechTimer();
                    return;
                }
                goNext();
            };

            const estimatedMs = Math.max(1800, chunks[idx].length * 110 + 1200);
            vocabSpeechFallbackTimer = setTimeout(() => {
                if (currentReadingUtterance === activeSession && !advanced) {
                    goNext();
                }
            }, estimatedMs);

            try {
                window.speechSynthesis.speak(utter);
                if (window.speechSynthesis.paused) {
                    window.speechSynthesis.resume();
                }
            } catch (e) {
                goNext();
            }
        }

        setTimeout(playNext, 70);
    }

    function speakVocabElement(btnEl) {
        if (!btnEl) return;
        const encoded = btnEl.getAttribute('data-speak') || '';
        if (!encoded) return;
        try {
            speakTargetLanguage(decodeURIComponent(encoded));
        } catch (e) {
            speakTargetLanguage(encoded);
        }
    }

