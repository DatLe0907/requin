// Presentation-only navigation and summaries. Learning keys and quiz engine stay unchanged.
let studioPage = 'dashboard';
let studioMode = 'vocab';
const studioModeNames = {vocab:'Từ vựng',grammar:'Ngữ pháp',reading:'Đọc hiểu',listening:'Listening',speaking:'Tập nói'};
const studioPageNames = {dashboard:'Tổng quan',library:'Kho bài học',review:'Ôn tập',mistakes:'Mistake notebook',insights:'Learning insights',lesson:'Bài học'};
function closeStudioNav() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');
    document.getElementById('menuToggle').setAttribute('aria-expanded','false');
}
function updateStudioNavigation() {
    document.querySelectorAll('.studio-nav[data-page]').forEach(b=>{
        const active=b.dataset.page===studioPage; b.classList.toggle('active',active);
        if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    });
    document.querySelectorAll('.nav-tab').forEach(b=>{
        const active=studioPage==='lesson'&&b.dataset.mode===studioMode; b.classList.toggle('active',active);
        if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    });
    document.querySelectorAll('.skill-tab').forEach(b=>{
        const active=b.dataset.skill===studioMode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
    });
    document.getElementById('pageLabel').textContent=studioPage==='lesson'?studioModeNames[studioMode]:studioPageNames[studioPage];
}
function showStudioPage(page, scroll=true) {
    if (!Object.hasOwn(studioPageNames,page)) return;
    speaking.cancel(); stopReadingAudio(true); stopListeningAudio();
    studioPage=page;
    if (page==='mistakes') resetMistakePractice();
    document.querySelectorAll('.studio-page').forEach(el=>{el.hidden=el.id!==`studio-${page}`;});
    closeStudioNav(); updateStudioNavigation();
    if(page==='library') applyArchiveFilter();
    else refreshStudio();
    if(scroll) window.scrollTo({top:0,behavior:'instant'});
}
function studioDueLessons() {
    return getActiveArchive().filter(isLessonUnlocked).map(lesson=>{
        const saved=lesson.vocabulary.filter(v=>learning.reviews[vocabKey(lesson,v)]);
        // Include cards previously learned in the legacy version even without a review schedule.
        const learned=getSavedLearned(lesson);
        const scheduled=lesson.vocabulary.filter(v=>learned.has(v.id)||saved.includes(v));
        return {lesson, due:scheduled.filter(v=>isReviewDue(lesson,v)).length, scheduled:scheduled.length};
    }).filter(r=>r.due>0);
}
function refreshStudio() {
    const archive=getActiveArchive(), due=studioDueLessons();
    document.getElementById('libraryNavCount').textContent=archive.length;
    document.getElementById('reviewNavCount').textContent=due.reduce((s,r)=>s+r.due,0);
    const mistakes=getMistakeEntries();
    document.getElementById('mistakeNavCount').textContent=mistakes.length;
    if(studioPage==='dashboard') renderStudioDashboard(due);
    if(studioPage==='mistakes') renderMistakeNotebook(mistakes);
    if(studioPage==='insights') renderLearningInsights(mistakes);
    if(studioPage==='review') renderStudioReview(due);
}
function studioTopicParts(value) {
    const text=String(value ?? '');
    // Most built-in lessons have a French title followed by its Vietnamese translation.
    const match=text.match(/^(.+?)\s+\(([^()]+)\)$/);
    return match ? {title:match[1],subtitle:match[2]} : {title:text,subtitle:''};
}
function studioProgress(p) {
    return `<div class="mini-progress" role="progressbar" aria-label="Tiến độ" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><span style="width:${p}%"></span></div>`;
}
function renderStudioDashboard(due) {
    const archive=getActiveArchive(), unlocked=archive.filter(isLessonUnlocked), lesson=activeLesson() || unlocked[0];
    const progress=unlocked.map(l=>getLessonProgress(l));
    const completed=progress.filter(p=>p.total&&p.done===p.total).length;
    const words=progress.reduce((s,p)=>s+p.vocab.done,0);
    const dueCount=due.reduce((s,r)=>s+r.due,0);
    const p=lesson?getLessonProgress(lesson):null;
    const topic=studioTopicParts(lesson?.topicName);
    const lang=activeZoneCode==='fr'?'Tiếng Pháp':'Tiếng Anh';
    const esc=escapeLearningHtml;
    const history=learning.history.filter(h=>h.key.startsWith(activeZoneCode+':')).slice(-4).reverse();
    const skillCards=lesson?[['vocab','Từ vựng','Ghi nhớ từ và cụm từ',p.vocab,'book-a'],['grammar','Ngữ pháp','Nắm vững cấu trúc câu',p.grammar,'notebook-pen'],['reading','Đọc hiểu','Đọc và nghe trong ngữ cảnh',p.reading,'book-open'],['listening','Listening','Train your listening comprehension',p.listening,'headphones'],['speaking','Tập nói','Nghe mẫu và luyện phát âm',null,'mic']].map(([mode,name,desc,stats,mark])=>`<button class="skill-card" onclick="switchMode('${mode}',document.querySelector('[data-mode=${mode}]'))"><span class="skill-mark mark-${mode}">${requinIcon(mark)}</span><div class="skill-card-body"><h3>${name}</h3><p>${desc}</p>${stats?`<div class="skill-card-meta"><span>${stats.done}/${stats.total} mục</span><b>${stats.total?Math.floor(stats.done/stats.total*100):0}%</b></div>${studioProgress(stats.total?Math.floor(stats.done/stats.total*100):0)}`:`<span class="skill-card-link">Bắt đầu luyện ${requinIcon('arrow-right')}</span>`}</div><span class="card-arrow" aria-hidden="true">${requinIcon('arrow-up-right')}</span></button>`).join(''):'';
    document.getElementById('studio-dashboard').innerHTML=`
      <div class="page-intro dashboard-intro"><div><p class="eyebrow">KHÔNG GIAN HỌC CÁ NHÂN</p><h1><span>Xin chào!</span> <span class="greeting-accent">Hôm nay học gì?</span></h1><p>Mỗi ngày một bước nhỏ, tiến gần hơn đến mục tiêu ngoại ngữ.</p></div><span class="date-tag">${new Intl.DateTimeFormat(globalThis.requinI18n?.locale || 'en',{weekday:'long',day:'numeric',month:'numeric',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())}</span></div>
      <div class="dashboard-hero"><div class="hero-copy"><div class="hero-kicker"><span class="live-dot"></span>${lang.toUpperCase()} · ${getZoneConfig().levelRange}</div><p class="hero-caption">${lesson?'BÀI HỌC ĐANG CHỌN':'BẮT ĐẦU HÀNH TRÌNH'}</p><h2>${lesson?`<span data-l10n-preserve>${esc(topic.title)}</span>`:'Tạo bài học đầu tiên của bạn'}</h2>${lesson&&topic.subtitle?`<p class="hero-translation">${esc(topic.subtitle)}</p>`:''}<p>${lesson?esc(lesson.dayCode)+' · '+esc(lesson.dateLabel):'Nhập tài liệu Word để biến nội dung của bạn thành bài học tương tác.'}</p>${p?`<div class="hero-progress">${studioProgress(p.percent)}<b>${p.percent}%</b></div>`:''}<div class="hero-actions"><button class="btn hero-button" onclick="${lesson?"switchMode(studioMode,document.querySelector('[data-mode='+studioMode+']'))":"openDocxUploadModal()"}">${lesson?'Tiếp tục học':'Nhập bài học'} <span aria-hidden="true">${requinIcon('arrow-right')}</span></button><button class="hero-link" onclick="showStudioPage('library')">Xem kho bài học</button></div></div><img class="hero-art" src="assets/icons/ocean.svg" alt="" width="450" height="320"></div>
      <section class="library-paths" aria-label="Choose how to learn"><button class="surface-card library-path" onclick="openLibrarySource('bundled')"><span class="library-source-icon">${requinIcon('book-open')}</span><span><strong>Requin courses</strong><small>${archive.filter(item=>isBundledLesson(item)).length} ready-made lessons</small></span><span class="path-arrow">${requinIcon('arrow-right')}</span></button><button class="surface-card library-path" onclick="openLibrarySource('personal')"><span class="library-source-icon">${requinIcon('folder-open')}</span><span><strong>My lessons</strong><small>Import and organise your own materials</small></span><span class="path-arrow">${requinIcon('arrow-right')}</span></button></section>
      <div class="stat-grid"><div class="stat-card"><span class="stat-icon stat-teal">${requinIcon('book-a')}</span><div><p>Từ đã thuộc</p><strong>${words}</strong><small>Trong ${lang.toLowerCase()}</small></div></div><div class="stat-card"><span class="stat-icon stat-blue">${requinIcon('circle-check')}</span><div><p>Bài hoàn thành</p><strong>${completed}<small> / ${unlocked.length}</small></strong><small>Bài đã mở khóa</small></div></div><button class="stat-card stat-button" onclick="showStudioPage('review')"><span class="stat-icon stat-amber">${requinIcon('history')}</span><div><p>Đến hạn ôn</p><strong>${dueCount}</strong><small>Xem lịch ôn tập ${requinIcon('arrow-right')}</small></div></button></div>
      ${lesson?`<div class="section-heading"><div><h2>Luyện tập theo kỹ năng</h2><p>Tiến độ trong bài đang chọn</p></div><button class="text-link" onclick="showStudioPage('library')">Đổi bài học ${requinIcon('arrow-right')}</button></div><div class="skill-grid">${skillCards}</div>`:''}
      ${learningSummaryMarkup()}
      <div class="dashboard-bottom"><section class="surface-card activity-card"><div class="section-heading"><h2>Hoạt động gần đây</h2><span class="muted">Kết quả quiz</span></div>${history.length?`<div class="activity-list">${history.map(h=>`<div class="activity-row"><div><b>${esc(h.title)}</b><small>${new Date(h.date).toLocaleDateString(globalThis.requinI18n?.locale || 'en')} · ${h.type==='grammar'?'Ngữ pháp':h.type==='listening'?'Listening':'Đọc hiểu'}</small></div><strong>${h.score}/${h.total}</strong></div>`).join('')}</div>`:'<p class="empty-activity">Chưa có bài quiz đã chấm. Kết quả sẽ xuất hiện tại đây sau khi bạn hoàn thành bài tập.</p>'}</section><section class="surface-card quick-card"><img src="assets/icons/brand.svg" alt="" width="48" height="48"><h2>Thử thách Cá Mập</h2><p>Ôn nhanh một câu hỏi từ bài đang học, nhận XP khi trả lời đúng lần đầu.</p><button class="btn btn-blue" onclick="openOwlInteractiveHub(\'quiz\')">Quiz nhanh ${requinIcon('arrow-right')}</button></section></div>`;
}
function renderStudioReview(due) {
    const count=due.reduce((s,r)=>s+r.due,0), esc=escapeLearningHtml;
    document.getElementById('studio-review').innerHTML=`<div class="page-intro"><div><p class="eyebrow">SPACED REPETITION</p><h1>Ôn tập thông minh</h1><p>Quay lại những từ đã học đúng thời điểm.</p></div><span class="date-tag">${getZoneConfig().levelRange}</span></div><div class="review-hero surface-card"><div><p class="eyebrow">LỊCH ÔN CỦA BẠN</p><h2>${count} từ đến hạn ôn</h2><p>Ôn các từ đã đánh dấu thuộc hoặc đã luyện trước đây. Khoảng cách ôn tiếp theo được tính từ câu trả lời của bạn.</p></div><div class="review-calendar" aria-hidden="true">${requinIcon('history')}</div></div><div class="section-heading"><h2>Bài cần ôn</h2><button class="text-link" onclick="showStudioPage('library')">Kho bài học ${requinIcon('arrow-right')}</button></div>${due.length?`<div class="review-list">${due.map(r=>`<article class="surface-card review-row"><div><span class="badge-cefr">${esc(getLessonLevel(r.lesson))}</span><h3>${esc(r.lesson.topicName)}</h3><p>${r.due} từ đến hạn · ${r.scheduled} từ đã lên lịch</p></div><button class="btn btn-primary" onclick="startStudioReview('${esc(r.lesson.id)}')">Ôn ngay ${requinIcon('arrow-right')}</button></article>`).join('')}</div>`:`<div class="surface-card empty-activity"><h3>Không có từ đến hạn lúc này</h3><p>Bắt đầu học từ vựng và đánh dấu đã thuộc để tạo lịch ôn. Các từ chưa từng học không được tính vào tổng này.</p><button class="btn btn-blue" onclick="showStudioPage('library')">Chọn bài học</button></div>`}`;
    document.getElementById('studio-review').insertAdjacentHTML('beforeend', `<section class="surface-card insight-total"><div><h3>Review by priority</h3><p>${getMistakeEntries().length} to practise</p></div><button class="btn btn-blue" onclick="showStudioPage('mistakes')">Review mistakes ${requinIcon('arrow-right')}</button></section>`);
}
function startStudioReview(id) {
    loadLesson(id); switchMode('vocab',document.querySelector('[data-mode=vocab]'));
    reviewDueOnly=true; studioScheduledReview=true; renderVocab();
}
let studioScheduledReview=false;
// Dialog Escape handling is centralized in feedback.js.
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeStudioNav();});
