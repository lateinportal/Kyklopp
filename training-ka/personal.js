/* Only the public project key is shipped. Link capabilities are checked by PostgreSQL. */
(()=>{
 'use strict';
 const project='https://nxdnxqukjxrrpjljmsxn.supabase.co';
 const publicKey='sb_publishable_7LjyA4sSKa9LvffU4tuSBg_5-e61e3i';
 const token=location.hash.slice(1),writer=crypto.randomUUID();
 const assets=new URL('.',document.currentScript.src);
 const buildVersion=new URL(document.currentScript.src).searchParams.get('v');
 const linkBase=new URL('../u/',assets).href;
 let managerDialog=null;
 const $=id=>document.getElementById(id)||managerDialog?.querySelector('#'+id);
 function openManagerForm(which,trigger){
  if(token||!['create','library','catalog'].includes(which)||managerDialog)return false;
  const formSection=$(which),home=formSection.parentNode,after=formSection.nextSibling;
  let host=document;
  try{if(parent!==window&&parent.location.origin===location.origin&&parent.document.getElementById('personal-training-panel'))host=parent.document;}catch{}
  if(!host.getElementById('personal-manager-dialog-style')){
   const style=host.createElement('style');style.id='personal-manager-dialog-style';style.textContent=`
   .personal-manager-dialog{box-sizing:border-box;width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 40px);overflow:auto;margin:auto;padding:28px;border:1px solid #dce5ed;border-radius:16px;background:white;color:#233b50;font:15px/1.6 system-ui,sans-serif}
   .personal-manager-dialog::backdrop{background:rgba(24,43,62,.35)}
   .personal-manager-dialog>section{background:transparent;border:0;padding:0;margin:0;border-radius:0}
   .personal-manager-dialog h2{font:700 25px/1.3 system-ui,sans-serif;margin:0 32px 22px 0}
   .personal-manager-dialog label{display:block;margin:0 0 6px}
   .personal-manager-dialog input,.personal-manager-dialog select{box-sizing:border-box;display:block;width:100%;min-height:44px;margin:0 0 16px;padding:9px 12px;border:1px solid #b7cadd;border-radius:8px;font:inherit}
   .personal-manager-dialog button{min-height:42px;padding:8px 14px;border:1px solid #216fbb;border-radius:8px;background:#216fbb;color:#fff;font:inherit;cursor:pointer}
   .personal-manager-dialog .manager-dialog-close{position:absolute;top:12px;right:12px;min-height:32px;width:32px;padding:0;background:white;border:0;color:#526b80;font-size:25px}
   .personal-manager-dialog :focus-visible{outline:3px solid #91c5f6;outline-offset:2px}
   .personal-manager-dialog button:disabled{opacity:.6;cursor:wait}
   .personal-manager-dialog .template-file-list{padding-left:20px;margin:0 0 16px;overflow-wrap:anywhere;font-size:13px}
   .personal-manager-dialog .template-file-list li[data-state=error]{color:#b32f3d}
   .personal-manager-dialog .template-file-list li[data-state=saved]{color:#247344}`;host.head.append(style);
  }
  const dialog=host.createElement('dialog');managerDialog=dialog;dialog.className='personal-manager-dialog';dialog.setAttribute('aria-labelledby',which+'-heading');
  const close=host.createElement('button');close.type='button';close.className='manager-dialog-close';close.textContent='×';close.setAttribute('aria-label','Schließen');close.onclick=()=>dialog.close();
  formSection.hidden=false;dialog.append(close,formSection);host.body.append(dialog);
  const previousOverflow=host.documentElement.style.overflow;host.documentElement.style.overflow='hidden';
  dialog.addEventListener('close',()=>{formSection.hidden=true;home.insertBefore(formSection,after?.parentNode===home?after:null);dialog.remove();managerDialog=null;host.documentElement.style.overflow=previousOverflow;if(trigger?.isConnected)trigger.focus({preventScroll:true});},{once:true});
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();});
  dialog.showModal();formSection.querySelector('input,select')?.focus({preventScroll:true});return true;
 }
 if(!token)window.KykloppPersonalManager={open:openManagerForm};
 const journalKey='kyklopp-personal-draft-'+token;
 let snapshot,memory={},adapter,claimed=false,blocked=false,dirty=false,saving=false,pendingAnswers=false;
 let generation=0,timer,polling=false,pendingRequest=null,pendingGeneration=0,settingsBusy=false,teacherRefresh;
 let activeDialog=null,modalSurfaces=[],modalBackdrop='rgba(255,255,255,.86)';
 let templateDocument=null,embedChannel=null,embedSettingsDirty=false,embedLive=false,embeddedModal=false,embeddedHeight=null;
 let toolDock=null,toolData=null,dockLoading=null;
 let trainingListFingerprint=null,trainingListRequest=0,openingTraining=false;
 let libraryFingerprint=null,libraryRequest=0,deletingTemplate=false;
 async function showToolDock(data){
  if(data?.kind==='drag-preview'){
   if(data.active!==true){toolDock?.dragPreview({active:false});return;}
   if(Number.isFinite(data.x)&&Number.isFinite(data.y)&&typeof data.text==='string'&&data.text.length<=1000&&!activeDialog&&!embeddedModal)toolDock?.dragPreview(data);
   return;
  }
  if(data){
   if(!['aci','bank','macrons'].includes(data.kind)||typeof data.html!=='string'||typeof data.css!=='string'||data.html.length+data.css.length>200000||!['left','top','width','height'].every(key=>Number.isFinite(data[key])))return;
   data={...data,...Object.fromEntries(['left','top','width','height'].map(key=>[key,Math.max(0,Math.min(100000,data[key]))]))};
  }
  toolData=data;
  if(!data){toolDock?.update(null);return;}
  dockLoading??=import(new URL('dock.js?v='+(buildVersion||'1'),assets));
  const {createWorksheetDock}=await dockLoading;
  toolDock??=createWorksheetDock(window,$('exercise'),action=>adapter?.toolAction?.(action));
  toolDock.update(activeDialog||embeddedModal?null:toolData);
 }
 window.addEventListener('pagehide',()=>{toolDock?.destroy();toolDock=null;closeModalSurfaces();});
 window.addEventListener('pageshow',()=>{if(activeDialog||embeddedModal){openModalSurfaces();positionDialog();}if(toolData)showToolDock(toolData);});
 const status=text=>{
  $('status').textContent=text;
  $('status').hidden=snapshot?.role==='admin'&&['Gespeicherter Stand geladen','Bereit','Gespeichert','Einstellungen gespeichert','Bearbeitungsstand aktualisiert'].includes(text);
 };
 const valid=/^(?:[A-Za-z0-9_-]{22}|[0-9a-f]{64})$/;
 async function rpc(name,body,accessToken){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch(project+'/rest/v1/rpc/kyklopp_personal_'+name,{
    method:'POST',signal:controller.signal,headers:{apikey:publicKey,'Content-Type':'application/json',
     ...(accessToken?{Authorization:'Bearer '+accessToken}:{})},body:JSON.stringify(body)
   });
   const data=await response.json().catch(()=>null);
   if(!response.ok){const error=new Error(data?.message||'Verbindung fehlgeschlagen.');error.status=response.status;throw error;}
   return data;
  }finally{clearTimeout(timeout);}
 }
 function showNotice(text,actions=[]){
  $('notice').hidden=false;$('notice-text').textContent=text;
  for(const id of ['reload','takeover','export','retry','refresh-answers'])$(id).hidden=!actions.includes(id);
 }
 function cache(){
  if(snapshot?.role!=='student')return;
  try{localStorage.setItem(journalKey,JSON.stringify({revision:snapshot.revision,run:memory}));}
  catch{showNotice('Der lokale Sicherungsstand konnte nicht gespeichert werden. Halte diese Seite bis zur Online-Bestätigung geöffnet.',['export','retry']);}
 }
 function modified(){
  if(snapshot.role!=='student'||blocked||!claimed)return;
  dirty=true;generation++;cache();status('Wird gespeichert …');
  clearTimeout(timer);timer=setTimeout(flush,500);
 }
 async function flush(){
  if(!dirty||saving||blocked||!claimed)return;
  saving=true;
  if(!pendingRequest){
   pendingGeneration=generation;
   pendingRequest={p_token:token,p_writer:writer,p_revision:snapshot.revision,
    p_run:structuredClone(memory),p_request:crypto.randomUUID()};
  }
  try{
   const lease=await rpc('claim',{p_token:token,p_writer:writer,p_takeover:false});
   if(!lease.claimed){const error=new Error('writer_changed');error.status=409;throw error;}
   const saved=await rpc('save',pendingRequest);
   snapshot={...snapshot,revision:saved.revision,updatedAt:saved.updatedAt};
   pendingRequest=null;
   dirty=generation!==pendingGeneration;
   cache();
   if(!dirty){localStorage.removeItem(journalKey);status('Gespeichert');}
  }catch(error){
   if(error.status===409){
    blocked=true;adapter?.lock();
    showNotice('Auf einem anderen Gerät wurde weitergearbeitet. Dein lokaler Stand bleibt hier erhalten. Lade den Online-Stand, um dort weiterzumachen.',['export','reload']);
    status('Abgleich erforderlich');
   }else{
    status('Verbindung unterbrochen · Änderungen lokal gesichert');
    showNotice('Deine Änderungen warten auf die Online-Speicherung. Halte diese Seite geöffnet oder sichere den lokalen Stand.',['retry','export']);
   }
  }finally{saving=false;if(dirty&&!blocked)timer=setTimeout(flush,3000);}
 }
 async function saveSettings(settings){
  if(settingsBusy||snapshot.role==='view'||blocked)return false;
  // Lesson changes must not erase the teacher's separate corrections.
  if(!Object.hasOwn(settings,'translationReviews')&&snapshot.settings.translationReviews)settings={...settings,translationReviews:snapshot.settings.translationReviews};
  settingsBusy=true;
  status('Einstellungen werden gespeichert …');
  try{
   const result=await rpc('settings',{p_token:token,p_revision:snapshot.settingsRevision,p_settings:settings});
   snapshot.settings=result.settings;snapshot.settingsRevision=result.settingsRevision;
   if(embedChannel)postEmbed('settings-update',{settings:result.settings});
   status('Einstellungen gespeichert');
   return true;
  }catch(error){
   showNotice(error.status===409?'Die Einstellungen wurden inzwischen auf einem anderen Gerät geändert. Lade zuerst den aktuellen Online-Stand. Deine laufende Runde bleibt erhalten.':'Die Einstellungen konnten nicht gespeichert werden. Versuche es bei bestehender Verbindung erneut.',['reload']);
   status('Einstellungen noch nicht gespeichert');
   return false;
  }finally{settingsBusy=false;}
 }
 function renderLinks(){
  $('links').hidden=snapshot.role!=='admin';
  if(snapshot.role!=='admin')return;
  $('links').open=true;
  const tokens=[['Schüler · bearbeiten',snapshot.studentToken],['Ansicht · für Eltern oder Lehrer zum Mitverfolgen',snapshot.viewToken]];
  $('link-fields').replaceChildren();
  for(const [label,value] of tokens){
   const row=document.createElement('div');row.className='link-row';
   const text=document.createElement('label'),input=document.createElement('input'),button=document.createElement('button');
   const id='link-'+value.slice(0,8);input.id=id;text.htmlFor=id;text.textContent=label;
   input.readOnly=true;input.value=linkBase+'#'+value;
   button.type='button';button.textContent='Kopieren';
   button.onclick=async()=>{try{await navigator.clipboard.writeText(input.value);button.textContent='Kopiert';}
    catch{input.focus();input.select();button.textContent='Link markieren';}};
   const actions=document.createElement('div');actions.className='link-actions';
   const open=document.createElement('a');open.className='link-open';open.textContent='Öffnen';
   open.href=input.value;open.target='_blank';open.rel='noopener noreferrer';
   open.setAttribute('aria-label',label+' öffnen (neuer Tab)');
   actions.append(button,open);row.append(text,input,actions);$('link-fields').append(row);
  }
 }
 async function loadFrame(){
  showToolDock(null);
  adapter=null;
  const frame=$('exercise');frame.hidden=false;
  frame.title=snapshot.template?.title||'Persönliche Übungen';
  if(snapshot.template?.kind==='html'){
   try{
    const {prepareEmbeddedHTML}=await import(new URL('embed.js?v='+(buildVersion||'1'),assets));
    templateDocument??=await rpc('document',{p_token:token});
    embedChannel=crypto.randomUUID();
    embedSettingsDirty=false;embedLive=false;embeddedHeight=null;
    // Local checkers need submit events; the injected CSP still blocks form navigation.
    frame.setAttribute('sandbox','allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox');
    frame.removeAttribute('src');
    frame.srcdoc=prepareEmbeddedHTML(templateDocument.html,{channel:embedChannel,role:snapshot.role,
     writable:snapshot.role==='student'&&claimed&&!blocked,settings:snapshot.settings,run:memory});
   }catch(error){status('Die Übung konnte nicht geöffnet werden.');showNotice(error.message);}
   return;
  }
  frame.removeAttribute('sandbox');frame.removeAttribute('srcdoc');embedChannel=null;
  const source=new URL('exercise.html',assets);
  if(buildVersion)source.searchParams.set('v',buildVersion);
  frame.src=source.href;
 }
 function storage(){
  const readonly=snapshot.role!=='student'||blocked||!claimed;
  return {
   getItem:key=>memory[key]??null,
   setItem(key,value){if(readonly)return;if(memory[key]===String(value))return;memory[key]=String(value);modified();},
   removeItem(key){if(readonly)return;delete memory[key];modified();}
  };
 }
 function openModalSurfaces(backdrop){
  if(backdrop&&CSS.supports('background-color',backdrop))modalBackdrop=backdrop;
  for(const item of modalSurfaces)item.cover.style.backgroundColor=modalBackdrop;
  if(modalSurfaces.length)return;
  let current=window,foreground=$('exercise');
  try{
   for(;;){
    const doc=current.document,cover=doc.createElement('div'),style=doc.documentElement.style;
    cover.className='personal-modal-backdrop';
    cover.style.cssText='position:fixed;inset:0;z-index:2147483000;background:'+modalBackdrop;
    cover.addEventListener('click',()=>{
     if(activeDialog){
      const dialog=activeDialog;
      for(const type of ['pointerdown','pointerup','click'])if(dialog.open)dialog.dispatchEvent(new MouseEvent(type,{bubbles:true,clientX:0,clientY:0}));
     }else postEmbed('modal-backdrop');
    });
    modalSurfaces.push({cover,style,overflow:style.overflow,gutter:style.scrollbarGutter,foreground,position:foreground.style.position,zIndex:foreground.style.zIndex});
    doc.body.append(cover);
    if(current.getComputedStyle(foreground).position==='static')foreground.style.position='relative';
    foreground.style.zIndex='2147483001';
    // Overlay scrollbars reserve no space; forcing a gutter would shift the page.
    if(current.innerWidth-doc.documentElement.clientWidth>0)style.scrollbarGutter='stable';
    style.overflow='hidden';
    if(current===current.parent)break;
    foreground=current.frameElement;current=current.parent;
   }
  }catch{ /* The local surface still works if a cross-origin ancestor is inaccessible. */ }
 }
 function closeModalSurfaces(){
  for(const item of modalSurfaces){
   item.cover.remove();item.style.overflow=item.overflow;item.style.scrollbarGutter=item.gutter;
   item.foreground.style.position=item.position;item.foreground.style.zIndex=item.zIndex;
  }
  modalSurfaces=[];
 }
 function positionDialog(){
  if(!activeDialog&&!embeddedModal)return;
  let current=window,offset=$('exercise').getBoundingClientRect().top;
  try{while(current!==current.parent){offset+=current.frameElement.getBoundingClientRect().top;current=current.parent;}}catch{}
  const viewport=current.visualViewport,height=viewport?.height||current.innerHeight;
  const metrics={top:(viewport?.offsetTop||0)+height/2-offset,maxHeight:Math.max(180,height-48)};
  if(activeDialog){
   Object.assign(activeDialog.style,{position:'fixed',inset:'auto',left:'50%',top:metrics.top+'px',margin:'0',transform:'translate(-50%,-50%)',maxHeight:metrics.maxHeight+'px',overflowY:'auto'});
   activeDialog.style.setProperty('--personal-dialog-top',metrics.top+'px');
   activeDialog.style.setProperty('--personal-dialog-height',metrics.maxHeight+'px');
  }else postEmbed('modal-position',metrics);
 }
 function closeDialog(){
  if(!activeDialog)return;
  activeDialog=null;
  toolDock?.update(toolData);
  closeModalSurfaces();
 }
 function prepareDialog(dialog){
  if(!activeDialog)openModalSurfaces(dialog.ownerDocument.defaultView.getComputedStyle(dialog,'::backdrop').backgroundColor);
  activeDialog=dialog;toolDock?.update(null);positionDialog();
  dialog.addEventListener('close',closeDialog,{once:true});
 }
 async function claim(takeover=false){
  const result=await rpc('claim',{p_token:token,p_writer:writer,p_takeover:takeover});
  claimed=result.claimed;
  if(!claimed){
   blocked=true;adapter?.lock();
   showNotice('Dieser Schülerlink wird gerade auf einem anderen Gerät bearbeitet. Du kannst den Stand ansehen oder hier übernehmen.',['takeover']);
  }
  return claimed;
 }
 async function refresh(){
  if(polling||settingsBusy)return;
  polling=true;
  try{
   const remote=await rpc('snapshot',{p_token:token});
   if(snapshot.role==='student'&&!blocked){
    if(!await claim())return;
    if(remote.revision>snapshot.revision&&!saving){
     blocked=true;adapter?.lock();
     showNotice('Der Online-Stand wurde auf einem anderen Gerät geändert. Lade ihn zum Weiterarbeiten.',['reload',...(dirty?['export']:[])]);
    }
   }
   if(!settingsBusy&&remote.settingsRevision>snapshot.settingsRevision){
    if(adapter?.settingsDirty()){
     showNotice('Es gibt neue Einstellungen. Deine ungespeicherte Auswahl bleibt sichtbar. Lade den Online-Stand, um die neue Auswahl zu übernehmen.',['reload']);
    }else{
     snapshot.settings=remote.settings;snapshot.settingsRevision=remote.settingsRevision;
     adapter?.applySettings(remote.settings);
     status('Neue Einstellungen geladen · gelten für den nächsten Durchlauf');
    }
   }
   if(snapshot.role!=='student'&&remote.revision>snapshot.revision){
    if(adapter?.settingsDirty())status('Neue Antworten verfügbar · zuerst Einstellungen speichern');
    else{
     const nextRun={...remote.run};
     if(adapter?.applyRun?.(nextRun)){
      snapshot=remote;memory=nextRun;
      if(pendingAnswers){$('notice').hidden=true;pendingAnswers=false;}
      status('Bearbeitungsstand aktualisiert');
     }else{
      pendingAnswers=true;
      showNotice('Neue Antworten sind verfügbar. Diese Übung unterstützt noch keine direkte Aktualisierung. Deine geöffnete Aufgabe bleibt stehen. Über „Antworten laden“ kannst du die Übung mit dem aktuellen Stand neu öffnen.',['refresh-answers']);
      status('Neue Antworten verfügbar');
     }
    }
   }
  }catch{if(snapshot.role!=='student')status('Verbindung unterbrochen · letzter geladener Stand');}
  finally{polling=false;}
 }
 function keepInputVisible(rect){
  if(!rect||!Number.isFinite(rect.top)||!Number.isFinite(rect.bottom)||activeDialog||embeddedModal)return;
  let frame=$('exercise'),current=window,top=rect.top,bottom=rect.bottom;
  try{for(;;){
   const bounds=frame.getBoundingClientRect();top+=bounds.top;bottom+=bounds.top;
   const viewport=current.visualViewport,visibleTop=(viewport?.offsetTop||0)+20;
   const visibleBottom=(viewport?.offsetTop||0)+(viewport?.height||current.innerHeight)-24;
   const delta=top<visibleTop?top-visibleTop:bottom>visibleBottom?Math.min(bottom-visibleBottom,top-visibleTop):0;
   if(Math.abs(delta)>2){current.scrollBy({top:delta,left:0,behavior:'instant'});top-=delta;bottom-=delta;}
   if(current===current.parent)break;frame=current.frameElement;if(!frame)break;current=current.parent;
  }}catch{}
 }
 function scrollExerciseTop(){
  if(snapshot.role!=='student')return;
  let current=window;
  try{for(;;){current.scrollTo({top:0,left:0,behavior:'instant'});if(current===current.parent)break;current=current.parent;}}catch{}
 }
 window.KAPersonal={
  scrollToStart:scrollExerciseTop,inputVisibility:keepInputVisible,
  storage,saveSettings,prepareDialog,closeDialog,showTools:showToolDock,
  syncDialog(){if(activeDialog&&(!activeDialog.isConnected||!activeDialog.open))closeDialog();},
  initialSettings:()=>structuredClone(snapshot.settings),
  role:()=>snapshot.role,
  canWrite:()=>snapshot.role==='student'&&claimed&&!blocked,
  attach(api){adapter=api;if(!this.canWrite())api.lock();scheduleViewport();},
  height(value){
   if(Number.isFinite(value)){
    const frame=$('exercise');let minimum=800;
    if(snapshot.role!=='student'){
     // A shorter task must not collapse the document below the reader's viewport.
     // Include every outer frame: the teacher page auto-sizes this wrapper too.
     let current=window,offset=frame.getBoundingClientRect().top;
     try{while(current!==current.parent){offset+=current.frameElement.getBoundingClientRect().top;current=current.parent;}}catch{}
     minimum=Math.max(minimum,current.innerHeight-offset+2);
    }
    frame.style.height=Math.max(minimum,value+20)+'px';
   }
   scheduleViewport();
  }
 };
 function postEmbed(type,payload={}){
  $('exercise').contentWindow?.postMessage({kykloppExercise:embedChannel,type,...payload},'*');
 }
 // Dock geometry only changes with content or viewport size, never while the
 // outer document scrolls. Its browser-native sticky layer handles scrolling.
 function updateExerciseViewport(){
  toolDock?.position();
  positionDialog();
  if(embedChannel)$('exercise').contentWindow?.postMessage({type:'kyklopp-focus-viewport'},'*');
 }
 let viewportFrame;
 function scheduleViewport(){
  if(viewportFrame)return;
  viewportFrame=requestAnimationFrame(()=>{viewportFrame=null;updateExerciseViewport();});
 }
 let viewportWindow=window;
 try{
  for(;;){
   viewportWindow.addEventListener('resize',scheduleViewport);
   viewportWindow.visualViewport?.addEventListener('resize',scheduleViewport);
   viewportWindow.visualViewport?.addEventListener('scroll',positionDialog);
   if(viewportWindow===viewportWindow.parent)break;
   viewportWindow=viewportWindow.parent;
  }
 }catch{}
 new ResizeObserver(scheduleViewport).observe($('exercise'));
 function embeddedOverlay(open,backdrop){
  if(open)openModalSurfaces(backdrop);
  if(open&&!embeddedModal){
   embeddedModal=true;toolDock?.update(null);openModalSurfaces();positionDialog();
  }else if(!open&&embeddedModal){
   embeddedModal=false;closeModalSurfaces();toolDock?.update(toolData);
   if(embeddedHeight!==null)window.KAPersonal.height(embeddedHeight);
  }
 }
 window.addEventListener('message',async event=>{
  const message=event.data,frame=$('exercise');
  if(!embedChannel||event.source!==frame.contentWindow||message?.kykloppExercise!==embedChannel)return;
  if(message.type==='storage'&&snapshot.role==='student'&&claimed&&!blocked){
   if(!message.run||typeof message.run!=='object'||Array.isArray(message.run))return;
   memory={...message.run};modified();
  }
  if(message.type==='settings'){
   const saved=await saveSettings(message.settings);
   postEmbed('settings-result',{id:message.id,saved,settings:snapshot.settings});
  }
  if(message.type==='height'&&Number.isFinite(message.height)){
   embeddedHeight=message.height;
   if(!embeddedModal)window.KAPersonal.height(embeddedHeight);
  }
  if(message.type==='modal')embeddedOverlay(message.open===true,message.backdrop);
  if(message.type==='settings-dirty')embedSettingsDirty=message.dirty===true;
  if(message.type==='tools')showToolDock(message.tools);
  if(message.type==='input-visibility')keepInputVisible(message.rect);
  if(message.type==='scroll-top')scrollExerciseTop();
  if(message.type==='live-support')embedLive=true;
  if(message.type==='ready'){
   adapter={toolAction:action=>postEmbed('tool-action',{action}),
    applyRun:run=>{if(!embedLive)return false;postEmbed('run-update',{run});return true;},
    applySettings:settings=>postEmbed('settings-update',{settings}),
    settingsDirty:()=>embedSettingsDirty,lock:()=>postEmbed('lock')};
   scheduleViewport();
  }
 });
 async function teacherToken(){
  const key='kyklopp-teacher-session',auth=JSON.parse(localStorage.getItem(key)||'null');
  if(!auth?.access_token)throw new Error('Lehreranmeldung erforderlich.');
  if(auth.expires_at>Date.now()/1000+60)return auth.access_token;
  teacherRefresh??=(async()=>{
   const response=await fetch(project+'/auth/v1/token?grant_type=refresh_token',{method:'POST',
    headers:{apikey:publicKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:auth.refresh_token})});
   const data=await response.json();if(!response.ok)throw new Error('Bitte erneut als Lehrer anmelden.');
   localStorage.setItem(key,JSON.stringify({...data,expires_at:data.expires_at??Date.now()/1000+data.expires_in}));
   return data.access_token;
  })().finally(()=>teacherRefresh=null);
  return teacherRefresh;
 }
 let trainingItems=[],libraryItems=[],catalogEditing=null;
 const catalogText=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('de').trim();
 function updateFilterOptions(kind,items){
  for(const [field,label]of [['book','Schulbücher'],['student','Schüler']]){
   const select=$(kind+'-'+field+'-filter'),previous=select.value,options=new Map();
   for(const item of items){const value=String(item[field]||'').trim();if(value&&!options.has(catalogText(value)))options.set(catalogText(value),value);}
   select.replaceChildren(new Option('Alle '+label,''),new Option(field==='book'?'Ohne Schulbuch':'Ohne Schüler','__none__'));
   for(const [key,value]of [...options].sort((a,b)=>a[1].localeCompare(b[1],'de')))select.add(new Option(value,key));
   select.value=[...select.options].some(option=>option.value===previous)?previous:'';
  }
 }
 function filteredCatalog(kind,items){
  const query=catalogText($(kind+'-search').value).split(/\s+/).filter(Boolean),book=$(kind+'-book-filter').value,student=$(kind+'-student-filter').value;
  const matches=(value,filter)=>!filter||(filter==='__none__'?!catalogText(value):catalogText(value)===filter);
  return items.filter(item=>matches(item.book,book)&&matches(item.student,student)&&query.every(term=>catalogText([item.title,item.templateTitle,item.book,item.student].filter(Boolean).join(' ')).includes(term)));
 }
 function updateCatalogSuggestions(){
  for(const prefix of ['create','publish','catalog'])for(const field of ['book','student']){
   const input=$(prefix+'-'+field);if(!input)continue;const id=input.id+'-options';let list=$(id);if(!list){list=input.ownerDocument.createElement('datalist');list.id=id;input.after(list);input.setAttribute('list',id);}
   const values=new Set([...libraryItems,...trainingItems].map(item=>String(item[field]||'').trim()).filter(Boolean));
   if(field==='book')for(const book of ['Prima.nova','Roma A','Familia Romana'])values.add(book);
   list.replaceChildren(...[...values].sort((a,b)=>a.localeCompare(b,'de')).map(value=>{const option=document.createElement('option');option.value=value;return option;}));
  }
 }
 function catalogTags(item){const note=document.createElement('p');note.className='catalog-tags';note.textContent=[item.book?'Schulbuch: '+item.book:'',item.student?'Schüler: '+item.student:''].filter(Boolean).join(' · ');return note;}
 function editCatalog(kind,item,trigger){catalogEditing={kind,id:item.id};$('catalog-heading').textContent=kind==='template'?'Angaben zur Übungsvorlage':'Angaben zur Übung';$('catalog-book').value=item.book||'';$('catalog-student').value=item.student||'';$('catalog-status').textContent='';updateCatalogSuggestions();openManagerForm('catalog',trigger);}
 function chooseTemplate(id){const item=libraryItems.find(item=>item.id===id);$('create-book').value=item?.book||'';$('create-student').value=item?.student||'';}
 function showTrainingListStatus(items){$('list-status').textContent=items.length?'':trainingItems.length?'Keine passenden Übungen gefunden.':'Es wurden noch keine persönlichen Übungen erstellt.';$('list-status').hidden=items.length>0;}
 function renderTrainings(){
  const items=filteredCatalog('training',trainingItems);$('training-list').replaceChildren();showTrainingListStatus(items);
  for(const item of items){
   const row=document.createElement('article');row.className='training-entry';row.dataset.trainingId=item.id;
   const copy=document.createElement('div'),title=document.createElement('h3'),note=document.createElement('p'),button=document.createElement('button');title.textContent=item.title;
   const lessons=(item.settings?.lessons||[]).join(', ');note.textContent=(item.templateTitle||'Lateintraining')+(lessons?' · Lektionen '+lessons:'')+' · '+(item.started?'Bearbeitung begonnen':'Noch nicht bearbeitet');
   button.type='button';button.textContent='Öffnen';button.onclick=async()=>{if(openingTraining)return;openingTraining=true;button.disabled=true;try{const result=await rpc('open',{p_id:item.id},await teacherToken());location.href=linkBase+'#'+result.adminToken;}catch{openingTraining=false;status('Die Übung konnte nicht geöffnet werden. Bitte erneut versuchen.');button.disabled=false;}};
   const edit=document.createElement('button');edit.type='button';edit.className='catalog-edit';edit.textContent='Angaben';edit.setAttribute('aria-label','Angaben zu Übung „'+item.title+'“ bearbeiten');edit.onclick=()=>editCatalog('training',item,edit);
   const remove=document.createElement('button');remove.type='button';remove.className='danger delete-access';remove.textContent='×';remove.title='Übung löschen';remove.setAttribute('aria-label','Übung „'+item.title+'“ löschen');
   remove.onclick=async()=>{if(!confirm('„'+item.title+'“ endgültig löschen? Alle zugehörigen persönlichen Links werden ungültig und der gespeicherte Bearbeitungsstand wird gelöscht.'))return;remove.disabled=true;button.disabled=true;try{await rpc('delete',{p_id:item.id},await teacherToken());await loadTrainings();}catch(error){const message=error.message.includes('function')?'Bitte zuerst das SQL-Update für persönliche Übungen in Supabase ausführen.':error.message;status(message);showNotice(message);remove.disabled=false;button.disabled=false;}};
   const actions=document.createElement('div');actions.className='actions';actions.append(button,edit,remove);copy.append(title,note);if(item.book||item.student)copy.append(catalogTags(item));row.append(copy,actions);$('training-list').append(row);
  }
 }
 async function loadTrainings(){
  const request=++trainingListRequest;
  $('existing').hidden=false;
  if(trainingListFingerprint===null)$('list-status').textContent='Übungen werden geladen …';
  try{
   const access=await teacherToken();
   const items=await rpc('list',{},access);
   if(request!==trainingListRequest||openingTraining)return;
   $('login-note').hidden=true;
   const fingerprint=JSON.stringify(items);
   if(fingerprint===trainingListFingerprint){showTrainingListStatus(filteredCatalog('training',trainingItems));return;}
   trainingListFingerprint=fingerprint;
   trainingItems=items;updateFilterOptions('training',items);updateCatalogSuggestions();renderTrainings();
  }catch{
   if(request!==trainingListRequest||openingTraining)return;
   $('list-status').hidden=false;
   $('list-status').textContent='Melde dich in der Lehrerverwaltung an, um deine erstellten Übungen zu öffnen.';
   $('login-note').hidden=false;
  }
 }
 async function loadLibrary(selected){
  if(deletingTemplate)return;
  const request=++libraryRequest;
  const items=await rpc('templates',{},await teacherToken());
  if(request!==libraryRequest||deletingTemplate)return;
  const selector=$('training-template');
  const selection=selected??selector.value;
  const fingerprint=JSON.stringify(items);
  if(fingerprint===libraryFingerprint){if(selected!==undefined)selector.value=items.some(item=>item.id===selected)?selected:'';return;}
  libraryFingerprint=fingerprint;
  selector.replaceChildren();
  const placeholder=new Option('Auswählen','',true,true);placeholder.disabled=true;selector.add(placeholder);
  for(const item of items){
   selector.add(new Option(item.title,item.id));
  }
  selector.value=items.some(item=>item.id===selection)?selection:'';
  $('template-management').hidden=false;
  libraryItems=items;updateFilterOptions('template',items.filter(item=>item.kind==='html'));updateCatalogSuggestions();renderTemplates();
 }
 function renderTemplates(){
  const uploaded=libraryItems.filter(item=>item.kind==='html'),items=filteredCatalog('template',uploaded);$('template-list').replaceChildren();$('template-status').textContent=items.length?'':uploaded.length?'Keine passenden Übungsvorlagen gefunden.':'Noch keine eigenen Übungsvorlagen vorhanden.';
  for(const item of items){
   const row=document.createElement('div'),title=document.createElement('strong'),remove=document.createElement('button');row.className='template-entry';row.dataset.templateId=item.id;title.textContent=item.title;const copy=document.createElement('div');copy.append(title);
   const created=new Date(item.createdAt);if(item.createdAt&&!Number.isNaN(created.valueOf())){const note=document.createElement('small');note.textContent='Hinzugefügt: '+created.toLocaleString('de-DE',{dateStyle:'short',timeStyle:'medium'});copy.append(note);}if(item.book||item.student)copy.append(catalogTags(item));
   const create=document.createElement('button');create.type='button';create.textContent='Link erstellen';create.setAttribute('aria-label','Link für „'+item.title+'“ erstellen');create.onclick=()=>{$('training-template').value=item.id;chooseTemplate(item.id);openManagerForm('create',create);};
   const edit=document.createElement('button');edit.type='button';edit.className='catalog-edit';edit.textContent='Angaben';edit.setAttribute('aria-label','Angaben zu Übungsvorlage „'+item.title+'“ bearbeiten');edit.onclick=()=>editCatalog('template',item,edit);
   remove.type='button';remove.className='danger delete-access';remove.textContent='×';remove.title='Übungsvorlage löschen';remove.setAttribute('aria-label','Übungsvorlage „'+item.title+'“ löschen');
   remove.onclick=async()=>{if(deletingTemplate||!confirm('Übungsvorlage „'+item.title+'“ löschen? Sie steht danach nicht mehr für neue Links zur Auswahl. Bereits erstellte persönliche Übungen, Links und Bearbeitungsstände bleiben erhalten.'))return;deletingTemplate=true;++libraryRequest;$('template-list').querySelectorAll('button').forEach(button=>button.disabled=true);
    try{await rpc('delete_template',{p_id:item.id},await teacherToken());deletingTemplate=false;await loadLibrary();$('template-status').textContent='Übungsvorlage gelöscht. Bereits erstellte persönliche Übungen bleiben erhalten.';}catch(error){$('template-status').textContent=/function|PGRST202/.test(error.message)?'Bitte zuerst das SQL-Update „Übungsvorlagen löschen“ in Supabase ausführen.':error.message;}finally{deletingTemplate=false;$('template-list').querySelectorAll('button').forEach(button=>button.disabled=false);}
   };
   const actions=document.createElement('div');actions.className='actions';actions.append(create,edit,remove);row.append(copy,actions);$('template-list').append(row);
  }
 }

 async function boot(){
  if(!token){
   $('title').textContent='Persönliche Übungen';
   $('manager-actions').hidden=false;document.querySelector('.training-header').classList.add('manager-list-header');status('Übungsvorlagen und persönliche Zugänge');
   document.querySelectorAll('[data-manager-form]').forEach(button=>button.onclick=()=>openManagerForm(button.dataset.managerForm,button));
   for(const kind of ['template','training'])for(const field of ['search','book-filter','student-filter'])$(kind+'-'+field).addEventListener(field==='search'?'input':'change',()=>kind==='template'?renderTemplates():renderTrainings());
   $('training-template').onchange=()=>chooseTemplate($('training-template').value);
   $('catalog-form').onsubmit=async event=>{event.preventDefault();const button=event.target.querySelector('button'),dialog=managerDialog;button.disabled=true;try{if(!catalogEditing)throw Error('Bitte wähle eine Übung aus.');await rpc('catalog',{p_kind:catalogEditing.kind,p_id:catalogEditing.id,p_book:$('catalog-book').value.trim(),p_student:$('catalog-student').value.trim()},await teacherToken());await Promise.all([loadLibrary(),loadTrainings()]);if(dialog?.open)dialog.close();}catch(error){$('catalog-status').textContent=/function|PGRST202/.test(error.message)?'Bitte zuerst das Kategorien-Update einspielen.':error.message;}finally{button.disabled=false;}};
   $('create-form').onsubmit=async event=>{
    event.preventDefault();const button=event.target.querySelector('button');button.disabled=true;
    try{
     const accessToken=await teacherToken();
     const chosen=libraryItems.find(item=>item.id===$('training-template').value),book=$('create-book').value.trim(),student=$('create-student').value.trim();
     const withCatalog=Boolean(book||student||chosen?.book||chosen?.student);
     const links=await rpc(withCatalog?'create_catalog':'create_for_template',{p_title:$('training-title').value.trim(),p_template:$('training-template').value,...(withCatalog?{p_book:book,p_student:student}:{})},accessToken);
     managerDialog?.close();
     location.href=linkBase+'#'+links.adminToken;
    }catch(error){
     $('login-note').hidden=false;
     status(error.message.includes('function')?'Bitte zuerst das SQL-Update für persönliche Übungen in Supabase ausführen.':error.message);
    }finally{button.disabled=false;}
   };
   let uploadBatch=[];
   function renderUploadBatch(){
    const list=$('template-files');list.replaceChildren();list.hidden=uploadBatch.length===0;
    for(const item of uploadBatch){const row=document.createElement('li');row.dataset.state=item.state;row.textContent=item.title+(item.state==='saved'?' · Hinzugefügt':item.state==='saving'?' · Wird hinzugefügt …':item.error?' · '+item.error:'');list.append(row);}
   }
   $('template-file').onchange=()=>{uploadBatch=[...$('template-file').files].map(file=>({file,title:file.name.replace(/\.html?$/i,'').trim(),state:'pending'}));$('library-status').textContent='';renderUploadBatch();};
   $('publish-form').onsubmit=async event=>{
    event.preventDefault();const form=event.target,button=form.querySelector('button'),input=$('template-file'),book=$('publish-book').value.trim(),student=$('publish-student').value.trim();button.disabled=true;for(const field of form.querySelectorAll('input'))field.disabled=true;
    try{
     if(!uploadBatch.length)throw new Error('Bitte wähle mindestens eine HTML-Datei aus.');
     const accessToken=await teacherToken();
     const {prepareEmbeddedHTML}=await import(new URL('embed.js?v='+(buildVersion||'1'),assets));
     for(const [index,item]of uploadBatch.entries()){
      if(item.state==='saved')continue;
      item.state='saving';delete item.error;renderUploadBatch();$('library-status').textContent='Datei '+(index+1)+' von '+uploadBatch.length+' wird hinzugefügt …';
      try{
       if(!/\.html?$/i.test(item.file.name))throw new Error('Bitte eine HTML-Datei auswählen.');
       if(item.file.size>6000000)throw new Error('Die Datei darf höchstens 6 MB groß sein.');
       if(!item.title||item.title.length>120)throw new Error('Der Dateiname muss ohne Endung zwischen 1 und 120 Zeichen lang sein.');
       const html=await item.file.text();prepareEmbeddedHTML(html,{channel:'validation',role:'view',writable:false,settings:{},run:{}});
       await rpc(book||student?'publish_catalog':'publish',{p_title:item.title,p_html:html,...(book||student?{p_book:book,p_student:student}:{})},accessToken);item.state='saved';
      }catch(error){item.state='error';item.error=error.message||'Hinzufügen fehlgeschlagen.';}
      renderUploadBatch();
     }
     const saved=uploadBatch.filter(item=>item.state==='saved').length,failed=uploadBatch.length-saved;
     if(saved)await loadLibrary();
     if(!failed){form.reset();$('library-status').textContent=saved===1?'Vorlage hinzugefügt.':saved+' Vorlagen hinzugefügt.';}
     else $('library-status').textContent=saved+' von '+uploadBatch.length+' Vorlagen hinzugefügt. Bitte prüfe die markierten Dateien. Beim erneuten Versuch werden nur diese Dateien hinzugefügt.';
    }catch(error){$('library-status').textContent=error.message;}
    finally{button.disabled=false;for(const field of form.querySelectorAll('input'))field.disabled=false;}
   };
   await loadTrainings();
   try{await loadLibrary();}catch{$('library-status').textContent='Bitte als Lehrer anmelden und das Update für die Übungsbibliothek in Supabase ausführen.';}
   return;
  }
  if(!valid.test(token))throw new Error('Dieser persönliche Link ist ungültig.');
  snapshot=await rpc('snapshot',{p_token:token});memory={...snapshot.run};
  document.body.dataset.trainingRole=snapshot.role;
  $('title').textContent=snapshot.title;document.title=snapshot.title;
  $('mode').textContent={admin:'Verwaltung · Einstellungen und Bearbeitungsstand',student:'Schüler',view:'Ansicht · Bearbeitungsstand'}[snapshot.role];
  renderLinks();
  if(snapshot.role==='admin'){
   const back=document.createElement('a');back.href=new URL('index.html',assets).href;
   back.textContent='← Alle persönlichen Übungen';back.className='training-back';$('title').before(back);
   $('mode').hidden=true;$('status').hidden=true;
  }
  if(snapshot.role==='student'){
   let journal;try{journal=JSON.parse(localStorage.getItem(journalKey)||'null');}catch{}
   if(journal&&JSON.stringify(journal.run)!==JSON.stringify(memory)){
    memory=journal.run;
    if(journal.revision===snapshot.revision){dirty=true;status('Lokale Änderungen werden wieder aufgenommen');}
    else{blocked=true;showNotice('Dein lokal gesicherter Stand unterscheidet sich vom Online-Stand. Sichere ihn vor dem Laden.',['export','reload']);}
   }
   if(!blocked)await claim();
  }
  loadFrame();
  if(!blocked&&!dirty)status(snapshot.revision?'Gespeicherter Stand geladen':'Bereit');
  if(dirty)flush();
  setInterval(refresh,snapshot.role==='student'?7000:2000);
 }
 $('reload').onclick=async()=>{
  if(dirty||pendingRequest){
   if(!confirm('Online-Stand laden? Sichere bei Bedarf vorher den lokalen Stand über „Lokalen Stand sichern“.'))return;
   localStorage.removeItem(journalKey);location.reload();return;
  }
  try{
   const remote=await rpc('snapshot',{p_token:token});
   snapshot.settings=remote.settings;snapshot.settingsRevision=remote.settingsRevision;
   adapter?.applySettings(remote.settings);$('notice').hidden=true;
   if(blocked){localStorage.removeItem(journalKey);location.reload();}
  }catch{status('Online-Stand konnte nicht geladen werden');}
 };
 $('takeover').onclick=async()=>{
  try{
   if(dirty&&!confirm('Hier übernehmen und den aktuellen Online-Stand laden? Sichere bei Bedarf vorher deinen lokalen Stand.'))return;
   await claim(true);
   snapshot=await rpc('snapshot',{p_token:token});
   memory={...snapshot.run};dirty=false;pendingRequest=null;blocked=false;
   localStorage.removeItem(journalKey);$('notice').hidden=true;loadFrame();status('Du kannst hier weiterarbeiten');
  }catch{status('Übernahme fehlgeschlagen. Bitte erneut versuchen.');}
 };
 $('retry').onclick=()=>{clearTimeout(timer);flush();};
 $('refresh-answers').onclick=async()=>{
  if(snapshot.role==='student'||adapter?.settingsDirty())return;
  try{
   snapshot=await rpc('snapshot',{p_token:token});memory={...snapshot.run};
   pendingAnswers=false;$('notice').hidden=true;
   await loadFrame();status('Bearbeitungsstand aktualisiert');
  }catch{status('Antworten konnten nicht geladen werden');}
 };
 $('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({title:snapshot.title,revision:snapshot.revision,run:memory},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='Lateintraining-Sicherung.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 window.addEventListener('beforeunload',event=>{if(dirty||saving){event.preventDefault();event.returnValue='';}});
 window.addEventListener('online',()=>{if(dirty)flush();refresh();});
 window.addEventListener('resize',positionDialog);
 window.visualViewport?.addEventListener('resize',positionDialog);
 window.visualViewport?.addEventListener('scroll',positionDialog);
 // Focusing an embedded window happens during pointerdown; rebuilding its list
 // there moves/removes the pressed button before the click can be delivered.
 if(token)window.addEventListener('hashchange',()=>location.reload());
 else document.addEventListener('visibilitychange',async()=>{
  if(document.hidden||openingTraining)return;
  await loadTrainings();
  try{await loadLibrary($('training-template').value);}catch{}
 });
 boot().catch(error=>{status('Die Übung konnte nicht geladen werden.');showNotice(error.message);});
})();
