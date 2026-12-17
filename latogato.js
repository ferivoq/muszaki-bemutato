const $=s=>document.querySelector(s);
const each=(s,f)=>document.querySelectorAll(s).forEach(f);
// A szerkesztett tájékoztatókban az aktuális címsorokra mutasson a jegyzék.
const directory=$('.ref-document .ref-index');
if(directory){
  const headings=[...document.querySelectorAll('.ref-document .ref-chapter h2[id]')];
  directory.hidden=!headings.length;
  for(const list of [directory.querySelector('div'),directory.querySelector('details')]){
    list.querySelectorAll('a').forEach(a=>a.remove());
    for(const heading of headings){
      const a=document.createElement('a');
      a.href='#'+heading.id;
      a.textContent=heading.textContent;
      list.append(a);
    }
  }
}
const date=$('.topbar time');
if(date)date.textContent=new Intl.DateTimeFormat('hu-HU',{dateStyle:'full',timeZone:'Europe/Budapest'}).format(new Date());
const desktop=matchMedia('(min-width:1081px)');
const motion=matchMedia('(prefers-reduced-motion:no-preference)');
const controls='.site-header button[aria-controls]';
function toggle(button,on){
  button.setAttribute('aria-expanded',String(on));
  const target=document.getElementById(button.getAttribute('aria-controls'));
  if(target?.id==='search'){
    target.hidden=!on;
    if(on)target.querySelector('input').focus();
  }
}
function collapse(except){
  each(controls,b=>{
    if(b!==except&&!document.getElementById(b.getAttribute('aria-controls'))?.contains(except))toggle(b,false);
  });
}
each(controls,b=>b.addEventListener('click',()=>{
  const opening=b.getAttribute('aria-expanded')!=='true';
  collapse(b);
  toggle(b,opening);
}));
each('#menu li',li=>{
  const button=li.querySelector(':scope > .expand');
  if(!button)return;
  li.addEventListener('pointerenter',ev=>{
    if(desktop.matches&&ev.pointerType==='mouse'){collapse(button);toggle(button,true);}
  });
  li.addEventListener('pointerleave',ev=>{
    if(desktop.matches&&ev.pointerType==='mouse'&&!li.contains(document.activeElement))toggle(button,false);
  });
});
function closeOutside(ev){
  if(!ev.target.closest('.nav-bar')||ev.type==='click'&&ev.target.closest('#menu a'))collapse(null);
}
document.addEventListener('click',closeOutside);
document.addEventListener('focusin',closeOutside);
desktop.addEventListener('change',()=>collapse(null));
document.addEventListener('keydown',ev=>{
  if(ev.key!=='Escape')return;
  const expanded=[...document.querySelectorAll('.site-header button[aria-expanded=true]')].at(-1);
  if(expanded){toggle(expanded,false);expanded.focus();}
});
each('.call, .request-call',b=>b.addEventListener('click',()=>{
  if(b.closest('#menu')){
    collapse(null);
    $('[aria-controls="menu"]').focus();
  }
  $('.callback dialog').showModal();
}));
$('.ask')?.addEventListener('click',()=>$('.mu-chat-open')?.click());
each('.dismiss',b=>b.addEventListener('click',()=>b.closest('dialog').close()));
each('dialog',d=>d.addEventListener('click',ev=>{
  if(ev.target!==d)return;
  const rect=d.getBoundingClientRect();
  if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)d.close();
}));
// Telefonon az előző, képes válasz összecsukása a fejléc mögé tolhatja a megnyitott címet.
each('.clients summary',summary=>summary.addEventListener('click',()=>{
  requestAnimationFrame(()=>{
    if(summary.parentElement.open&&summary.getBoundingClientRect().top<$('.nav-bar').getBoundingClientRect().bottom){
      summary.scrollIntoView({block:'start',behavior:'instant'});
    }
  });
}));
const gallery=$('.gallery');
if(gallery){
  const dialog=$('.lightbox');
  const photos=[...gallery.children];
  for(const a of photos){
    const image=a.querySelector('img');
    if(image.src!==a.href){
      a.href=image.src;
      a.dataset.caption=image.alt;
    }
  }
  const more=$('.svc-more');
  if(more&&photos.length>8){
    const label=more.firstChild.textContent;
    const expand=on=>{
      photos.slice(8).forEach(photo=>photo.hidden=!on);
      more.setAttribute('aria-expanded',String(on));
      more.firstChild.textContent=on?'Kevesebb fotó ':label;
    };
    expand(false);
    more.hidden=false;
    more.addEventListener('click',()=>{
      const opening=more.getAttribute('aria-expanded')!=='true';
      expand(opening);
      (opening?photos[8]:more).focus();
      if(!opening)more.scrollIntoView({block:'center'});
    });
  }
  let index=0;
  function show(n){
    index=(n+photos.length)%photos.length;
    const img=dialog.querySelector('img');
    img.src=photos[index].href;
    img.alt=photos[index].querySelector('img').alt;
    dialog.querySelector('p').textContent=photos[index].dataset.caption||img.alt;
  }
  photos.forEach((a,i)=>a.addEventListener('click',ev=>{ev.preventDefault();show(i);dialog.showModal();}));
  each('.lightbox .turn button',(b,i)=>b.onclick=()=>show(index+(i?1:-1)));
  dialog.onkeydown=ev=>{
    if(ev.key==='ArrowRight')show(index+1);
    if(ev.key==='ArrowLeft')show(index-1);
  };
}
// JavaScript nélkül minden vélemény teljes terjedelemben olvasható.
each('.read-review',button=>{
  const text=button.previousElementSibling;
  const check=()=>{button.hidden=text.classList.contains('clamped')&&text.scrollHeight<=text.clientHeight;};
  text.classList.add('clamped');
  new ResizeObserver(check).observe(text);
  button.onclick=()=>{
    const closed=text.classList.toggle('clamped');
    button.setAttribute('aria-expanded',String(!closed));
    button.textContent=closed?'Olvass tovább':'Kevesebb';
  };
});
each('.more-reviews',button=>{
  const rest=document.getElementById(button.getAttribute('aria-controls'));
  const label=button.textContent;
  rest.hidden=true;
  button.hidden=false;
  button.onclick=()=>{
    rest.hidden=!rest.hidden;
    button.setAttribute('aria-expanded',String(!rest.hidden));
    button.textContent=rest.hidden?label:'Kevesebb vélemény';
  };
});

const banner=$('[data-cookie-banner]');
const key='mu-video-choice-v1';
let choice;
try{choice=localStorage.getItem(key);}catch{}
const video=$('[data-video]');
function apply(){
  if(!video)return;
  video.querySelector('span b').textContent=choice==='accept'?'Videó lejátszása':'Lejátszás a YouTube engedélyezésével';
  if(choice!=='accept'){
    video.parentElement.querySelector('iframe')?.remove();
    video.hidden=false;
  }
}
apply();
if(video){
  banner.hidden=!!choice;
  video.addEventListener('click',()=>{
    const frame=document.createElement('iframe');
    frame.title='Műszaki értékbecslés';
    frame.allow='autoplay; fullscreen';
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(video.dataset.video)+'?autoplay=1';
    video.hidden=true;
    video.after(frame);
    banner.hidden=true;
  });
}
$('[data-settings]')?.addEventListener('click',()=>{
  banner.hidden=false;
  banner.querySelector('button').focus();
});
each('[data-choice]',b=>b.addEventListener('click',()=>{
  choice=b.dataset.choice;
  try{localStorage.setItem(key,choice);}catch{}
  apply();
  banner.hidden=true;
}));
if(motion.matches&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      observer.unobserve(entry.target);
      if(entry.boundingClientRect.top>0)entry.target.animate(
        [{transform:'translateY(14px)',opacity:.58},{transform:'translateY(0)',opacity:1}],
        {duration:430,easing:'cubic-bezier(.18,.65,.31,1)'});
    }
  },{rootMargin:'0px 0px 30px'});
  each('[data-reveal],.section-title,.tiles .info,.svc-options article,.svc-study picture,.svc-person,.ref-feature picture,.inq-process li,.post-grid article',el=>{
    if(el.getBoundingClientRect().top>=innerHeight)observer.observe(el);
  });
}
if('IntersectionObserver' in window && !$('.site-header')){
  const observer=new IntersectionObserver(entries=>{
    document.body.classList.toggle('form-visible',entries.some(entry=>entry.isIntersecting));
  });
  const form=$('.mu-embed');
  if(form)observer.observe(form);
}