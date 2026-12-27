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
    const photo=photos[index];
    const thumb=photo.querySelector('img');
    const caption=dialog.querySelector('p');
    // A nagy kép csak megnyitáskor kell. Lapozáskor a méret és a leírás is a kiválasztott képet kövesse.
    const img=dialog.querySelector('img')||new Image();
    img.width=Number(thumb.getAttribute('width'));
    img.height=Number(thumb.getAttribute('height'));
    img.alt=thumb.alt;
    img.src=photo.href;
    if(!img.isConnected)caption.before(img);
    caption.textContent=photo.dataset.caption||img.alt;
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
    button.textContent=closed?'Teljes vélemény':'Kevesebb';
  };
});
const lift=$('.back-top');
if(lift){
  const update=()=>{lift.hidden=scrollY<420;};
  update();
  addEventListener('scroll',update,{passive:true});
  lift.onclick=ev=>{
    ev.preventDefault();
    document.body.focus({preventScroll:true});
    scrollTo({top:0,behavior:motion.matches?'smooth':'instant'});
  };
}

const banner=$('[data-cookie-banner]');
const video=$('[data-video]');
// A korábbi választás az e-mail-hivatkozások mérésére még nem vonatkozott.
const key='mu-demo-video-v1';
let choice;
function readChoice(){
  try{
    const c=JSON.parse(localStorage.getItem(key));
    if(Number.isSafeInteger(c?.expires)&&c.expires>Date.now()&&
      typeof c.video==='boolean')return c;
  }catch{}
}
function apply(next,manual=false){
  choice=next;
  if(video){
    video.querySelector('span b').textContent=choice?.video?'Videó lejátszása':'Lejátszás a YouTube engedélyezésével';
    if(!choice?.video){
      video.parentElement.querySelector('iframe')?.remove();
      video.hidden=false;
    }
  }
}
function options(){
  banner.querySelector('[name=video]').checked=!!choice?.video;
}
function refresh(){
  apply(readChoice());
  if(!choice)banner.hidden=false;
  options();
}
if(banner){
  apply(readChoice());
  options();
  banner.hidden=!!choice;
  $('[data-settings]')?.addEventListener('click',()=>{
    options();
    banner.hidden=false;
    banner.querySelector('summary').focus();
  });
  each('[data-choice]',b=>b.addEventListener('click',()=>{
    const enabled=name=>b.dataset.choice==='accept'||b.dataset.choice==='save'&&banner.querySelector('[name='+name+']').checked;
    const next={video:enabled('video'),expires:Date.now()+180*86400000};
    try{localStorage.setItem(key,JSON.stringify(next));}catch{}
    banner.hidden=true;
    apply(next,true);
  }));
  addEventListener('storage',e=>{if(e.key===key||e.key===null)refresh();});
  addEventListener('pageshow',e=>{if(e.persisted)refresh();});
}
video?.addEventListener('click',()=>{
  const frame=document.createElement('iframe');
  frame.title='Műszaki értékbecslés';
  frame.allow='autoplay; fullscreen';
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(video.dataset.video)+'?autoplay=1';
  video.hidden=true;
  video.after(frame);
});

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