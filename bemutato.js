const root='/muszaki-bemutato/';
for(const frame of document.querySelectorAll('iframe[data-technical-form]')){
  const kind=frame.dataset.technicalForm;
  if(!['short','quote','newsletter'].includes(kind))continue;
  const section=frame.closest('.mu-embed');
  const gate=section.querySelector('.mu-news-gate');
  const toggle=gate?.querySelector('button');
  const open=show=>{
    frame.hidden=!show;
    if(toggle){
      toggle.setAttribute('aria-expanded',String(show));
      toggle.textContent=show?'Űrlap bezárása':'Űrlap betöltése';
    }
    if(show)frame.src=root+'_frames/mu-'+kind+'-preview.html';
    else{
      frame.removeAttribute('src');
      frame.removeAttribute('height');
    }
  };
  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow||event.origin!=='null'||frame.hidden)return;
    const d=event.data;
    if(d?.type==='technical-height'&&Number.isFinite(d.height)&&d.height>0)
      frame.height=String(Math.min(16000,Math.ceil(d.height)+2));
  });
  if(gate){gate.hidden=false;toggle.onclick=()=>open(frame.hidden);}
  else open(true);
}
const chat=document.querySelector('.mu-chat-dialog');
const openChat=document.querySelector('.mu-chat-open');
if(chat&&openChat){
  openChat.hidden=false;
  openChat.onclick=()=>chat.showModal();
  chat.querySelector('button').onclick=()=>chat.close();
}
const form=document.querySelector('.site-search');
if(form){
  let documents;
  const normalize=s=>s.toLocaleLowerCase('hu').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const box=document.createElement('div');
  box.setAttribute('aria-live','polite');
  box.className='demo-results';
  form.after(box);
  form.onsubmit=async ev=>{
    ev.preventDefault();
    const words=normalize(form.elements.s.value.trim()).split(/\s+/).filter(Boolean);
    box.replaceChildren();
    if(!words.length)return;
    try{
      documents??=await fetch(root+'talalatok.json',{credentials:'omit'}).then(r=>r.json());
      const matches=documents.filter(doc=>words.every(w=>doc.text.includes(w)));
      matches.sort((a,b)=>words.filter(w=>normalize(b.title).includes(w)).length-words.filter(w=>normalize(a.title).includes(w)).length);
      const summary=document.createElement('p');
      summary.textContent=matches.length?matches.length+' találat':'Nincs találat. Próbáljon másik kifejezést.';
      box.replaceChildren(summary);
      for(const doc of matches){
        const a=document.createElement('a');
        a.href=root+doc.path;
        a.textContent=doc.title;
        box.append(a);
      }
    }catch{box.textContent='A keresés most nem érhető el.';}
  };
}
