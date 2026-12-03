// Shared feedback components. No dependencies on the learning engine.
const studioFeedback = (() => {
    const stack=[];
    const names={success:"circle-check",error:"circle-alert",warning:"triangle-alert",info:"info",upload:"upload",close:"x",retry:"refresh-cw",file:"file-text",arrow:"arrow-right"};
    const icon = name => requinIcon(names[name] || "info");
    const backgrounds=()=>document.querySelectorAll('body > .sidebar, body > .topbar, body > main, body > .skip-link, body > .sidebar-backdrop');
    function sync(){
        backgrounds().forEach(el=>el.inert=stack.length>0);
        stack.forEach((item,i)=>{item.el.inert=i!==stack.length-1;});
        document.body.classList.toggle('modal-open',stack.length>0);
        const region=document.getElementById('studioToasts');
        // Keep announcements and dismiss buttons inside the active modal.
        (stack.length ? stack.at(-1).el.querySelector('[role=dialog], [role=alertdialog]') : document.body).append(region);
    }
    const focusables=el=>[...el.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]')].filter(e=>!e.closest('[hidden]')&&e.getClientRects().length);
    function open(id, onDismiss){
        const el=document.getElementById(id);
        if(!el||stack.some(item=>item.el===el))return;
        const trigger=document.activeElement;
        stack.push({el,trigger,onDismiss}); el.classList.add('open'); el.removeAttribute('aria-hidden'); sync();
        const panel=el.querySelector('[role="dialog"], [role="alertdialog"]');
        (panel.querySelector('[data-initial-focus]')||panel).focus({preventScroll:true});
    }
    function close(id){
        const item=stack.at(-1); if(!item||item.el.id!==id)return;
        stack.pop(); item.el.classList.remove('open'); item.el.setAttribute('aria-hidden','true');item.el.inert=false;sync();
        const target=item.trigger;
        if(target?.isConnected&&target.getClientRects().length)target.focus({preventScroll:true});
        else if(stack.length)stack.at(-1).el.querySelector('[role="dialog"], [role="alertdialog"]').focus({preventScroll:true});
        else { const menu=document.getElementById('menuToggle'); (menu?.getClientRects().length?menu:document.querySelector('.studio-nav.active')||document.querySelector('.nav-tab.active')||document.querySelector('.brand'))?.focus({preventScroll:true}); }
    }
    function dismiss(){const item=stack.at(-1);if(!item)return false;if(item.onDismiss)item.onDismiss();else close(item.el.id);return true;}
    document.addEventListener('keydown',event=>{
        const item=stack.at(-1); if(!item)return;
        if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();dismiss();}
        if(event.key==='Tab'){
            const all=focusables(item.el);const panel=item.el.querySelector('[role="dialog"], [role="alertdialog"]');
            if(!all.length){event.preventDefault();panel.focus();return;}
            const index=all.indexOf(document.activeElement);
            if(index<0||(event.shiftKey&&index===0)||(!event.shiftKey&&index===all.length-1)){event.preventDefault();all[event.shiftKey?all.length-1:0].focus();}
        }
    },true);
    function confirm({title='Xác nhận thao tác',message,action='Xác nhận',danger=false}){
        const el=document.getElementById('studioConfirmBackdrop');if(el.classList.contains('open'))return Promise.resolve(false);
        el.querySelector('#studioConfirmTitle').textContent=title;
        el.querySelector('#studioConfirmMessage').textContent=message;
        const mark=el.querySelector('.dialog-emblem');mark.dataset.tone=danger?'error':'warning';mark.innerHTML=icon(danger?'error':'warning');
        const btn=el.querySelector('#studioConfirmAction');btn.textContent=action;btn.className='btn '+(danger?'btn-danger':'btn-primary');
        return new Promise(resolve=>{
            const finish=choice=>{close(el.id);btn.onclick=null;el.querySelector('#studioConfirmCancel').onclick=null;el.querySelector('.dialog-close').onclick=null;el.onclick=null;resolve(choice);};
            btn.onclick=()=>finish(true);el.querySelector('#studioConfirmCancel').onclick=()=>finish(false);el.querySelector('.dialog-close').onclick=()=>finish(false);
            el.onclick=e=>{if(e.target===el)finish(false);};open(el.id,()=>finish(false));
        });
    }
    function toast(tone,title,message=''){
        if(!['success','error','warning','info'].includes(tone))tone='info';
        const region=document.getElementById('studioToasts');if(!region)return;
        const duplicate=[...region.children].find(el=>el.dataset.key===`${tone}:${title}:${message}`);if(duplicate){duplicate.restart();return;}
        const el=document.createElement('article');el.className='studio-toast';el.dataset.tone=tone;el.dataset.key=`${tone}:${title}:${message}`;
        el.setAttribute('role',tone==='error'||tone==='warning'?'alert':'status');
        el.innerHTML=`<span class="notice-icon">${icon(tone)}</span><div class="toast-copy"><strong></strong><p></p></div><button type="button" class="dialog-close" aria-label="Đóng thông báo">${icon('close')}</button>`;
        el.querySelector('strong').textContent=title;el.querySelector('p').textContent=message;el.querySelector('p').hidden=!message;
        let timer;const remove=()=>{clearTimeout(timer);el.remove();};
        const duration=tone==='error'?0:tone==='warning'?9000:5500;
        const restart=()=>{clearTimeout(timer);if(duration)timer=setTimeout(remove,duration);};el.restart=restart;
        el.removeToast=remove;el.querySelector('button').onclick=()=>{const wasFocused=el.contains(document.activeElement);remove();if(wasFocused&&stack.length)stack.at(-1).el.querySelector('[role=dialog], [role=alertdialog]').focus({preventScroll:true});};el.addEventListener('mouseenter',()=>clearTimeout(timer));el.addEventListener('mouseleave',restart);el.addEventListener('focusin',()=>clearTimeout(timer));el.addEventListener('focusout',restart);
        if(region.children.length>=3)region.firstElementChild.removeToast();region.append(el);restart();
    }
    function status(el,text,tone='info'){if(!el)return;el.textContent=text;el.dataset.tone=tone;}
    return {icon,open,close,confirm,toast,status,dismiss};
})();
