from playwright.sync_api import sync_playwright
from pathlib import Path
import os
import tempfile
root=Path(__file__).resolve().parents[1]
output=Path(os.environ.get('REQUIN_SCREENSHOTS', tempfile.mkdtemp(prefix='requin-ui-')))
output.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':1440,'height':1050},device_scale_factor=1)
 import re,base64
 html=root.joinpath('index.html').read_text()
 html=re.sub(r'<(?:link|script)\b[^>]*https://[^>]+>(?:</script>)?', '',html)
 html=re.sub(r'<link\b(?=[^>]*\brel="stylesheet")(?=[^>]*\bhref="([^"]+)")[^>]*>', lambda m:'<style>'+root.joinpath(m[1]).read_text()+'</style>',html)
 html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+root.joinpath(m[1]).read_text().replace('</script','<\\/script')+'</script>',html)
 html=re.sub(r'src="(assets/icons/[^" ]+\.svg)"',lambda m:'src="data:image/svg+xml;base64,'+base64.b64encode(root.joinpath(m[1]).read_bytes()).decode()+'"',html)
 # Dynamically rendered hero/brand images use a local path; resolve them in the isolated test document only.
 html=html.replace('src="assets/icons/ocean.svg"','src="data:image/svg+xml;base64,'+base64.b64encode(root.joinpath('assets/icons/ocean.svg').read_bytes()).decode()+'"').replace('src="assets/icons/brand.svg"','src="data:image/svg+xml;base64,'+base64.b64encode(root.joinpath('assets/icons/brand.svg').read_bytes()).decode()+'"')
 page=c.new_page();errors=[];native_dialogs=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:(native_dialogs.append(d.message),d.dismiss()))
 page.evaluate("Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>window.testStore?.[k]??null,setItem:(k,v)=>{(window.testStore??={})[k]=String(v)},removeItem:k=>{delete window.testStore?.[k]}}})")
 page.set_content(html,wait_until='load');page.wait_for_timeout(300)
 print('page',page.locator('#pageLabel').inner_text(),'title',page.locator('#studio-dashboard h1').inner_text(),'errors',errors)
 page.screenshot(path=str(output/'requin-v32-english.png'),full_page=True)
 assert page.locator('#pageLabel').inner_text()=='Overview'
 assert page.locator('html').get_attribute('lang')=='en'
 page.locator('#uiLocaleSelect').select_option('fr');page.wait_for_function("document.documentElement.lang==='fr'")
 assert page.locator('#pageLabel').inner_text()=='Vue d’ensemble'
 page.screenshot(path=str(output/'requin-v32-french.png'),full_page=True)
 assert page.evaluate("activeZoneCode==='fr' && getSelectedLessonId()==='2026-11-01'")
 page.locator('#uiLocaleSelect').select_option('vi');page.wait_for_function("document.documentElement.lang==='vi'");assert page.locator('#pageLabel').inner_text()=='Tổng quan'
 page.locator('#uiLocaleSelect').select_option('en');page.wait_for_function("document.documentElement.lang==='en'");assert page.locator('#pageLabel').inner_text()=='Overview'
 assert page.evaluate("localStorage.getItem('requin_ui_locale_v1')==='en'")
 page.evaluate("[...document.querySelectorAll('.studio-toast')].forEach(el=>el.removeToast())")
 page.locator('[data-page=library]').click();page.wait_for_timeout(250);print('library cards',page.locator('.lesson-item').count());page.screenshot(path=str(output/'requin-v3-library.png'),full_page=False)
 page.locator('.lesson-item:not(:disabled)').first.click();page.wait_for_timeout(250); print('vocab cards',page.locator('.vocab-card').count());page.screenshot(path=str(output/'requin-v3-vocabulary.png'),full_page=False)
 page.locator('.learned-pill-btn').first.click();assert page.locator('.learned-pill-btn.checked').count()==1
 page.locator('[data-mode=grammar]').click();page.wait_for_timeout(250);page.screenshot(path=str(output/'requin-v3-grammar.png'),full_page=False)
 page.locator('#grammarTabs .quiz-mode-btn').last.click();page.locator('#grammarQuizCard .question-item:not(.step-hidden) .option-choice').first.click();page.locator('#grammarQuizCard button:has-text("Continue")').click();page.locator('#grammarQuizCard button:has-text("Previous question")').click();assert page.locator('#grammarQuizCard .question-item:not(.step-hidden) .option-choice.selected').count()==1
 # Switch interface in the middle of an attempt. Keep answers, options, language and XP intact.
 snapshot=page.evaluate("JSON.stringify([activeZoneCode,getSelectedLessonId(),quizContext('grammar',0).attempt,learning.xp])")
 original=page.locator('#grammarQuizCard .question-item:not(.step-hidden) .question-prompt').inner_text()
 page.locator('#uiLocaleSelect').select_option('fr');page.wait_for_function("document.documentElement.lang==='fr'")
 assert page.locator('#pageLabel').inner_text()=='Grammaire'
 assert page.locator('#grammarQuizCard .question-item:not(.step-hidden) .question-prompt').inner_text()==original
 assert page.evaluate("JSON.stringify([activeZoneCode,getSelectedLessonId(),quizContext('grammar',0).attempt,learning.xp])")==snapshot
 assert page.locator('#grammarQuizCard .question-item:not(.step-hidden) .option-choice.selected').count()==1
 page.evaluate('openDocxUploadModal()');page.wait_for_timeout(150);assert 'Importer une leçon' in page.locator('#uploadModalTitleText').inner_text()
 page.screenshot(path=str(output/'requin-v32-french-modal.png'));page.keyboard.press('Escape')
 page.locator('#uiLocaleSelect').select_option('en');page.wait_for_function("document.documentElement.lang==='en'")
 assert page.locator('#pageLabel').inner_text()=='Grammar'
 # Missing locale must retain the last successful interface, not silently pretend to translate.
 assert not page.evaluate("requinI18n.setLocale('ja',{notify:false})")
 assert page.locator('html').get_attribute('lang')=='en'
 assert page.locator('#uiLocaleSelect').input_value()=='en'
 # A configured API is called only with the requested locale and catalog version.
 page.evaluate("""window.originalFetch=window.fetch; REQUIN_TRANSLATION_CONFIG.endpoint='https://example.invalid/translate-locale'; window.fetch=async (url,opts)=>{if(String(url).includes('example.invalid')) {window.sentLocale=JSON.parse(opts.body); return {ok:true,json:async()=>({...REQUIN_BUNDLED_LOCALES.fr,language:'ja'})};} return {ok:false};};""")
 assert page.evaluate("requinI18n.setLocale('ja',{notify:false})")
 assert page.evaluate("Object.keys(window.sentLocale).sort().join(',')==='language,version' && sentLocale.language==='ja'")
 page.evaluate("window.fetch=window.originalFetch; REQUIN_TRANSLATION_CONFIG.endpoint='';")
 page.evaluate("requinI18n.setLocale('en',{notify:false})")
 page.evaluate("[...document.querySelectorAll('.studio-toast')].forEach(el=>el.removeToast())")
 print('Locale tests passed: EN/FR/VI, preserved attempt, localized modal, failure fallback, mocked API.')

 page.locator('[data-mode=reading]').click();page.wait_for_timeout(250);page.screenshot(path=str(output/'requin-v3-reading.png'),full_page=False)
 # Listening uses existing reading content, hides the transcript, keeps its own attempt and stops audio on navigation.
 page.locator('[data-mode=listening]').click();page.wait_for_timeout(200)
 assert page.locator('#pageLabel').inner_text()=='Listening'
 assert not page.locator('.listening-transcript').evaluate('(el)=>el.open')
 assert page.locator('#listeningAudioCard [data-lucide=headphones]').count()==1
 page.locator('.listening-transcript summary').click();assert page.locator('.listening-transcript').evaluate('(el)=>el.open');page.locator('.listening-transcript summary').click()
 page.locator('#listeningQuizCard .option-choice').first.click()
 assert page.evaluate("Object.keys(quizContext('listening',0).attempt.chosen).length===1 && Object.keys(quizContext('reading',0).attempt.chosen).length===0")
 page.locator('#uiLocaleSelect').select_option('fr');page.wait_for_function("document.documentElement.lang==='fr'");assert page.locator('#pageLabel').inner_text()=='Compréhension orale'
 page.locator('#uiLocaleSelect').select_option('en');page.wait_for_function("document.documentElement.lang==='en'")
 page.evaluate("""window.fakeAudio=[];Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:function(text){this.text=text;}});Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],cancel:()=>{},speak:u=>fakeAudio.push(u)}});""" )
 page.locator('#listeningRate').select_option('0.75');page.locator('#listeningPlay').click()
 assert page.evaluate("listeningPlaying && fakeAudio[0].rate===0.75 && fakeAudio[0].lang==='fr-FR' && fakeAudio[0].text.length>0")
 page.locator('#listeningStop').click();assert page.evaluate('!listeningPlaying')
 # Authored dashes must not truncate listening passages. Drive the simulated utterances to completion.
 page.evaluate("""(()=>{const t=lessonTests(activeLesson(),'listening')[activeListeningIdx];const old=t.paragraphs;t.paragraphs=['First part — the ending must remain audible. '+('word '.repeat(70))];fakeAudio.length=0;playListeningAudio();while(listeningPlaying){fakeAudio.at(-1).onend();}t.paragraphs=old;})()""")
 assert page.evaluate("fakeAudio.map(u=>u.text).join(' ').includes('the ending must remain audible') && fakeAudio.every(u=>u.text.length<=175)")
 page.evaluate("[...document.querySelectorAll('.studio-toast')].forEach(el=>el.removeToast())")
 page.screenshot(path=str(output/'requin-v33-listening.png'),full_page=False)
 page.locator('#listeningPlay').click();page.locator('[data-mode=reading]').click();assert page.evaluate('!listeningPlaying')
 page.locator('[data-mode=listening]').click();assert page.locator('#listeningQuizCard .option-choice.selected').count()==1
 page.evaluate("[...document.querySelectorAll('.studio-toast')].forEach(el=>el.removeToast())")
 print('Listening UI passed: locale switching, hidden transcript, isolated attempt, simulated TTS and navigation cancellation.')
 assert page.evaluate("lessonTests(activeLesson(),'listening')[0].source==='independent' && lessonTests(activeLesson(),'listening')[1]===activeLesson().readingTests[0]")
 page.evaluate("const miss110=quizContext('listening',0);chooseQuizAnswer('listening',0,1,(miss110.test.questions[1].answer+1)%4);checkQuizAnswer('listening',0,1)")
 page.locator('[data-page=mistakes]').click();page.wait_for_timeout(100)
 assert page.locator('#studio-mistakes h1').inner_text()=='Mistake notebook'
 assert page.locator('#studio-mistakes .mistake-options button').count()==4
 page.screenshot(path=str(output/'requin-v110-mistakes.png'),full_page=False)
 before_xp=page.evaluate('learning.xp');before_count=page.evaluate('getMistakeEntries().length');before_day=page.evaluate('dailyQuestionCount()')
 page.locator('#studio-mistakes .mistake-options button').nth(page.evaluate('getMistakeEntries().find(e=>e.key===mistakeSelection).q.answer')).click()
 assert page.locator('#studio-mistakes .fb-correct').is_visible()
 assert page.evaluate('learning.xp')==before_xp and page.evaluate('getMistakeEntries().length')==before_count-1 and page.evaluate('dailyQuestionCount()')==before_day
 page.locator('#studio-mistakes .quiz-footer button').click()
 page.locator('[data-mode=listening]').click()
 page.evaluate("const actual110=quizContext('listening',0);actual110.test.questions.forEach((q,i)=>{if(!actual110.attempt.checked[i])chooseQuizAnswer('listening',0,i,q.answer)});gradeQuiz('listening',0)")
 assert page.evaluate("learningAnalytics().find(x=>x.type==='listening').percent===67")
 page.locator('[data-page=insights]').click();page.locator('#studio-insights select').select_option('20')
 assert page.evaluate('getDailyGoal()')==20
 assert page.locator('#studio-insights .insight-stat').count()==3
 page.screenshot(path=str(output/'requin-v110-insights.png'),full_page=False)
 page.locator('#uiLocaleSelect').select_option('fr');page.wait_for_function("document.documentElement.lang==='fr'")
 assert page.locator('#studio-insights h1').inner_text()=='Suivi des apprentissages'
 page.locator('#uiLocaleSelect').select_option('en');page.wait_for_function("document.documentElement.lang==='en'")
 page.locator('#railBtnEn').click();assert page.evaluate('getDailyGoal()===10 && dailyQuestionCount()===0')
 page.locator('#railBtnFr').click();assert page.evaluate('getDailyGoal()===20')
 page.evaluate("[...document.querySelectorAll('.studio-toast')].forEach(el=>el.removeToast())")
 print('Learning Experience UI passed: independent audio, notebook, XP, daily goal and localization.')
 page.locator('[data-mode=speaking]').click();page.wait_for_timeout(250);page.screenshot(path=str(output/'requin-v3-speaking.png'),full_page=False)
 page.locator('[data-page=review]').click();page.wait_for_timeout(250);page.screenshot(path=str(output/'requin-v3-review.png'),full_page=False)
 page.locator('#btnOpenUploadModal').click();assert page.locator('#docxUploadBackdrop').is_visible();page.wait_for_timeout(240);page.screenshot(path=str(output/'requin-v31-import.png'));page.keyboard.press('Escape');page.wait_for_timeout(100);assert not page.locator('#docxUploadBackdrop').is_visible(), (errors, page.locator('#docxUploadBackdrop').get_attribute('class'))
 page.locator('button:has-text("Quick quiz")').first.click();assert page.locator('#owlModalBackdrop').is_visible();page.keyboard.press('Escape')
 page.locator('#railBtnEn').click();assert 'Hello' in page.locator('#studio-dashboard h1').inner_text();page.locator('[data-mode=grammar]').click();assert page.locator('#grammarQuizCard .question-item').count()>0;page.locator('#railBtnFr').click();assert page.locator('#studio-dashboard').is_visible()
 assert page.evaluate("JSON.parse(localStorage.getItem('fr_learned_2026-11-01')).length")==1;page.locator('[data-mode=vocab]').click();assert page.locator('.learned-pill-btn.checked').count()==1
 # Verify the cross-lesson review view contains only previously studied cards.
 page.evaluate("learning.reviews[vocabKey(activeLesson(),activeLesson().vocabulary[0])].due=Date.now()-1000;showStudioPage('review')")
 assert page.locator('.review-row').count()==1
 page.locator('.review-row .btn').click();assert page.locator('.vocab-card').count()==1
 page.locator('.vocab-review-actions .btn-primary').click();assert page.locator('.vocab-card').count()==0
 page.locator('#btnDueReview').click();assert page.locator('.vocab-card').count()==10
 page.locator('#btnBlurToggle').click();page.locator('.vocab-def').first.click();assert page.locator('.vocab-def.revealed').count()==1
 page.locator('#btnBlurToggle').click()
 # Verify feedback and confirmation behavior using real application state.
 page.locator('[data-mode=grammar]').click()
 page.evaluate("chooseQuizAnswer('grammar',activeGrammarIdx,0,0);retryQuiz('grammar',activeGrammarIdx)")
 page.locator('#studioConfirmCancel').click();page.wait_for_timeout(100)
 assert page.evaluate("Object.keys(quizContext('grammar',activeGrammarIdx).attempt.chosen).length")>0
 page.evaluate("retryQuiz('grammar',activeGrammarIdx)");page.locator('#studioConfirmAction').click();page.wait_for_timeout(100)
 assert page.evaluate("Object.keys(quizContext('grammar',activeGrammarIdx).attempt.chosen).length")==0
 page.evaluate("checkQuizAnswer('grammar',activeGrammarIdx,0)");page.locator('.studio-toast[data-tone=warning]').wait_for();page.wait_for_timeout(230)
 page.screenshot(path=str(output/'requin-v31-toast.png'));page.locator('.studio-toast button').click()
 page.locator('#btnOpenUploadModal').click();page.wait_for_timeout(240)
 page.evaluate("handleDocxFileSelected(new File(['bad'],'test.txt'))");assert page.locator('#docxErrorBox').is_visible()
 page.screenshot(path=str(output/'requin-v31-import-error.png'))
 page.evaluate("window.fixture=structuredClone(frenchDefaultArchive[0]);fixture.topicName='Bài học kiểm thử';void importCustomLessonsJson(new File([JSON.stringify([fixture])],'fixture.json'))")
 page.locator('#studioConfirmBackdrop').wait_for();assert page.locator('#docxUploadBackdrop').evaluate('(el)=>el.inert')
 assert page.evaluate('document.activeElement.id')=='studioConfirmCancel'
 page.keyboard.press('Shift+Tab');assert page.locator('#studioConfirmBackdrop').evaluate('(el)=>el.contains(document.activeElement)')
 page.wait_for_timeout(240);page.screenshot(path=str(output/'requin-v31-confirm.png'))
 page.keyboard.press('Escape');assert page.locator('#docxUploadBackdrop').is_visible();assert not page.locator('#studioConfirmBackdrop').is_visible()
 assert page.evaluate("!readStoredJson(getZoneConfig().storageKey,[]).length")
 page.evaluate("void importCustomLessonsJson(new File([JSON.stringify([fixture])],'fixture.json'))")
 page.locator('#studioConfirmAction').click();page.locator('.custom-lesson-chip').wait_for()
 assert page.evaluate("readStoredJson(getZoneConfig().storageKey,[]).length")==1
 page.locator('.studio-toast[data-tone=success]').wait_for();page.wait_for_timeout(230);page.screenshot(path=str(output/'requin-v31-success.png'));page.locator('.studio-toast button').click()
 page.locator('.btn-del-custom').click();page.locator('#studioConfirmCancel').click();assert page.locator('.custom-lesson-chip').count()==1
 page.locator('.btn-del-custom').click();page.locator('#studioConfirmAction').click();page.wait_for_timeout(150);assert page.locator('.custom-lesson-chip').count()==0
 assert page.evaluate("readStoredJson(getZoneConfig().storageKey,[]).length")==0
 page.locator('.studio-toast button').click();page.keyboard.press('Escape');assert not page.evaluate('document.body.classList.contains("modal-open")')
 page.locator('button:has-text("Quick quiz")').first.click();page.wait_for_timeout(250);page.screenshot(path=str(output/'requin-v31-quick-quiz.png'))
 page.locator('.owl-quiz-opt').first.click();assert page.locator('#owlQuizFeedback').is_visible();page.wait_for_timeout(230);page.screenshot(path=str(output/'requin-v31-quiz-feedback.png'))
 page.locator('#owlGuideTab').click();assert page.locator('#owlGuideTab').get_attribute('aria-pressed')=='true';page.wait_for_timeout(230);page.screenshot(path=str(output/'requin-v31-guide.png'));page.keyboard.press('Escape')
 for w in [320,390,768,1440]:
  page.set_viewport_size({'width':w,'height':844})
  for opener,selector in [('openDocxUploadModal()','#docxUploadBackdrop'),("openOwlInteractiveHub('quiz')",'#owlModalBackdrop')]:
   page.evaluate(opener);page.wait_for_timeout(230)
   box=page.locator(selector+' .studio-dialog').bounding_box();assert box['x']>=0 and box['x']+box['width']<=w+1 and box['y']>=0 and box['y']+box['height']<=845,(w,selector,box)
   if w==390: page.screenshot(path=str(output/('requin-v31-mobile-import.png' if 'docx' in selector else 'requin-v31-mobile-quiz.png')))
   page.keyboard.press('Escape')
 page.set_viewport_size({'width':1440,'height':1050});page.locator('#railBtnEn').click();page.evaluate("openDocxUploadModal()");page.wait_for_timeout(230);page.screenshot(path=str(output/'requin-v31-english.png'));page.keyboard.press('Escape');page.locator('#railBtnFr').click()
 assert not native_dialogs,native_dialogs
 print('Feedback tests passed: retry, warnings, nested confirmations, JSON restore/delete, focus, mobile overlays, language themes.')
 print('Desktop errors:',errors)
 for w in [320,390,768,1024]:
  page.set_viewport_size({'width':w,'height':844})
  for view in ['dashboard','library','review','mistakes','insights']:
   page.evaluate(f"showStudioPage('{view}')");page.wait_for_timeout(200);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(w,view,page.evaluate('document.documentElement.scrollWidth'))
   if w==390 and view=='insights': page.screenshot(path=str(output/'requin-v110-mobile-insights.png'),full_page=True)
   if w==390 and view=='dashboard': page.screenshot(path=str(output/'requin-v3-mobile.png'),full_page=True)
  for mode in ['vocab','grammar','reading','listening','speaking']:
   page.evaluate(f"switchMode('{mode}',document.querySelector('[data-mode={mode}]'))");page.wait_for_timeout(200);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(w,mode,page.evaluate('document.documentElement.scrollWidth'))
   if w==390 and mode=='listening': page.screenshot(path=str(output/'requin-v33-mobile-listening.png'),full_page=False)
   if w==390 and mode=='vocab': page.screenshot(path=str(output/'requin-v3-mobile-vocab.png'),full_page=False)
  if w<960:
   page.locator('#menuToggle').click();assert page.locator('#sidebar').is_visible();page.locator('[data-page=dashboard]').click();assert not page.locator('#sidebar').is_visible()
 print('All viewport checks passed. JS errors:', errors)
 print('Screenshots:',output)
 assert not errors,errors
 b.close()
