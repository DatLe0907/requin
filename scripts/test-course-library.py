"""Browser test: real template text through OOXML-derived HTML, source filters and import.
Install Playwright and Chromium; live Mammoth/TTS are intentionally not exercised.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from xml.etree import ElementTree as ET
from zipfile import ZipFile
from html import escape
import re, os, base64
root=Path(__file__).resolve().parents[1]
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
def fixture(name):
    with ZipFile(root/'assets/templates'/name) as z:
        doc=ET.fromstring(z.read('word/document.xml'))
    def para(p): return '<p>'+escape(''.join(t.text or '' for t in p.findall('.//w:t',ns)))+'</p>'
    return ''.join('<table>'+''.join('<tr>'+''.join('<td>'+''.join(para(p) for p in cell.findall('w:p',ns))+'</td>' for cell in row.findall('w:tc',ns))+'</tr>' for row in table.findall('w:tr',ns))+'</table>' for table in doc.findall('.//w:body/w:tbl',ns))
html=root.joinpath('index.html').read_text()
html=re.sub(r'<(?:link|script)\b[^>]*https://[^>]+>(?:</script>)?', '',html)
html=re.sub(r'<link\b(?=[^>]*\brel="stylesheet")(?=[^>]*\bhref="([^"]+)")[^>]*>',lambda m:'<style>'+root.joinpath(m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+root.joinpath(m[1]).read_text().replace('</script','<\\/script')+'</script>',html)
for name in ['ocean','brand']:
    path=f'assets/icons/{name}.svg';html=html.replace(f'src="{path}"','src="data:image/svg+xml;base64,'+base64.b64encode(root.joinpath(path).read_bytes()).decode()+'"')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1440,'height':1050});errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    page.evaluate("Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>window.testStore?.[k]??null,setItem:(k,v)=>{(window.testStore??={})[k]=String(v)},removeItem:k=>{delete window.testStore?.[k]}}})")
    page.set_content(html,wait_until='load');page.wait_for_timeout(200)
    page.locator('#railBtnEn').click();assert page.evaluate("getActiveArchive().length===4 && activeLesson().cefrLevel==='B1'")
    page.locator('.library-path').first.click();assert page.locator('.lesson-item').count()==4
    assert page.locator('[data-library-source=bundled]').get_attribute('aria-pressed')=='true'
    assert page.locator('[data-library-source=personal] .source-count').inner_text()=='0'
    page.evaluate("setCefrLevelFilter('C2')");assert page.locator('.lesson-item').count()==1
    page.evaluate("openLibrarySource('personal')");assert page.locator('.library-empty').is_visible()
    page.locator('#btnOpenUploadModal').click();assert page.locator('.template-actions a').count()==2
    page.locator('.format-guide summary').click();assert page.locator('.format-guide li').count()==6
    page.locator('.format-guide summary').click()
    # Test both Word files while English is the selected course; declared language must win.
    for lang,zone,answers in [('english','en',[1,3,1,2]),('french','fr',[2,3,2,1])]:
        data=fixture(f'requin-{lang}-template.docx')
        result=page.evaluate("""([data,zone])=>{const lesson=parseWordHtmlToLesson(data,'template.docx');validateLesson(lesson,zone);return {language:lesson.studyLanguage,words:lesson.vocabulary.length,example:lesson.vocabulary[0].exampleFr,speaking:lesson.speakingPrompts.length,answers:[...lesson.grammarTests[0].questions,...lesson.readingTests[0].questions].map(q=>q.answer)}}""",[data,zone])
        assert result['language']==zone and result['words']==3 and result['speaking']==2 and result['answers']==answers and result['example'],result
        # Simulate the Mammoth HTML boundary, with a real file name and parse/preview flow.
        page.evaluate("""data=>{window.mammoth={convertToHtml:async()=>({value:data})}}""",data)
        page.evaluate("handleDocxFileSelected(new File(['fixture'],'lesson.docx'))")
        page.wait_for_function("!document.getElementById('docxMetaForm').hidden")
        assert page.locator('#upTargetZone').input_value()==zone
        assert page.locator('#docxPreviewBox').is_visible()
    # Changing CEFR updates both the level and the visible day label.
    original_level=page.locator('#upCefrLevel').input_value()
    target_level='B1' if original_level=='A2' else 'A2'
    page.locator('#upCefrLevel').select_option(target_level)
    # Save the French template while currently in English; it must enter the French personal library.
    page.evaluate("confirmImportDocxLesson()")
    page.wait_for_function("activeZoneCode==='fr' && getSelectedLessonId()==='2026-12-15'")
    assert page.evaluate("frenchDefaultArchive.length===16 && getActiveArchive().length===17")
    assert page.evaluate("activeLesson().cefrLevel") == target_level
    assert page.evaluate("activeLesson().dayCode").endswith('('+target_level+')')
    page.evaluate("openLibrarySource('personal')");assert page.locator('.lesson-item').count()==1
    page.evaluate("openLibrarySource('bundled')");assert page.locator('.lesson-item').count()==16
    # A damaged personal library must still expose its backup control and retain raw bytes.
    page.evaluate("window.savedLibrary=localStorage.getItem(getZoneConfig().storageKey);localStorage.setItem(getZoneConfig().storageKey,'{broken');loadCustomLessonsForZone('fr');openDocxUploadModal()")
    assert page.locator('#customLessonsManager').is_visible()
    assert page.locator('#customLessonsManager button:has-text("Back up JSON")').is_visible()
    page.wait_for_function("document.getElementById('customLessonsList').textContent.includes('invalid format')")
    assert page.evaluate("(()=>{try{saveLessonBatch('fr',[frenchDefaultArchive[0]]);return false;}catch{return localStorage.getItem(getZoneConfig().storageKey)==='{broken';}})()")
    page.evaluate("localStorage.setItem(getZoneConfig().storageKey,savedLibrary);loadCustomLessonsForZone('fr');closeDocxUploadModal();switchLanguageZone('fr')")
    out=os.environ.get('REQUIN_SCREENSHOTS')
    if out:
        output=Path(out);output.mkdir(exist_ok=True,parents=True)
        page.evaluate("[...document.querySelectorAll('.studio-toast')].forEach(el=>el.removeToast())");page.locator('#railBtnEn').click();page.wait_for_timeout(300);page.screenshot(path=str(output/'requin-v34-dashboard.png'))
        page.evaluate("openLibrarySource('bundled')");page.wait_for_timeout(300);page.screenshot(path=str(output/'requin-v34-courses.png'))
        page.evaluate('openDocxUploadModal()');page.wait_for_timeout(300);page.screenshot(path=str(output/'requin-v34-import.png'))
        page.locator('.format-guide summary').click();page.wait_for_timeout(200);page.screenshot(path=str(output/'requin-v34-guide.png'))
        page.keyboard.press('Escape');page.set_viewport_size({'width':390,'height':844});page.evaluate("openLibrarySource('bundled')");page.wait_for_timeout(300);page.screenshot(path=str(output/'requin-v34-mobile.png'),full_page=True)
    assert not errors,errors
    b.close()
print('Course library and both Word templates passed: actual DOCX table text, answers, study language, preview, import and source filters.')
