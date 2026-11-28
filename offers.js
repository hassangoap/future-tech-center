/* Full-width hero offers; the same data works locally and on GitHub Pages. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FTC_OFFERS=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function visibleOffers(offers,products){
    const ids=new Set((products||[]).filter(p=>p.visible!==false&&p.availability!=='out-of-stock').map(p=>p.id));
    return (Array.isArray(offers)?offers:[]).filter(o=>o.visible&&(o.targetType!=='product'||ids.has(Number(o.target))));
  }
  function safeSlideHref(value){
    value=String(value??'').trim();
    if(/^#[a-zA-Z][a-zA-Z0-9_-]*$/.test(value)||/^(?:index|privacy|catalog|article-[a-z0-9-]+|category-[a-z][a-z0-9-]{0,59}|product-[1-9][0-9]*)\.html(?:#[a-zA-Z][a-zA-Z0-9_-]*)?$/.test(value))return value;
    try{const url=new URL(value);if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;}catch{}
    return '';
  }
  const arrow=direction=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${direction==='next'?'m14 6-6 6 6 6':'m10 6 6 6-6 6'}"/></svg>`;
  function mount(data,navigate){
    const region=document.getElementById('offers');if(!region)return null;
    const hero=region.closest('.hero-slider')||region;
    const fallback=document.getElementById('heroStatic');
    const settings={enabled:true,autoplay:true,interval:5,...data.offerSettings};
    const offers=visibleOffers(data.offers,data.products);
    region.hidden=!settings.enabled||!offers.length;
    if(fallback)fallback.hidden=!region.hidden;
    hero.classList.toggle('has-offers',!region.hidden);
    if(region.hidden)return null;
    region.innerHTML=`${offers.map((o,i)=>{
      let action='';const label=escape(o.buttonLabel||'شوف التفاصيل');
      if(o.targetType==='product'||o.targetType==='category')action=`<button type="button" class="offer-cta" data-offer-cta="${escape(o.id)}">${label}<span aria-hidden="true">←</span></button>`;
      if(o.targetType==='link'){const href=safeSlideHref(o.target);if(href)action=`<a class="offer-cta" href="${escape(href)}" ${href.startsWith('https:')?'target="_blank" rel="noopener noreferrer"':''}>${label}<span aria-hidden="true">←</span></a>`;}
      return `<article class="offer-slide slide${i?'':' active'}" role="group" aria-roledescription="شريحة" aria-label="${i+1} من ${offers.length}" data-offer-slide="${escape(o.id)}" ${i?'hidden':''}><img class="offer-photo" src="${escape(o.image)}" alt="" aria-hidden="true" width="1600" height="900" ${i?'loading="lazy"':'fetchpriority="high"'} decoding="async"><div class="offer-content"><div class="offer-copy"><span class="offer-kicker">اختياراتنا لك</span><h2>${escape(o.title)}</h2><p>${escape(o.description)}</p></div>${action}</div></article>`;
    }).join('')}<div class="offer-navigation" ${offers.length<2?'hidden':''}><button type="button" class="offer-nav offer-prev" data-offer-prev aria-label="العرض السابق">${arrow('prev')}</button><button type="button" class="offer-nav offer-next" data-offer-next aria-label="العرض التالي">${arrow('next')}</button></div><div class="offer-controls" ${offers.length<2?'hidden':''}><div class="offer-dots" role="group" aria-label="اختيار العرض">${offers.map((o,i)=>`<button type="button" data-offer-dot="${i}" aria-label="عرض الصورة ${i+1}" ${i?'':'aria-current="true"'}><span></span></button>`).join('')}</div><span id="offerPosition" aria-hidden="true"></span><button type="button" class="offer-play" data-offer-play></button></div><div class="offer-progress" aria-hidden="true" ${offers.length<2?'hidden':''}><span></span></div><p class="sr-only" id="offerStatus" role="status" aria-live="polite"></p>`;
    const slides=[...region.querySelectorAll('[data-offer-slide]')];
    const dots=[...region.querySelectorAll('[data-offer-dot]')];
    const play=region.querySelector('[data-offer-play]');
    const progress=region.querySelector('.offer-progress');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const listeners=new AbortController();const options={signal:listeners.signal};
    let index=-1,timer,transitionTimer,pointerStart;
    let manualPause=!settings.autoplay||reduced.matches,hover=false,focused=false;
    const interval=Math.max(3,Math.min(15,Number(settings.interval)||5))*1000;
    region.style.setProperty('--offer-duration',interval+'ms');
    function schedule(){
      clearTimeout(timer);
      region.classList.remove('is-playing');
      const playing=offers.length>1&&!manualPause&&!hover&&!focused&&!document.hidden;
      if(playing){
        // The progress bar restarts with the same timer, including after a pause.
        void progress.offsetWidth;
        region.classList.add('is-playing');
        timer=setTimeout(()=>show(index+1),interval);
      }
    }
    function playLabel(){
      play.setAttribute('aria-pressed',String(!manualPause));
      play.setAttribute('aria-label',manualPause?'تشغيل تبديل الصور التلقائي':'إيقاف تبديل الصور التلقائي');
      play.innerHTML=manualPause?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7Z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
    }
    function show(next,announce=false){
      const selected=((next%offers.length)+offers.length)%offers.length;
      if(selected===index){schedule();return;}
      const previous=index,first=index<0,direction=next<index?'prev':'next';
      index=selected;clearTimeout(transitionTimer);
      slides.forEach((slide,i)=>{
        slide.classList.remove('active','is-leaving','is-initial');
        slide.hidden=i!==index&&i!==previous;
        slide.inert=i!==index;
        slide.setAttribute('aria-hidden',String(i!==index));
      });
      const incoming=slides[index];incoming.dataset.direction=direction;
      if(previous>=0){
        const outgoing=slides[previous];outgoing.dataset.direction=direction;
        outgoing.classList.add('is-leaving');
      }
      // Leave the old photo underneath until the incoming photo covers it.
      // A layout flush starts a real transition, even after rapid navigation.
      void incoming.offsetWidth;
      incoming.classList.toggle('is-initial',first||reduced.matches);
      incoming.classList.add('active');
      transitionTimer=setTimeout(()=>{
        slides.forEach((slide,i)=>{if(i!==index){slide.hidden=true;slide.classList.remove('is-leaving');}});
      },first||reduced.matches?0:1150);
      dots.forEach((dot,i)=>{if(i===index)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');});
      // Keep the active dot visible without scrolling the visitor's page.
      const dotViewport=region.querySelector('.offer-dots');
      const dotBox=dots[index].getBoundingClientRect(),viewportBox=dotViewport.getBoundingClientRect();
      if(dotBox.left<viewportBox.left)dotViewport.scrollLeft+=dotBox.left-viewportBox.left-4;
      else if(dotBox.right>viewportBox.right)dotViewport.scrollLeft+=dotBox.right-viewportBox.right+4;
      region.dataset.currentOffer=offers[index].id;
      for(const nearby of [index,(index+1)%offers.length,(index+offers.length-1)%offers.length]){
        const image=slides[nearby].querySelector('img');if(image)image.loading='eager';
      }
      region.querySelector('#offerPosition').textContent=`${index+1} / ${offers.length}`;
      if(announce)region.querySelector('#offerStatus').textContent=`العرض ${index+1} من ${offers.length}: ${offers[index].title}`;
      schedule();
    }
    function pause(){manualPause=true;playLabel();schedule();}
    region.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.hasAttribute('data-offer-next'))show(index+1,true);
      if(button?.hasAttribute('data-offer-prev'))show(index-1,true);
      if(button?.hasAttribute('data-offer-dot'))show(Number(button.dataset.offerDot),true);
      if(button?.hasAttribute('data-offer-play')){manualPause=!manualPause;if(!manualPause){hover=false;focused=false;}playLabel();schedule();}
      if(button?.hasAttribute('data-offer-cta')){const offer=offers.find(o=>o.id===button.dataset.offerCta);if(offer&&navigate)navigate(offer);}
    },options);
    // Watch the entire hero, including its permanent headline and contact buttons.
    hero.addEventListener('mouseenter',()=>{hover=true;schedule();},options);
    hero.addEventListener('mouseleave',()=>{hover=false;schedule();},options);
    hero.addEventListener('focusin',()=>{focused=true;schedule();},options);
    hero.addEventListener('focusout',event=>{if(!hero.contains(event.relatedTarget)){focused=false;schedule();}},options);
    hero.addEventListener('keydown',event=>{
      if(event.key==='ArrowLeft'){event.preventDefault();show(index+1,true);}
      if(event.key==='ArrowRight'){event.preventDefault();show(index-1,true);}
    },options);
    hero.addEventListener('pointerdown',event=>{if(event.pointerType==='touch')pointerStart={x:event.clientX,y:event.clientY};},options);
    hero.addEventListener('pointerup',event=>{
      if(!pointerStart)return;
      const dx=event.clientX-pointerStart.x,dy=event.clientY-pointerStart.y;pointerStart=null;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)show(index+(dx<0?1:-1),true);
    },options);
    hero.addEventListener('pointercancel',()=>{pointerStart=null;},options);
    region.addEventListener('error',event=>{
      const image=event.target;
      if(image.matches?.('.offer-photo')&&!image.dataset.fallback){image.dataset.fallback='true';image.src=fallback?.querySelector('img')?.getAttribute('src')||'assets/hero.webp';}
    },{...options,capture:true});
    document.addEventListener('visibilitychange',schedule,options);
    reduced.addEventListener('change',()=>{if(reduced.matches)pause();},options);
    playLabel();show(0);
    return {next:()=>show(index+1,true),previous:()=>show(index-1,true),pause,destroy:()=>{clearTimeout(timer);clearTimeout(transitionTimer);region.classList.remove('is-playing');listeners.abort();}};
  }
  return {visibleOffers,safeSlideHref,mount};
});
