// Shared icon layer. Lucide is pinned in index.html. Local line-art fallbacks keep controls legible offline.
const requinIconPaths = {
  "layout-dashboard": "<rect x=\"3\" y=\"3\" width=\"7\" height=\"9\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"5\" rx=\"1\"/><rect x=\"14\" y=\"12\" width=\"7\" height=\"9\" rx=\"1\"/><rect x=\"3\" y=\"16\" width=\"7\" height=\"5\" rx=\"1\"/>",
  "library": "<path d=\"M4 6v14M9 6v14M14 6v14m3-13 4 13\"/>",
  "notebook-pen": "<rect x=\"3\" y=\"4\" width=\"15\" height=\"17\" rx=\"2\"/><path d=\"M7 9h5m-5 4h3m4 3 7-7 2 2-7 7-3 1z\"/>",
  "book-open": "<path d=\"M12 7C8 4 4 4 2 5v15c4-2 7-1 10 1 3-2 6-3 10-1V5c-4-2-7-1-10 2v14\"/>",
  "book-a": "<rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"/><path d=\"m8 15 4-8 4 8m-6-3h4M8 18h8\"/>",
  "mic": "<rect x=\"9\" y=\"2\" width=\"6\" height=\"13\" rx=\"3\"/><path d=\"M5 10v2a7 7 0 0 0 14 0v-2M12 19v3\"/>",
  "headphones": "<path d=\"M3 14v-3a9 9 0 0 1 18 0v3\"/><rect x=\"3\" y=\"12\" width=\"5\" height=\"8\" rx=\"2\"/><rect x=\"16\" y=\"12\" width=\"5\" height=\"8\" rx=\"2\"/>",
  "history": "<path d=\"M3 12a9 9 0 1 0 2-6m-2-3v6h6m3-2v5l3 2\"/>",
  "zap": "<path d=\"m13 2-9 12h7l-1 8 10-12h-7z\"/>",
  "upload": "<path d=\"M12 16V3M7 8l5-5 5 5M4 15v5h16v-5\"/>",
  "menu": "<path d=\"M4 6h16M4 12h16M4 18h16\"/>",
  "arrow-left": "<path d=\"M20 12H4m6 6-6-6 6-6\"/>",
  "arrow-right": "<path d=\"M4 12h16m-6-6 6 6-6 6\"/>",
  "arrow-up-right": "<path d=\"M7 17 17 7M7 7h10v10\"/>",
  "file-text": "<path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8m-8 4h8\"/>",
  "x": "<path d=\"m6 6 12 12M18 6 6 18\"/>",
  "check": "<path d=\"m5 12 4 4L19 6\"/>",
  "circle-check": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m8 12 3 3 5-6\"/>",
  "circle-alert": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v6m0 4h.01\"/>",
  "triangle-alert": "<path d=\"M10.3 4.8 2.9 18a1.5 1.5 0 0 0 1.3 2.2h15.6a1.5 1.5 0 0 0 1.3-2.2L13.7 4.8a2 2 0 0 0-3.4 0ZM12 9v4m0 3h.01\"/>",
  "info": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6m0-10h.01\"/>",
  "refresh-cw": "<path d=\"M20 10a8 8 0 0 0-14-5L3 8m0-5v5h5M4 14a8 8 0 0 0 14 5l3-3m0 5v-5h-5\"/>",
  "volume-2": "<path d=\"M3 9v6h4l5 4V5L7 9H3zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12\"/>",
  "play": "<path d=\"m7 4 14 8-14 8z\"/>",
  "pause": "<path d=\"M9 5v14M15 5v14\"/>",
  "square": "<rect x=\"5\" y=\"5\" width=\"14\" height=\"14\" rx=\"2\"/>",
  "gauge": "<path d=\"M4 18a9 9 0 1 1 16 0M12 13l4-5\"/><circle cx=\"12\" cy=\"13\" r=\"1\"/>",
  "flame": "<path d=\"M12 22c-5 0-8-3-8-7 0-4 3-6 5-9 1 4 3 4 3 4 2-2 2-5 2-8 4 4 6 8 6 13 0 4-3 7-8 7z\"/>",
  "circle": "<circle cx=\"12\" cy=\"12\" r=\"9\"/>",
  "lightbulb": "<path d=\"M9 18h6m-5 4h4M8 15a7 7 0 1 1 8 0l-1 2H9z\"/>",
  "pin": "<path d=\"m16 3 5 5-4 1-3 5 1 3-3 2-7-7 2-3 3 1 5-3zM8 16l-5 5\"/>",
  "eye": "<path d=\"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
  "eye-off": "<path d=\"m3 3 18 18M10 5h2c6 0 10 7 10 7a16 16 0 0 1-4 4M6 6a20 20 0 0 0-4 6s4 7 10 7h2\"/>",
  "shuffle": "<path d=\"M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 4-3 5-6m3-4c1-2 2-2 4-2h3m-4-4 4 4-4 4\"/>",
  "download": "<path d=\"M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5\"/>",
  "trash-2": "<path d=\"M3 6h18m-2 0-1 15H6L5 6m4 0V3h6v3M10 10v7m4-7v7\"/>",
  "lock": "<rect x=\"5\" y=\"10\" width=\"14\" height=\"11\" rx=\"2\"/><path d=\"M8 10V6a4 4 0 0 1 8 0v4\"/>",
  "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l4 2\"/>",
  "check-circle-2": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m8 12 3 3 5-6\"/>",
  "folder-open": "<path d=\"M3 19V5h7l2 3h9v3M3 19l4-8h15l-3 8z\"/>"
};
function requinIcon(name) {
    const safe = Object.hasOwn(requinIconPaths,name) ? name : 'info';
    return `<i class="requin-icon" data-lucide="${safe}" aria-hidden="true"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${requinIconPaths[safe]}</svg></i>`;
}
function initRequinIcons() {
    let queued = false;
    function refresh() {
        queued = false;
        if (!globalThis.lucide?.createIcons || !document.querySelector('i[data-lucide]')) return;
        // Only new placeholders should be processed. The SVG result may carry data-lucide too.
        try {
            globalThis.lucide.createIcons({ attrs: { class: 'ui-icon requin-icon', 'stroke-width': 1.75, 'aria-hidden': 'true' } });
            document.querySelectorAll('svg[data-lucide]').forEach(el=>{el.dataset.requinIcon=el.dataset.lucide;el.removeAttribute('data-lucide');});
        } catch (error) { console.warn('Lucide unavailable; using local icon fallbacks.', error); }
    }
    function schedule(){if(!queued){queued=true;queueMicrotask(refresh);}}
    refresh();
    new MutationObserver(records=>{
        if(records.some(record=>[...record.addedNodes].some(n=>n.nodeType===1&&(n.matches('i[data-lucide]')||n.querySelector('i[data-lucide]')))))schedule();
    }).observe(document.body,{subtree:true,childList:true});
    window.addEventListener('load',schedule,{once:true});
}
