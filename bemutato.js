(function connect(api,forms,bot,prefix=''){
  const demo=prefix&&location.origin==='https://ferivoq.github.io'&&location.pathname.startsWith(prefix+'/');
  const live=demo||!prefix&&['https://muszaki-ertekbecsles.hu','https://www.muszaki-ertekbecsles.hu'].includes(location.origin);
  const confirmed=new Set();
  function allowed(kind,url,method){
    if(!live||typeof url!=='string'||!url.startsWith(api+'/'))return false;
    if(Object.hasOwn(forms,kind)){
      const quote=api+'/forms/'+forms[kind].id;
      return method==='GET'&&url===quote||method==='POST'&&url===quote+'/submissions';
    }
    if(kind!=='chat')return false;
    const path=url.slice(api.length);
    if(method==='GET'&&path==='/chatbots/'+bot)return true;
    if(method==='POST'&&['/chat/sessions','/chat/messages','/leads'].includes(path))return true;
    const session=/^\/chat\/sessions\/[a-zA-Z0-9_-]{1,128}(\/(?:consent|introduction))?$/.exec(path);
    return session&&(session[1]?method==='POST':['GET','DELETE'].includes(method));
  }
  // A szolgáltató élő kérdőívét, feltételeit, sorrendjét és kapcsolt
  // adatbekérőjét módosítás nélkül kapja meg a saját megjelenítője.
  async function relay(frame,kind,{url,method,body,authorization},port,onError){
    try{
      if(!allowed(kind,url,method))throw Error();
      const headers={};
      if(method==='POST'){
        if(typeof body!=='string'||body.length>512000)throw Error();
        JSON.parse(body);
        headers['Content-Type']='application/json';
      }
      if(kind==='chat'&&typeof authorization==='string'&&authorization.startsWith('Bearer '))headers.Authorization=authorization;
      const controller=new AbortController();
      port.onmessage=()=>controller.abort();
      const response=await fetch(url,{
        method,headers,body:method==='POST'?body:undefined,
        credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal
      });
      if(method==='GET'&&!response.ok&&(kind!=='chat'||url===api+'/chatbots/'+bot))throw Error();
      if(Object.hasOwn(forms,kind)&&method==='POST'&&response.status===201){
        const receipt=await response.json();
        port.postMessage({status:201,contentType:'application/json',body:JSON.stringify(receipt)});
        // A szolgáltató az ismételt kérésre ugyanazt a nyugtát adhatja.
        // Csak az eredmény típusát adjuk át a szülőoldalnak.
        const id=receipt?.data?.id;
        if(typeof id==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)&&
          !confirmed.has(id)&&!controller.signal.aborted&&frame.isConnected&&!frame.hidden){
          confirmed.add(id);
          window.dispatchEvent(new CustomEvent('mu-lead',{detail:'quote'}));
        }
        return;
      }
      const result={status:response.status,contentType:response.headers.get('content-type'),body:response.body};
      try{port.postMessage(result,response.body?[response.body]:[]);}
      catch{port.postMessage({...result,body:await response.arrayBuffer()});}
    }catch{
      port.postMessage(null);
      if(method==='GET'&&allowed(kind,url,method)&&frame.isConnected&&
        (kind!=='chat'||url===api+'/chatbots/'+bot))onError();
    }
    finally{port.close();}
  }

  function listen(frame,kind,onError){
    window.addEventListener('message',event=>{
      if(!frame.isConnected||frame.hidden||event.origin!=='null'||event.source!==frame.contentWindow)return;
      const data=event.data;
      if(data?.type==='technical-fetch'&&event.ports.length===1)relay(frame,kind,data,event.ports[0],onError);
      if(data?.type==='technical-error')onError();
      if(kind!=='chat'&&data?.type==='technical-height'&&Number.isFinite(data.height)&&data.height>0){
        frame.height=String(Math.min(16000,Math.ceil(data.height)+2));
      }
    });
  }
  for(const frame of document.querySelectorAll('iframe[data-technical-form]')){
    const kind=frame.dataset.technicalForm;
    if(kind!=='newsletter'&&!Object.hasOwn(forms,kind))continue;
    const root=frame.closest('.mu-embed');
    const error=root.querySelector('.mu-embed-error');
    if(live)root.querySelector('[data-short-backup]')?.remove();
    let notice;
    if(demo&&kind!=='newsletter'){
      frame.sandbox.add('allow-forms');
      notice=document.createElement('p');
      notice.textContent='Valódi ajánlatkérés. A beküldött adatokat a Rétköz munkatársai kapják meg.';
      frame.before(notice);
      const link=error.querySelector('a');
      link.href='https://muszaki-ertekbecsles.hu/'+(kind==='short'?'#hirlevel':'kapcsolat-arajanlatkeres/');
      link.textContent='Ajánlatkérés az éles oldalon';
    }
    const gate=root.querySelector('.mu-news-gate');
    const toggle=gate?.querySelector('button');
    function open(show){
      error.hidden=true;
      frame.hidden=!show;
      if(toggle){
        toggle.setAttribute('aria-expanded',String(show));
        toggle.textContent=show?'Űrlap bezárása':'Űrlap betöltése';
      }
      if(show)frame.src=prefix+'/_frames/mu-'+kind+(live&&(!prefix||kind!=='newsletter')?'':'-preview')+'.html';
      else{
        frame.removeAttribute('src');
        frame.removeAttribute('height');
      }
    }
    listen(frame,kind,()=>{
      open(false);
      notice?.remove();
      error.hidden=false;
    });
    if(gate){
      gate.hidden=false;
      toggle.onclick=()=>open(frame.hidden);
    }else open(true);
  }

  const trigger=document.querySelector('.mu-chat-open');
  const dialog=document.querySelector('.mu-chat-dialog');
  if(!trigger||!dialog||trigger.hasAttribute('data-system-chat'))return;
  const info=dialog.querySelector('.mu-chat-info');
  const override=trigger.dataset.layoutChatbot;
  if(override)bot=override;
  if(demo){
    const link=info.querySelector('a');
    link.textContent='Beszélgetés az éles oldalon';
    link.href='https://muszaki-ertekbecsles.hu/';
  }
  trigger.hidden=false;
  trigger.onclick=()=>{
    if(live&&!dialog.querySelector('iframe')){
      const frame=document.createElement('iframe');
      frame.title='Műszaki asszisztens';
      frame.sandbox='allow-scripts allow-forms allow-popups';
      frame.referrerPolicy='no-referrer';
      listen(frame,'chat',()=>{
        frame.remove();
        info.querySelector('p').textContent='Az asszisztens jelenleg nem érhető el.';
        info.hidden=false;
      });
      info.hidden=true;
      frame.src=prefix+'/_frames/mu-chat.html#'+bot;
      dialog.append(frame);
    }
    dialog.showModal();
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
})("https://system.ertekbecslunk.hu/api/v1",{"short":{"id":"muszaki-rovid-ajanlatkeres"},"quote":{"id":"muszaki-eszkoz-ajanlatkeres"}},"retkoz-muszaki-asszisztens","/muszaki-bemutato");
const root='/muszaki-bemutato/';
// A WordPress és a Webgalamb külön űrlapjai a saját oldalukon küldhetők el.
if(location.origin==='https://ferivoq.github.io'&&location.pathname.startsWith(root)){
  const liveLink=(path,label)=>{
    const a=document.createElement('a');
    a.href='https://muszaki-ertekbecsles.hu/'+path;
    a.textContent=label;
    a.className='action';
    return a;
  };
  document.querySelector('.inq-address .contact-form button[type=submit]')?.replaceWith(
    liveLink('kapcsolat-arajanlatkeres/#wpcf7-f738-p4430-o1','Kérdés írása az éles oldalon'));
  document.querySelector('.callback .contact-form button[type=submit]')?.replaceWith(
    liveLink('','Visszahívás az éles oldal telefonos gombjával'));
  document.querySelector('.mu-news-gate')?.replaceChildren(
    liveLink('ertekbecsles-ertesito/','Könyvigénylés az éles oldalon'));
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
