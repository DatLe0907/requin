    // =========================================================================
    // TRÌNH ĐỌC & PARSE FILE WORD (.DOCX) CHO CẢ 2 KHU PHÁP & ANH
    // =========================================================================
    let parsedDocxDraft = null;
    let docxRequest = 0;

    function openDocxUploadModal() {
        speaking.cancel();
        const cfg = getZoneConfig();
        studioFeedback.open('docxUploadBackdrop',closeDocxUploadModal);
        document.getElementById('docxErrorBox').style.display = 'none';
        document.getElementById('docxPreviewBox').style.display = 'none';
        document.getElementById('docxMetaForm').hidden = true;
        document.getElementById('docxFileInput').value = '';
        document.getElementById('uploadModalTitleText').textContent = `Nhập bài học · ${cfg.name}`;
        parsedDocxDraft = null;
        docxRequest++; document.getElementById('docxLoading').hidden=true;
        renderCustomLessonsManager();
    }

    function closeDocxUploadModal() {
        docxRequest++; document.getElementById('docxLoading').hidden=true;
        studioFeedback.close('docxUploadBackdrop');
    }

    document.addEventListener('DOMContentLoaded', () => {
        const dz = document.getElementById('docxDropzone');
        if (!dz) return;
        dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
        dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
        dz.addEventListener('drop', (e) => {
            e.preventDefault();
            dz.classList.remove('dragover');
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleDocxFileSelected(e.dataTransfer.files[0]);
            }
        });
    });

    function renderCustomLessonsManager() {
        const cfg = getZoneConfig();
        const mgr = document.getElementById('customLessonsManager');
        const listEl = document.getElementById('customLessonsList');
        const headingEl = document.getElementById('customMgrHeading');
        if (headingEl) headingEl.textContent = `Bài học đã nhập · ${cfg.name}`;

        try {
            const all = readCustomLessonsStrict(cfg.code);
            const list = Array.isArray(all) ? all.filter(item => { try { validateLesson(item, cfg.code); return true; } catch { return false; } }) : [];
            if (!Array.isArray(list) || list.length === 0) {
                mgr.style.display = 'block';
                listEl.innerHTML = `<div class="muted">${Array.isArray(all) && all.length ? 'Bài cũ chưa đạt kiểm tra dữ liệu. Hãy sao lưu JSON, sửa định dạng và nhập lại.' : `Chưa có bài học tự nhập nào trong ${cfg.name}.`}</div>`;
                return;
            }
            mgr.style.display = 'block';
            listEl.innerHTML = list.map(item => `
                <div class="custom-lesson-chip">
                    <span><strong>${escapeLearningHtml(item.dayCode)}</strong> (${escapeLearningHtml(item.dateLabel)}) — ${escapeLearningHtml(item.topicName)}</span>
                    <button type="button" class="btn-del-custom" onclick="deleteCustomLesson('${item.id}')">Xóa</button>
                </div>
            `).join('') + (all.length > list.length ? '<p class="notice" data-tone="warning">Một số bài cũ chưa đạt kiểm tra dữ liệu. Hãy sao lưu JSON để sửa và nhập lại.</p>' : '');
        } catch (e) {
            // Keep the backup controls accessible even when the saved JSON is damaged.
            mgr.style.display = 'block';
            listEl.textContent = 'Kho bài cũ lỗi định dạng. Hãy sao lưu trước khi ghi mới.';
        }
    }

    function exportCustomLessonsJson() {
        const cfg = getZoneConfig();
        try {
            const raw = localStorage.getItem(cfg.storageKey) ?? '[]';
            const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `web_ngoai_ngu_${cfg.code}_backup_${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            studioFeedback.toast('success','Đã tạo file sao lưu','File JSON được gửi tới trình tải xuống của trình duyệt.');
        } catch (e) {
            studioFeedback.toast('error','Không thể sao lưu',e.message);
        }
    }

    async function importCustomLessonsJson(file) {
        if (!file) return;
        const cfg = getZoneConfig();
        document.getElementById('jsonRestoreInput').value='';
        try {
            if (file.size > 10 * 1024 * 1024) throw new Error('File JSON vượt quá 10 MB.');
            const parsed = JSON.parse(await file.text());
            validateLessonBatch(parsed, cfg.code);
            const clashes = parsed.filter(l => cfg.archive.some(existing => existing.id === l.id));
            if (clashes.length && !(await studioFeedback.confirm({title:'Thay thế bài học trùng ngày?',message:`Có ${clashes.length} bài trùng ngày. Thao tác này sẽ thay thế các bài cũ.`,action:'Thay thế',danger:true}))) return;
            saveLessonBatch(cfg.code, parsed);
            renderCustomLessonsManager();
            if (activeZoneCode === cfg.code) switchLanguageZone(cfg.code);
            studioFeedback.toast('success','Khôi phục thành công',`Đã thêm ${parsed.length} bài học vào ${cfg.name}.`);
        } catch (e) {
            studioFeedback.toast('error','Không thể khôi phục JSON',e.message);
        }
    }

    async function deleteCustomLesson(lessonId) {
        const cfg = getZoneConfig();
        try {
            const list = readCustomLessonsStrict(cfg.code);
            const item=list.find(x=>x?.id===lessonId); if(!item)return;
            if(!(await studioFeedback.confirm({title:'Xóa bài học đã nhập?',message:`Bài “${item.topicName}” sẽ bị xóa khỏi kho cá nhân trên thiết bị này.`,action:'Xóa bài học',danger:true})))return;
            const latest=readCustomLessonsStrict(cfg.code);
            const updated = latest.filter(x => x?.id !== lessonId);
            localStorage.setItem(cfg.storageKey, JSON.stringify(updated));
            localStorage.removeItem(`${cfg.learnedPrefix}${lessonId}`);
            loadCustomLessonsForZone(cfg.code);

            if (getSelectedLessonId() === lessonId) {
                const nextId = cfg.archive.find(isLessonUnlocked)?.id || null;
                setSelectedLessonId(nextId);
            }
            syncYearMonthDropdowns();
            applyArchiveFilter();
            if (getSelectedLessonId()) {
                loadLesson(getSelectedLessonId());
            } else {
                renderEmptyZoneWorkspace();
            }
            renderCustomLessonsManager();
            studioFeedback.toast('success','Đã xóa bài học');
        } catch (e) {
            console.error(e);
            studioFeedback.toast('error','Không thể xóa bài học',e.message);
        }
    }

    function cleanCellText(el) {
        if (!el) return '';
        const clone = el.cloneNode(true);
        clone.querySelectorAll('p, div, br, li, tr').forEach(node => {
            if (node.tagName === 'BR') {
                node.replaceWith('\n');
            } else {
                node.appendChild(document.createTextNode('\n'));
            }
        });
        return (clone.textContent || '').replace(/\r/g, '').replace(/\n{2,}/g, '\n').trim();
    }

    function readSpeakingTables(tables) {
        const prompts = [];
        const lessonTables = [];

        for (const [index, table] of tables.entries()) {
            const rows = Array.from(table.querySelectorAll('tr'));
            const heading = cleanCellText(rows[0]?.querySelector('th, td')).normalize('NFC').toUpperCase();
            if (index < 2 || (heading !== 'TẬP NÓI' && heading !== 'SPEAKING')) {
                lessonTables.push(table);
                continue;
            }
            for (const row of rows.slice(1)) {
                const [label, text, ipa = '', tip = ''] = Array.from(row.querySelectorAll('th, td'), cleanCellText);
                const kind = label?.normalize('NFC').toLowerCase();
                const type = { 'từ': 'word', 'word': 'word', 'câu': 'sentence', 'sentence': 'sentence' }[kind];
                if ((type === 'word' || type === 'sentence') && text?.trim()) prompts.push({ type, text, ipa, tip });
            }
        }
        return { lessonTables, prompts };
    }

    function parseWordHtmlToLesson(htmlString, fileName) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlString, 'text/html');
        const { lessonTables: tables, prompts: speakingPrompts } = readSpeakingTables(doc.querySelectorAll('table'));

        if (tables.length < 6) {
            throw new Error('File Word chưa đúng cấu trúc bảng chuẩn của đề luyện tập (cần bảng tiêu đề, bảng từ vựng, bảng ngữ pháp, bài đọc và đáp án).');
        }

        // 1. Extract metadata from Banner Table (tables[0])
        const bannerText = cleanCellText(tables[0]);
        const declaredLanguage = bannerText.match(/(?:Study language|Language)\s*:\s*(English|French)\b/i)?.[1]?.toLowerCase();
        const declaredZone = declaredLanguage === 'english' ? 'en' : declaredLanguage === 'french' ? 'fr' : null;
        let detectedLevel = (declaredZone || activeZoneCode) === 'en' ? 'B2' : 'B1';
        let dayCode = `Ngày 01 (${detectedLevel})`;

        const mDay = bannerText.match(/(?:NGÀY|DAY)\s*(\d+)\s*\((?:TRÌNH ĐỘ\s*|LEVEL\s*)?(A1|A2|B1|B2|C1|C2)\)/i)
            || bannerText.match(/(?:Ngày|Day)\s*(\d+)\s*\((A1|A2|B1|B2|C1|C2)\)/i);
        if (mDay) {
            detectedLevel = mDay[2].toUpperCase();
            dayCode = `Ngày ${mDay[1].padStart(2, '0')} (${detectedLevel})`;
        } else {
            const mLvlOnly = bannerText.match(/\b(A1|A2|B1|B2|C1|C2)\b/i);
            if (mLvlOnly) detectedLevel = mLvlOnly[1].toUpperCase();
            const mNum = bannerText.match(/(?:NGÀY|DAY)\s*(\d+)/i);
            if (mNum) dayCode = `Ngày ${mNum[1].padStart(2, '0')} (${detectedLevel})`;
            else dayCode = `Ngày 01 (${detectedLevel})`;
        }

        // Date extraction
        let isoDate = new Date().toISOString().slice(0, 10);
        const mDateVN = bannerText.match(/(\d{2})\/(\d{2})\/(\d{4})/) || fileName.match(/(\d{2})[_-](\d{2})[_-](\d{4})/);
        if (mDateVN) {
            isoDate = `${mDateVN[3]}-${mDateVN[2]}-${mDateVN[1]}`;
        } else {
            const mDateISO = bannerText.match(/(\d{4})-(\d{2})-(\d{2})/) || fileName.match(/(\d{4})[_-](\d{2})[_-](\d{2})/);
            if (mDateISO) isoDate = `${mDateISO[1]}-${mDateISO[2]}-${mDateISO[3]}`;
        }

        // Topic name extraction
        let topicName = 'Chủ đề cập nhật từ file Word';
        const mTheme = bannerText.match(/(?:Thème|Topic|Chủ đề)\s*:\s*(.+)/i);
        if (mTheme) {
            topicName = mTheme[1].trim();
        } else {
            const lines = bannerText.split(/\n+/).map(s => s.trim()).filter(Boolean);
            if (lines.length > 1) topicName = lines[lines.length - 1];
        }

        // 2. Parse Vocabulary Table (tables[1])
        const vTable = tables[1];
        const vRows = Array.from(vTable.querySelectorAll('tr'));
        const vocabulary = [];

        function pushVocabEntry(rawWord, phonetic, meaning) {
            if (!rawWord || !meaning) return;
            let word = rawWord.trim();
            let pos = 'n.';
            const mPos = word.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
            if (mPos) {
                word = mPos[1].trim();
                pos = mPos[2].trim();
            }
            vocabulary.push({
                id: vocabulary.length + 1,
                word: word,
                phonetic: (phonetic || '/.../').trim(),
                pos: pos,
                level: detectedLevel,
                meaning: meaning.trim(),
                exampleFr: `${word} — ${meaning.trim()}`,
                exampleVi: `Từ vựng trọng tâm (${pos}) • Trình độ ${detectedLevel}`
            });
        }

        if (vRows.length > 1) {
            const firstDataCols = vRows[1].querySelectorAll('td, th').length;
            const headers = Array.from(vRows[0].querySelectorAll('td, th'), cleanCellText).map(s=>s.toLowerCase());
            const structured = headers.join('|') === 'word|part of speech|ipa|meaning|example|example translation';
            if (structured) {
                for (const row of vRows.slice(1)) {
                    const [word='', pos='', phonetic='', meaning='', example='', translation=''] = Array.from(row.querySelectorAll('td, th'),cleanCellText);
                    if (!word && !meaning && !example) continue;
                    if (!word || !meaning || !pos) throw new Error('Each vocabulary row requires a word, part of speech and meaning.');
                    vocabulary.push({id:vocabulary.length+1,word,pos,phonetic,level:detectedLevel,meaning,exampleFr:example||word,exampleVi:translation});
                }
            } else if (firstDataCols >= 6) {
                const leftList = [];
                const rightList = [];
                for (let r = 1; r < vRows.length; r++) {
                    const cells = Array.from(vRows[r].querySelectorAll('td, th')).map(cleanCellText);
                    if (cells[0]) leftList.push([cells[0], cells[1], cells[2]]);
                    if (cells[3]) rightList.push([cells[3], cells[4], cells[5]]);
                }
                [...leftList, ...rightList].forEach(item => pushVocabEntry(item[0], item[1], item[2]));
            } else if (firstDataCols >= 4) {
                for (let r = 1; r < vRows.length; r++) {
                    const cells = Array.from(vRows[r].querySelectorAll('td, th')).map(cleanCellText);
                    if (cells[0]) {
                        vocabulary.push({
                            id: vocabulary.length + 1,
                            word: cells[0],
                            phonetic: cells[2] || '/.../',
                            pos: (cells[1] || 'n.').replace(/[()]/g, ''),
                            level: detectedLevel,
                            meaning: cells[3] || '',
                            exampleFr: `${cells[0]} — ${cells[3] || ''}`,
                            exampleVi: `Từ vựng trọng tâm • Trình độ ${detectedLevel}`
                        });
                    }
                }
            }
        }

        if (vocabulary.length === 0) {
            throw new Error('Không đọc được danh sách từ vựng trong bảng Từ vựng (bảng số 2).');
        }

        // Helper to parse Corrigé / Answer Key block
        function parseCorrigeText(corrText) {
            const map = {};
            const chunks = corrText.split(/(?=(?:Câu|Question|Q)\s*\d+\s*:)/i);
            chunks.forEach(chunk => {
                const m = chunk.match(/(?:Câu|Question|Q)\s*(\d+)\s*:\s*([A-D])\.\s*(.*?)(?:\s*[—–-]\s*(.*))?$/is);
                if (m) {
                    const qNum = parseInt(m[1], 10);
                    const ansLetter = m[2].toUpperCase();
                    const ansIdx = ['A', 'B', 'C', 'D'].indexOf(ansLetter);
                    const explain = (m[4] || m[3] || '').replace(/\|\s*$/, '').trim();
                    if (Object.hasOwn(map,qNum)) throw new Error(`Đáp án câu ${qNum} bị trùng.`);
                    map[qNum] = { answer: ansIdx, explain: explain || 'Xem phương án đúng được hiển thị.' };
                }
            });
            return map;
        }

        function parseGrammarTable(gTbl, corrMap) {
            const cells = Array.from(gTbl.querySelectorAll('td, th'));
            const questions = [];
            cells.forEach((cell, idx) => {
                const raw = cleanCellText(cell);
                if (!raw) return;
                const mSplit = raw.match(/^(?:Question\s*|Câu\s*)?(\d+)\.\s*([\s\S]*?)\n+\s*A\.\s*([\s\S]*?)\s+B\.\s*([\s\S]*?)\s+C\.\s*([\s\S]*?)\s+D\.\s*([\s\S]*)$/i);
                if (mSplit) {
                    const qNum = parseInt(mSplit[1], 10);
                    const stem = `${qNum}. ${mSplit[2].trim()}`;
                    const opts = [mSplit[3].trim(), mSplit[4].trim(), mSplit[5].trim(), mSplit[6].trim()];
                    const corr = corrMap[qNum];
                    if (!corr) throw new Error(`Thiếu đáp án Ngữ pháp câu ${qNum}.`);
                    questions.push({ q: stem, options: opts, answer: corr.answer, explain: corr.explain });
                } else {
                    const lines = raw.split(/\n+/).map(s => s.trim()).filter(Boolean);
                    if (lines.length >= 2) {
                        const qMatch = lines[0].match(/^(?:Question\s*|Câu\s*)?(\d+)\.\s*(.*)$/i);
                        const qNum = qMatch ? parseInt(qMatch[1], 10) : (idx + 1);
                        const stem = qMatch ? `${qNum}. ${qMatch[2]}` : `${qNum}. ${lines[0]}`;
                        const optLine = lines.slice(1).join(' ');
                        const mOpts = optLine.match(/A\.\s*(.*?)\s+B\.\s*(.*?)\s+C\.\s*(.*?)\s+D\.\s*(.*)$/i);
                        if (!mOpts) throw new Error(`Câu Ngữ pháp ${qNum} thiếu phương án A–D.`);
                        const opts = [mOpts[1].trim(), mOpts[2].trim(), mOpts[3].trim(), mOpts[4].trim()];
                        const corr = corrMap[qNum];
                    if (!corr) throw new Error(`Thiếu đáp án Ngữ pháp câu ${qNum}.`);
                        questions.push({ q: stem, options: opts, answer: corr.answer, explain: corr.explain });
                    }
                }
            });
            return questions;
        }

        function parseReadingTables(passageTbl, qTbl, corrMap) {
            const pParas = Array.from(passageTbl.querySelectorAll('p')).map(cleanCellText).filter(Boolean);
            const passageTitle = pParas[0] || 'Reading Comprehension Passage';
            const paragraphs = pParas.length > 1 ? pParas.slice(1) : [cleanCellText(passageTbl)];

            const qCells = Array.from(qTbl.querySelectorAll('td, th'));
            const questions = [];
            qCells.forEach((cell, idx) => {
                const lines = cleanCellText(cell).split(/\n+/).map(s => s.trim()).filter(Boolean);
                if (lines.length >= 2) {
                    const qMatch = lines[0].match(/^(?:Question\s*|Câu\s*)?(\d+)\.\s*(.*)$/i);
                    const qNum = qMatch ? parseInt(qMatch[1], 10) : (idx + 9);
                    const stem = `${idx + 1}. ${qMatch ? qMatch[2] : lines[0]}`;
                    const optionText = lines.slice(1).join(' ');
                    const match = optionText.match(/^A\.\s*(.*?)\s+B\.\s*(.*?)\s+C\.\s*(.*?)\s+D\.\s*(.*)$/i);
                    if (!match) throw new Error(`Câu Đọc hiểu ${qNum} thiếu phương án A–D theo đúng thứ tự.`);
                    const opts = match.slice(1).map(x=>x.trim());
                    const corr = corrMap[qNum];
                    if (!corr) throw new Error(`Thiếu đáp án Đọc hiểu câu ${qNum}.`);
                    questions.push({ q: stem, options: opts.slice(0, 4), answer: corr.answer, explain: corr.explain });
                }
            });

            return {
                passageTitle,
                paragraphs,
                glossary: vocabulary.slice(0, 4).map(v => `${v.word}: ${v.meaning}`),
                questions
            };
        }

        const grammarTests = [];
        const readingTests = [];
        const dayNumStr = (dayCode.match(/\d+/) || ['01'])[0];

        let tblCursor = 2;
        let setIdx = 0;
        if ((tables.length - 2) % 4 !== 0) throw new Error('Mỗi bộ đề cần đủ bốn bảng: Ngữ pháp, Bài đọc, Câu hỏi đọc hiểu, Đáp án.');
        while (tblCursor + 3 < tables.length) {
            const gTbl = tables[tblCursor];
            const pTbl = tables[tblCursor + 1];
            const rQTbl = tables[tblCursor + 2];
            const cTbl = tables[tblCursor + 3];

            const corrMap = parseCorrigeText(cleanCellText(cTbl));
            const gQuestions = parseGrammarTable(gTbl, corrMap);
            const rParsed = parseReadingTables(pTbl, rQTbl, corrMap);

            if (gQuestions.length > 0) {
                const isMain = setIdx === 0;
                grammarTests.push({
                    id: `d${dayNumStr}-g${setIdx + 1}`,
                    shortLabel: isMain ? `Đề Chính (${detectedLevel})` : `Đề Bổ Sung 0${setIdx} (${detectedLevel})`,
                    title: isMain ? `Bài tập Ngữ pháp & Từ vựng — ${dayCode}` : `Bài tập Bổ sung 0${setIdx} — ${dayCode}`,
                    level: detectedLevel,
                    theoryTitle: `Trọng tâm Ngữ pháp & Từ vựng — ${topicName.split('(')[0].trim()}`,
                    theoryRule: `Áp dụng từ vựng và cấu trúc ngữ pháp trình độ ${detectedLevel} theo chủ đề bài học:`,
                    theoryFormula: `• <b>Chủ đề:</b> ${topicName}<br>• <b>Số lượng:</b> ${gQuestions.length} câu trắc nghiệm kèm giải thích chi tiết.`,
                    questions: gQuestions
                });
            }

            if (rParsed.questions.length > 0) {
                const isMain = setIdx === 0;
                readingTests.push({
                    id: `d${dayNumStr}-r${setIdx + 1}`,
                    shortLabel: isMain ? `Bài Đọc Chính (${detectedLevel})` : `Bài Đọc Bổ Sung 0${setIdx} (${detectedLevel})`,
                    title: `${isMain ? 'Đọc hiểu chính' : 'Đọc hiểu bổ sung 0' + setIdx}: ${rParsed.passageTitle}`,
                    type: `${isMain ? 'Reading Comprehension' : 'Supplementary Reading'} • Trình độ ${detectedLevel}`,
                    passageTitle: rParsed.passageTitle,
                    paragraphs: rParsed.paragraphs,
                    glossary: rParsed.glossary,
                    questions: rParsed.questions
                });
            }

            tblCursor += 4;
            setIdx++;
        }

        if (grammarTests.length === 0 || readingTests.length === 0) {
            throw new Error('Không trích xuất được câu hỏi Ngữ pháp hoặc Đọc hiểu. Vui lòng dùng đúng mẫu file Word chuẩn.');
        }

        const [y, m, d] = isoDate.split('-');
        return {
            id: isoDate,
            year: y,
            month: m,
            monthLabel: `Tháng ${parseInt(m, 10)}, ${y}`,
            dateLabel: `${d}/${m}/${y}`,
            dayCode: dayCode,
            cefrLevel: detectedLevel,
            topicKey: 'work-society',
            topicName: topicName,
            forceUnlocked: true,
            vocabulary: vocabulary,
            grammarTests: grammarTests,
            readingTests: readingTests,
            speakingPrompts: speakingPrompts,
            ...(declaredZone ? {studyLanguage:declaredZone} : {})
        };
    }

    async function handleDocxFileSelected(file) {
        if (!file) return;
        const request=++docxRequest;
        const loading=document.getElementById('docxLoading'); loading.hidden=true;
        const errBox = document.getElementById('docxErrorBox');
        const prevBox = document.getElementById('docxPreviewBox');
        const metaForm = document.getElementById('docxMetaForm');
        errBox.style.display = 'none';
        prevBox.style.display = 'none';
        metaForm.hidden = true;
        parsedDocxDraft=null;

        if (!file.name.toLowerCase().endsWith('.docx')) {
            errBox.innerHTML=`<div class="notice-title">${studioFeedback.icon('error')} Tệp không hợp lệ</div>`;errBox.append(document.createTextNode('Vui lòng chọn tệp Microsoft Word (.docx).'));
            errBox.style.display = 'block';
            return;
        }

        loading.hidden=false;
        try {
            if (file.size > 10 * 1024 * 1024) throw new Error('File Word vượt quá 10 MB.');
            const arrayBuffer = await file.arrayBuffer();
            if (typeof mammoth === 'undefined') {
                throw new Error('Thư viện đọc Word (mammoth.js) chưa tải xong. Vui lòng kiểm tra kết nối mạng và thử lại.');
            }
            const result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
            if(request!==docxRequest)return;
            const lessonObj = parseWordHtmlToLesson(result.value, file.name);
            const targetZone = lessonObj.studyLanguage || (['B2','C1','C2'].includes(lessonObj.cefrLevel) ? 'en' : lessonObj.cefrLevel === 'A2' ? 'fr' : activeZoneCode);
            validateLesson(lessonObj,targetZone);
            parsedDocxDraft = lessonObj;

            document.getElementById('upTargetZone').value = targetZone;
            document.getElementById('upCefrLevel').value = lessonObj.cefrLevel || (activeZoneCode === 'en' ? 'B2' : 'B1');
            document.getElementById('upLessonDate').value = lessonObj.id;
            document.getElementById('upDayCode').value = lessonObj.dayCode;
            document.getElementById('upTopicKey').value = lessonObj.topicKey;
            document.getElementById('upTopicName').value = lessonObj.topicName;
            document.getElementById('upUnlockMode').value = 'now';

            const totalG = lessonObj.grammarTests.reduce((s, t) => s + t.questions.length, 0);
            const totalR = lessonObj.readingTests.reduce((s, t) => s + t.questions.length, 0);

            prevBox.innerHTML = `
                <div class="notice-title">${studioFeedback.icon('success')} Đọc file Word thành công</div> <code>${escapeLearningHtml(file.name)}</code><br>
                • <strong>Từ vựng:</strong> ${lessonObj.vocabulary.length} từ kèm phiên âm IPA & nghĩa tiếng Việt<br>
                • <strong>Ngữ pháp:</strong> ${lessonObj.grammarTests.length} đề (${totalG} câu trắc nghiệm + giải thích)<br>
                • <strong>Đọc hiểu:</strong> ${lessonObj.readingTests.length} bài đọc (${totalR} câu hỏi + dẫn chứng)<br>
                • <strong>Tập nói:</strong> ${lessonObj.speakingPrompts.length ? `${lessonObj.speakingPrompts.length} mục soạn sẵn` : 'Tự chọn từ nội dung bài học'}
            `;
            prevBox.style.display = 'block';
            metaForm.hidden = false;
        } catch (err) {
            if(request!==docxRequest)return;
            console.error(err);
            errBox.innerHTML=`<div class="notice-title">${studioFeedback.icon('error')} Không thể đọc file Word</div>`;errBox.append(document.createTextNode(err.message || String(err)));
            errBox.style.display = 'block';
        } finally { if(request===docxRequest)loading.hidden=true; }
    }

    async function confirmImportDocxLesson() {
        if (!parsedDocxDraft) return;
        const targetZone = document.getElementById('upTargetZone').value || activeZoneCode;
        const cefrLevel = document.getElementById('upCefrLevel').value || 'B1';
        const isoDate = document.getElementById('upLessonDate').value || parsedDocxDraft.id;
        const [y, m, d] = isoDate.split('-');
        let dayCode = document.getElementById('upDayCode').value.trim() || parsedDocxDraft.dayCode;
        // Keep the displayed level consistent when the user changes CEFR in the form.
        const levelLabel = /\((A1|A2|B1|B2|C1|C2)\)/ig;
        dayCode = levelLabel.test(dayCode) ? dayCode.replace(levelLabel, `(${cefrLevel})`) : `${dayCode} (${cefrLevel})`;
        const topicKey = document.getElementById('upTopicKey').value;
        const topicName = document.getElementById('upTopicName').value.trim() || parsedDocxDraft.topicName;
        const unlockMode = document.getElementById('upUnlockMode').value;

        const updatedVocab = parsedDocxDraft.vocabulary.map(v => ({ ...v, level: cefrLevel }));
        const updatedGrammar = parsedDocxDraft.grammarTests.map(g => ({
            ...g,
            level: cefrLevel,
            shortLabel: g.shortLabel.replace(/\((A1|A2|B1|B2|C1|C2)\)/i, `(${cefrLevel})`)
        }));
        const updatedReading = parsedDocxDraft.readingTests.map(r => ({
            ...r,
            shortLabel: r.shortLabel.replace(/\((A1|A2|B1|B2|C1|C2)\)/i, `(${cefrLevel})`)
        }));

        const finalLesson = {
            ...parsedDocxDraft,
            studyLanguage: targetZone,
            id: isoDate,
            year: y,
            month: m,
            monthLabel: `Tháng ${parseInt(m, 10)}, ${y}`,
            dateLabel: `${d}/${m}/${y}`,
            dayCode: dayCode,
            cefrLevel: cefrLevel,
            topicKey: topicKey,
            topicName: topicName,
            forceUnlocked: (unlockMode === 'now'),
            vocabulary: updatedVocab,
            grammarTests: updatedGrammar,
            readingTests: updatedReading
        };

        try { validateLesson(finalLesson, targetZone); }
        catch (error) { const box = document.getElementById('docxErrorBox'); box.textContent = error.message; box.style.display = 'block'; return; }
        if (getZoneConfig(targetZone).archive.some(l=>l.id === finalLesson.id) && !(await studioFeedback.confirm({title:'Thay thế bài học cũ?',message:'Đã có bài học vào ngày này. Nội dung cũ sẽ được thay thế bằng tài liệu mới.',action:'Thay thế',danger:true}))) return;
        const ok = window.appendDailyLessonToZone(targetZone, finalLesson);
        if (ok) {
            closeDocxUploadModal();
            studioFeedback.toast('success','Đã lưu bài học',finalLesson.topicName);
            if (targetZone !== activeZoneCode) {
                switchLanguageZone(targetZone);
            }
            if (isLessonUnlocked(finalLesson)) {
                loadLesson(finalLesson.id);
            } else {
                applyArchiveFilter();
            }
        }
    }

