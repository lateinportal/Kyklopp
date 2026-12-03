export function installTranslationAssessment(){
 const api=window.KykloppExercise,version='legacy-with-inline-teacher-1';
 const rawAnalyze=FACorrections.analyze,rawMatches=freiarbeitSentenceMatches,rawGrade=freiarbeitGrade;
 const profiles=new Map(translationAssessmentProfiles.map(p=>[p.latin,p])),byVariant=new Map(translationAssessmentProfiles.map(p=>[p.canonical,p]));
 const localKey=exerciseStorageKey+'-teacher-reviews-v1',editing=new Map();let localReviews={},localTeacher=false,refreshing=false,saveQueue=Promise.resolve();
 try{localReviews=JSON.parse(localStorage.getItem(localKey)||'{}');}catch{}
 const normalize=s=>String(s||'').normalize('NFC').trim();
 const reviews=()=>api?.settings?.translationReviews||localReviews;
 const profileFor=entry=>profiles.get(entry?.latin);
 const reviewFor=entry=>reviews()[profileFor(entry)?.assessment.id];
 const teacher=()=>api?api.role==='admin':localTeacher;
 const matchedReview=(text,entry)=>{const r=reviewFor(entry);return r?.answer===text&&['correct','incorrect','warning','pending'].includes(r.decision)?r:null;};
 const inputFor=index=>$('translation-'+index);
 const phoneLayout=matchMedia('(max-width:640px)');let phoneFrame=null;
 function fitTranslationFields(){
  for(const input of document.querySelectorAll('.fa-translation textarea[id^="translation-"]')){
   if(phoneLayout.matches){
    if(!input.dataset.phoneAutoHeight){input.dataset.phonePreviousHeight=input.style.height;input.dataset.phoneAutoHeight='true';}
    input.style.height='auto';const style=getComputedStyle(input);input.style.height=(input.scrollHeight+parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth))+'px';input.scrollTop=0;
   }else if(input.dataset.phoneAutoHeight){input.style.height=input.dataset.phonePreviousHeight||'';delete input.dataset.phoneAutoHeight;delete input.dataset.phonePreviousHeight;}
  }
 }
 function positionOrderBrackets(index){
  const mirror=$('correction-mirror-'+index);if(!mirror||mirror.hidden)return;
  const box=mirror.getBoundingClientRect();
  for(const phrase of mirror.querySelectorAll('.fa-ordered-phrase')){
   const number=phrase.querySelector('.fa-order-number');if(!number)continue;
   phrase.querySelectorAll('.fa-order-bracket').forEach(line=>line.remove());
   const range=document.createRange();range.setStartAfter(number);range.setEnd(phrase,phrase.childNodes.length);
   const rects=[...range.getClientRects()].filter(rect=>rect.width>.5&&rect.height>0);
   const lines=[];for(const rect of rects){const previous=lines.at(-1);if(previous&&Math.abs(previous.top-rect.top)<2){previous.right=Math.max(previous.right,rect.right);previous.left=Math.min(previous.left,rect.left);}else lines.push({top:rect.top,left:rect.left,right:rect.right});}
   lines.forEach((line,i)=>{
    const left=line.left-box.left-mirror.clientLeft+mirror.scrollLeft;
    const top=Math.max(9,line.top-box.top-mirror.clientTop+mirror.scrollTop-8);
    const bracket=document.createElement('span');bracket.className='fa-order-bracket';bracket.setAttribute('aria-hidden','true');bracket.style.left=left+'px';bracket.style.top=top+'px';bracket.style.width=(line.right-line.left)+'px';phrase.append(bracket);
    if(i===0){number.style.left=(left+(line.right-line.left)/2)+'px';number.style.top=(top-7)+'px';}
   });
  }
 }
 const originalPosition=faPositionCorrectionMarks;faPositionCorrectionMarks=function(index){
  if(!phoneLayout.matches){const result=originalPosition(index);positionOrderBrackets(index);return result;}
  const input=inputFor(index),mirror=$('correction-mirror-'+index);if(input&&mirror){mirror.scrollTop=input.scrollTop;mirror.scrollLeft=input.scrollLeft;}
  for(const side of ['left','right']){const margin=$('correction-'+side+'-'+index);if(!margin)continue;const marks=margin.querySelectorAll('.fa-correction-symbol');margin.hidden=marks.length===0;for(const mark of marks){mark.hidden=false;mark.style.removeProperty('top');}}
  positionOrderBrackets(index);
 };
 function schedulePhoneLayout(){if(phoneFrame!==null)return;phoneFrame=requestAnimationFrame(()=>{phoneFrame=null;fitTranslationFields();for(const [i]of (round[pos]?.entries||[]).entries())faPositionCorrectionMarks(i);positionCorrectionPopover();});}
 document.addEventListener('input',event=>{if(event.target.matches('.fa-translation textarea[id^="translation-"]')){event.target.closest('.fa-translation').classList.remove('fa-ordering');schedulePhoneLayout();}},true);
 window.addEventListener('resize',schedulePhoneLayout);document.fonts?.ready.then(schedulePhoneLayout);

 function automaticOrder(analysis,text){
  const actual=FACorrections.words(text),expected=FACorrections.words(analysis.reference||'');
  for(const issue of analysis.issues||[]){
   if(issue.code!=='Sb'||!/Fragewort/.test(issue.hint||'')||issue.order?.length)continue;
   const at=actual.findIndex(w=>w.key===expected[0]?.key);
   if(at<1||at>6||actual[at+1]?.key!==expected[1]?.key||actual.slice(0,at).some((w,i)=>w.key!==expected[i+2]?.key))continue;
   const group={start:actual[0].start,end:actual[at-1].end,number:3},question={start:actual[at].start,end:actual[at].end,number:1},verb={start:actual[at+1].start,end:actual[at+1].end,number:2};
   issue.order=[group,question,verb];issue.ranges=issue.order.map(({start,end})=>({start,end}));
  }return analysis;
 }
 const originalMarkup=faCorrectionMarkup;faCorrectionMarkup=function(value,issues,rowIndex){
  const display=issues.map(issue=>issue.code==='Sb'&&issue.order?.length?{...issue,ranges:[...issue.order].sort((a,b)=>a.start-b.start).map(({start,end})=>({start,end}))}:issue);
  const template=document.createElement('template');template.innerHTML=originalMarkup(value,display,rowIndex);
  for(const [i,issue]of issues.entries())if(issue.code==='Sb'&&issue.order?.length){const parts=[...issue.order].sort((a,b)=>a.start-b.start);template.content.querySelectorAll('[data-fa-issue="'+i+'"]').forEach((span,j)=>{if(!parts[j])return;const number=document.createElement('span');number.className='fa-order-number';number.textContent=String(parts[j].number);span.classList.add('fa-ordered-phrase');span.prepend(number);});}
  for(const [i,issue]of issues.entries())if(issue.strikethrough===true)template.content.querySelectorAll('[data-fa-issue="'+i+'"]').forEach(span=>span.classList.add('fa-teacher-strike'));
  return template.innerHTML;
 };
 const names={'Bez':'Beziehungsfehler','F':'Formfehler','F(C)':'Kasusfehler','F(G)':'Genusfehler','F(GV)':'Genus-verbi-Fehler','F(M)':'Modusfehler','F(N)':'Numerusfehler','F(P)':'Personenfehler','F(T)':'Tempusfehler','Ff':'Folgefehler','K':'Konstruktionsfehler','L':'Lücke','S':'Sinnfehler','V':'Vokabelfehler','Wf':'Wiederholungsfehler','Nest':'Fehlernest','A':'Ausdrucksfehler','Gr':'Grammatikfehler','R':'Rechtschreibfehler','Sb':'Satzbaufehler','Sb?':'Satzbau prüfen','Z':'Zeichensetzungsfehler'};
 const tooltip=issue=>(names[issue.code]||issue.code)+(issue.comment?' · '+issue.comment:'');
 const lockSvg=open=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="'+(open?'M9 10V6a4 4 0 0 1 8 0':'M8 10V6a4 4 0 0 1 8 0v4')+'"/><path d="M12 14v3"/></svg>';
 let correctionSelection=null;
 const originalFocus=faSetCorrectionFocus;
 faSetCorrectionFocus=function(row,issue){if(correctionSelection&&document.contains(correctionSelection.marker))return originalFocus(correctionSelection.row,correctionSelection.issue);return originalFocus(row,issue);};
 function closeCorrectionPopover(focus=false){const selected=correctionSelection;correctionSelection=null;document.querySelector('.correction-popover')?.remove();if(selected){selected.marker.setAttribute('aria-expanded','false');selected.marker.removeAttribute('aria-controls');if(focus&&selected.marker.isConnected)selected.marker.focus({preventScroll:true});}originalFocus(null,null);}
 function positionCorrectionPopover(){
  const selected=correctionSelection,pop=document.querySelector('.correction-popover');if(!selected||!pop)return;if(!selected.marker.isConnected){closeCorrectionPopover();return;}
  const rect=selected.marker.getBoundingClientRect(),right=selected.marker.dataset.side==='left',space=right?innerWidth-rect.right-19:rect.left-19;
  pop.style.maxWidth=Math.min(340,space>=100?space:innerWidth-24)+'px';const width=pop.offsetWidth,height=pop.offsetHeight;
  const left=Math.max(10,Math.min(innerWidth-width-10,right?rect.right+9:rect.left-width-9)),top=Math.max(8,Math.min(innerHeight-height-8,rect.top+rect.height/2-height/2));
  pop.classList.toggle('opens-right',right);pop.style.left=left+'px';pop.style.top=top+'px';pop.style.setProperty('--arrow-top',Math.max(9,Math.min(height-9,rect.top+rect.height/2-top))+'px');
 }
 function openCorrectionPopover(marker,row,index,issue){
  if(correctionSelection?.marker===marker){closeCorrectionPopover();return;}closeCorrectionPopover();
  const pop=document.createElement('div');pop.className='vocabulary-popover correction-popover';pop.id='active-correction-popover';pop.setAttribute('role','tooltip');
  const name=document.createElement('strong');name.textContent=names[issue.code]||issue.code;pop.append(name);
  if(issue.comment){const extra=document.createElement('p');extra.textContent=issue.comment;pop.append(extra);}
  if(issue.order?.length){const list=document.createElement('ol');list.className='fa-order-suggestion';list.setAttribute('aria-label','Vorgeschlagene Reihenfolge');const value=inputFor(row)?.value||'';for(const part of [...issue.order].sort((a,b)=>a.number-b.number)){const item=document.createElement('li'),number=document.createElement('span');number.className='fa-order-list-number';number.textContent=part.number;item.append(number,document.createTextNode(value.slice(part.start,part.end)));list.append(item);}pop.append(list);}
  marker.closest('.fa-translation').append(pop);correctionSelection={marker,row,issue:index};marker.setAttribute('aria-expanded','true');marker.setAttribute('aria-controls',pop.id);originalFocus(row,index);positionCorrectionPopover();
 }
 const originalDraw=faDrawCorrections;faDrawCorrections=function(index,value,analysis){
  if(correctionSelection?.row===index)closeCorrectionPopover();
  inputFor(index)?.closest('.fa-translation').classList.toggle('fa-ordering',(analysis.issues||[]).some(issue=>issue.code==='Sb'&&issue.order?.length));
  fitTranslationFields();const result=originalDraw(index,value,{...analysis,issues:(analysis.issues||[]).map(issue=>({...issue,hint:tooltip(issue)}))});
  document.querySelectorAll('.fa-correction-symbol[data-fa-row="'+index+'"]').forEach(marker=>{const issueIndex=Number(marker.dataset.faIssue),issue=analysis.issues[issueIndex];if(!issue)return;
   marker.tabIndex=api?.readOnly||teacher()||inputFor(index)?.disabled||inputFor(index)?.readOnly?0:-1;
   marker.setAttribute('role','button');marker.setAttribute('aria-expanded','false');marker.onclick=event=>{event.preventDefault();event.stopPropagation();openCorrectionPopover(marker,index,issueIndex,issue);};marker.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();marker.click();}};
  });return result;
 };
 document.addEventListener('click',event=>{if(correctionSelection&&!event.target.closest('.fa-correction-symbol,.correction-popover'))closeCorrectionPopover();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&correctionSelection){event.preventDefault();closeCorrectionPopover(true);}});
 window.addEventListener('scroll',positionCorrectionPopover,true);window.addEventListener('resize',positionCorrectionPopover);
 const originalLabel=faCorrectionLabel;faCorrectionLabel=function(issue){if(issue.manual&&['R','Z','A'].includes(issue.code)&&issue.weight>0){const amount=issue.weight===.25?'¼':issue.weight===.5?'½':issue.weight===.75?'¾':String(issue.weight);return amount+' '+issue.code;}return originalLabel(issue);};
 const codes=['Bez','F(C)','F(G)','F(GV)','F(M)','F(N)','F(P)','F(T)','F','Ff','K','L','S','V','Wf','Nest','A','Gr','R','Sb','Z'];
 const defaultWeight=code=>['R','Z','A','Wf','Ff'].includes(code)?0:code==='Gr'?.25:['K','S','Nest','L'].includes(code)?1:.5;
 function automaticVariants(entry){const accepted=reviewFor(entry)?.accepted||[];return [...(entry.variants||[]),...accepted];}
 function automaticMatches(text,variants){const analyzer=FACorrections.analyze;FACorrections.analyze=rawAnalyze;try{return rawMatches(text,variants);}finally{FACorrections.analyze=analyzer;}}
 function assess(text,entry,options={}){
  if(!profileFor(entry))return null;
  const review=matchedReview(text,entry);
  // The original analyzer and matcher remain the entire automatic correction
  // path. No meaning-unit filter, new dictionary or pending-review fallback.
  const analysis=automaticOrder(rawAnalyze(text,automaticVariants(entry),options),text);
  const correct=automaticMatches(text,automaticVariants(entry));
  if(!review)return {...analysis,version,verdict:!text.trim()?'missing':correct?'correct':'incorrect',needsReview:false};
  return {...analysis,version,issues:structuredClone(review.issues||[]),uncertain:false,note:'',verdict:review.decision==='correct'?'correct':review.decision==='warning'||review.decision==='pending'?'warning':'incorrect',needsReview:false,teacherConfirmed:true};
 }
 function entryForVariants(variants){const p=byVariant.get(variants?.[0]);return p?{...p,variants}:null;}
 FACorrections.analyze=(text,variants,options={})=>{const entry=entryForVariants(variants);return entry?assess(text,entry,options):rawAnalyze(text,variants,options);};
 freiarbeitSentenceMatches=(text,variants)=>{const entry=entryForVariants(variants);if(!entry)return automaticMatches(text,variants);const review=matchedReview(text,entry);return review?review.decision==='correct':automaticMatches(text,automaticVariants(entry));};
 let checkingLive=false;const originalCheck=check;check=function(live=false){checkingLive=live;try{return originalCheck(live);}finally{checkingLive=false;}};
 freiarbeitGrade=(q,valueOf,choiceOf)=>{
  const result=rawGrade(q,valueOf,choiceOf);if(![11,13].includes(q.type))return result;
  if(!checkingLive){q.teacherAnswers??={};q.teacherAttempt??={};for(const [i]of q.entries.entries()){const answer=valueOf('translation-'+i);if(q.teacherAnswers[i]!==answer){q.teacherAnswers[i]=answer;q.teacherAttempt[i]=Math.max(1,tries+1);}}}
  for(const [i,entry]of q.entries.entries()){const review=matchedReview(valueOf('translation-'+i),entry);if(!review)continue;const field=result.results.find(f=>f.id==='translation-'+i);if(field){field.result=review.decision==='correct'?'correct':review.decision==='incorrect'?'incorrect':'review';field.hint='Von der Lehrkraft bewertet.';}}
  return result;
 };
 function safeIssue(issue,text){
  if(!codes.includes(issue.code))return null;
  const ranges=(issue.ranges||[{start:issue.start,end:issue.end}]).map(r=>({start:r.start,end:r.end})).sort((a,b)=>a.start-b.start);
  if(!ranges.length||ranges.some((r,i)=>!Number.isInteger(r.start)||!Number.isInteger(r.end)||r.start<0||r.end<r.start||r.end>text.length||i>0&&r.start<ranges[i-1].end))return null;
  const weight=Number(issue.weight??defaultWeight(issue.code));
  if(!Number.isFinite(weight)||weight<0||weight>8||weight*4%1)return null;
  const order=issue.code==='Sb'&&issue.order?.length?issue.order.map(part=>({start:part.start,end:part.end,number:Number(part.number)})):undefined;
  if(order&&(order.some(part=>!Number.isInteger(part.number)||part.number<1||part.number>99||part.end<=part.start||!ranges.some(r=>part.start===r.start&&part.end===r.end))||order.length!==ranges.length||new Set(order.map(p=>p.number)).size!==order.length))return null;
  const actual=ranges.map(r=>text.slice(r.start,r.end)).join(' … ');
  const small=new Set('der die das den dem des ein eine einer einen einem eines ich du er sie es wir ihr mich dich mir dir uns euch und oder aber weil da dass als im in am an auf zu zum zur mit von vom für sein seine seinem seinen ihrer ihren ihrem'.split(' '));
  if(issue.code==='Nest'&&FACorrections.words(actual).filter(w=>!small.has(w.key)).length<2)return null;
  return {...issue,order,strikethrough:issue.strikethrough===true,manual:true,start:ranges[0].start,end:ranges.at(-1).end,ranges,actual,expected:'',weight,side:['A','Gr','R','Sb','Z'].includes(issue.code)?'left':'right',nest:issue.code==='Nest',missing:ranges.every(r=>r.start===r.end),comment:String(issue.comment||'').slice(0,1000),hint:tooltip(issue)};
 }
 function writeReview(entry,change){
  const operation=saveQueue.then(async()=>{
   if(!teacher())return false;const id=profileFor(entry).assessment.id,next={...reviews()},value=change(next[id]||{});if(value===null)delete next[id];else next[id]=value;
   if(api){if(!await api.saveSettings({...api.settings,translationReviews:next}))return false;}
   else{localReviews=next;localStorage.setItem(localKey,JSON.stringify(next));}
   refresh();return true;
  });saveQueue=operation.catch(()=>{});return operation;
 }
 function fieldText(state,q,index){
  if(!viewingOverview&&q===round[pos]&&inputFor(index))return inputFor(index).value;
  return (state.fields||[]).find(f=>f[2]==='translation-'+index)?.[0]??q.teacherAnswers?.[index]??'';
 }
 // Keep the former attempt-weighted rating. Only manually assessed fields
 // replace their own credit, so a teacher decision immediately changes totals.
 window.translationTaskRating=function(state){
  if(!state?.round?.some(q=>[11,13].includes(q.type)&&q.entries?.some(e=>reviewFor(e)?.decision)))return null;
  let total=0,earned=0,perfect=true;
  for(const q of state.round){if(![11,13].includes(q.type))continue;
   for(const [i,entry]of q.entries.entries()){
    const text=fieldText(state,q,i),r=matchedReview(text,entry),unit=q.worksheetEvidence?.units?.['field:translation-'+i+':0'];
    const field=(state.fieldResults||[]).find(f=>f.id==='translation-'+i),correct=unit?unit.correct:field?field.result==='correct':automaticMatches(text,entry.variants);
    const credit=r?Number(r.decision==='correct'):Number(correct);
    const first=unit?.first??q.teacherAttempt?.[i]??Math.max(1,state.tries||q.worksheetEvidence?.attempts||1);
    total++;earned+=credit*(first===1?1:first===2?.5:.25);perfect&&=credit===1&&first===1;
   }
  }
  return total?{total,earned,perfect}:null;
 };
 window.translationProgress=function(state){
  if(!state?.round?.some(q=>[11,13].includes(q.type)&&q.entries?.some(e=>reviewFor(e)?.decision)))return {};
  let score=0;
  for(const q of state.round){if(![11,13].includes(q.type))continue;if(q.entries.every((e,i)=>{const text=fieldText(state,q,i),r=matchedReview(text,e);return r?r.decision==='correct':automaticMatches(text,e.variants);}))score++;}
  return {score,passed:score===state.round.length};
 };
 function applyLocks(){
  for(const [i,entry]of (round[pos]?.entries||[]).entries()){
   const input=inputFor(i);if(!input||!profileFor(entry))continue;
   const locked=reviewFor(entry)?.locked===true;input.closest('.fa-translation').classList.toggle('teacher-locked',locked);
   if(locked&&!input.dataset.teacherLocked){input.dataset.teacherWasReadOnly=String(input.readOnly);input.dataset.teacherLocked='true';}
   if(teacher()){input.disabled=false;input.readOnly=true;input.dataset.kykloppSettings='';}
   else if(locked)input.readOnly=true;
   else if(input.dataset.teacherLocked){input.readOnly=input.dataset.teacherWasReadOnly==='true';delete input.dataset.teacherLocked;delete input.dataset.teacherWasReadOnly;}
   let icon=document.getElementById('teacher-lock-'+i);
   if(locked&&!icon){icon=document.createElement('div');icon.id='teacher-lock-'+i;icon.className='teacher-field-lock';icon.innerHTML=lockSvg(false)+'<span>Lehrer korrigiert …</span>';icon.setAttribute('role','status');const editor=$('correction-editor-'+i);editor.before(icon);}
   if(!locked)icon?.remove();
  }
 }
 function paintManual(){
  for(const [i,entry]of (round[pos]?.entries||[]).entries()){
   const input=inputFor(i);if(!input)continue;const r=matchedReview(input.value,entry);if(!r)continue;
   const badge=$('badge-translation-'+i);if(badge){const decision=r.decision==='pending'?'warning':r.decision;badge.hidden=false;badge.dataset.result=decision==='warning'?'review':decision;badge.innerHTML=decision==='correct'?solvedIcon:decision==='incorrect'?crossIcon:warningIcon;badge.title='Von der Lehrkraft bewertet';badge.setAttribute('aria-label',decision==='correct'?'Richtig':decision==='incorrect'?'Falsch':'Hinweis der Lehrkraft');}
   faDrawCorrections(i,input.value,{issues:r.issues||[],uncertain:false});
  }
 }
 async function begin(index){
  const entry=round[pos]?.entries?.[index],input=inputFor(index);if(!teacher()||!entry||!input)return;
  const text=input.value;if(!await writeReview(entry,previous=>({...previous,...(previous.answer!==text?{decision:undefined,issues:[]}:{}),locked:true,answer:text})))return;
  const analysis=assess(text,entry,{caseRelaxed:freiarbeitCaseStarts});
  editing.set(profileFor(entry).assessment.id,{answer:text,issues:structuredClone(analysis.issues||[]).map(issue=>({...issue,weight:!analysis.teacherConfirmed&&['R','Z','A'].includes(issue.code)?0:issue.weight??defaultWeight(issue.code)})),ranges:[],selection:null});refresh();
 }
 function paintTeacherPanels(){
  document.querySelectorAll('.assessment-teacher').forEach(n=>n.remove());document.getElementById('assessment-teacher-list')?.remove();if(!teacher())return;
  for(const [index,entry]of (round[pos]?.entries||[]).entries()){
   const profile=profileFor(entry),input=inputFor(index);if(!profile||!input)continue;
   const panel=document.createElement('div');panel.className='assessment-teacher';panel.dataset.kykloppSettings='';panel.dataset.row=String(index);input.closest('.fa-translation').append(panel);
   const id=profile.assessment.id,draft=editing.get(id),record=reviewFor(entry)||{};
   const status=document.createElement('span');status.className='teacher-status';status.role='status';
   const button=(label,action,title=label)=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(label==='Freigeben')b.innerHTML=lockSvg(true)+'<span>Freigeben</span>';b.title=title;b.setAttribute('aria-label',title);b.onpointerdown=e=>e.preventDefault();b.onclick=async()=>{b.disabled=true;try{await action();}catch{status.textContent='Speichern fehlgeschlagen. Bitte erneut versuchen.';}finally{b.disabled=false;}};return b;};
   if(!draft){panel.append(button('Korrigieren',()=>begin(index)));if(record.locked)panel.append(button('Freigeben',()=>writeReview(entry,p=>({...p,locked:false}))));panel.append(status);continue;}
   // Restoring a synchronized round renders blank fields before restoring
   // their values. Keep the draft until that restoration has finished.
   if(draft.answer!==input.value){panel.append(document.createTextNode('Die Antwort hat sich geändert. Bitte Korrektur neu öffnen.'),button('Korrigieren',()=>begin(index)));continue;}
   input.onselect=()=>{draft.selection={start:input.selectionStart,end:input.selectionEnd};};
   const tools=document.createElement('div');tools.className='teacher-inline-tools';
   const rangeCount=document.createElement('span');rangeCount.className='teacher-range-count';
   function selected(){return draft.selection||{start:input.selectionStart,end:input.selectionEnd};}
   function addRange(){const r=selected();if(r.end<=r.start)return false;if(!draft.ranges.some(x=>r.start<x.end&&r.end>x.start))draft.ranges.push({...r});draft.ranges.sort((a,b)=>a.start-b.start);rangeCount.textContent=draft.ranges.length+' Teilmarkierung(en)';return true;}
   const code=document.createElement('select');code.setAttribute('aria-label','Korrekturzeichen');for(const c of codes)code.add(new Option(c,c));code.value='V';
   const weight=document.createElement('select');weight.setAttribute('aria-label','Fehlergewicht');for(const w of Array.from({length:33},(_,i)=>i/4))weight.add(new Option(({.25:'¼',.5:'½',1.5:'1½'})[w]||String(w),String(w)));weight.value='.5';weight.value='0.5';code.onchange=()=>weight.value=String(defaultWeight(code.value));
   const orderNumber=document.createElement('select');orderNumber.className='teacher-order-number';orderNumber.setAttribute('aria-label','Reihenfolgenummer');for(let n=1;n<=99;n++)orderNumber.add(new Option(String(n),String(n)));
   function nextOrderNumber(){const taken=new Set(draft.issues.flatMap(issue=>issue.order||[]).map(p=>p.number));let n=1;while(taken.has(n)&&n<99)n++;orderNumber.value=String(n);}nextOrderNumber();
   const rows=document.createElement('div');rows.className='teacher-mark-list';
   function preview(){faDrawCorrections(index,input.value,{issues:draft.issues,uncertain:false});}
   function drawRows(){rows.replaceChildren();draft.issues.forEach((issue,i)=>{const row=document.createElement('div');row.className='assessment-review-row';const text=document.createElement('span');text.textContent=issue.actual||input.value.slice(issue.start,issue.end)||'Lücke';const c=document.createElement('select');c.setAttribute('aria-label','Markierung '+(i+1)+' Korrekturzeichen');for(const v of codes)c.add(new Option(v,v));c.value=issue.code;const w=weight.cloneNode(true);w.setAttribute('aria-label','Markierung '+(i+1)+' Fehlergewicht');w.value=String(issue.weight??.5);c.onchange=()=>{issue.code=c.value;issue.weight=defaultWeight(issue.code);if(issue.code!=='Sb'){delete issue.order;delete issue.orderGroup;}w.value=String(issue.weight);drawRows();preview();};w.onchange=()=>{issue.weight=Number(w.value);preview();};const comment=document.createElement('input');comment.type='text';comment.dataset.teacherControl='';comment.className='teacher-comment';comment.setAttribute('aria-label','Markierung '+(i+1)+' eigener Hinweis');comment.placeholder='Eigener Hinweis (optional)';comment.maxLength=1000;comment.value=issue.comment||'';comment.oninput=()=>{issue.comment=comment.value;preview();};const strikeLabel=document.createElement('label');strikeLabel.className='teacher-strike-toggle';const strike=document.createElement('input');strike.type='checkbox';strike.dataset.teacherControl='';strike.checked=issue.strikethrough===true;strike.setAttribute('aria-label','Markierung '+(i+1)+' durchstreichen');strike.onchange=()=>{issue.strikethrough=strike.checked;preview();};strikeLabel.append(strike,document.createTextNode('Durchstreichen'));text.append(strikeLabel);row.append(text,c,w,comment,button('×',()=>{draft.issues.splice(i,1);drawRows();preview();},'Markierung entfernen'));rows.append(row);
    if(issue.code==='Sb'&&issue.order?.length){const orderRow=document.createElement('div');orderRow.className='assessment-order-row';for(const [j,part]of issue.order.entries()){const group=document.createElement('label'),label=document.createElement('span'),number=orderNumber.cloneNode(true);label.textContent=input.value.slice(part.start,part.end);number.setAttribute('aria-label','Markierung '+(i+1)+' Reihenfolge '+(j+1));number.value=String(part.number);number.onchange=()=>{part.number=Number(number.value);preview();};const remove=button('×',()=>{issue.order.splice(j,1);if(!issue.order.length)draft.issues.splice(i,1);else{issue.ranges=issue.order.map(({start,end})=>({start,end})).sort((a,b)=>a.start-b.start);issue.start=issue.ranges[0].start;issue.end=issue.ranges.at(-1).end;issue.actual=issue.ranges.map(r=>input.value.slice(r.start,r.end)).join(' … ');}drawRows();nextOrderNumber();preview();},'Teil der Reihenfolge entfernen');group.append(number,label,remove);orderRow.append(group);}rows.append(orderRow);}
   });}
   function markSelection(strikethrough=false){
    const r=selected();if(!draft.ranges.length||r.end>r.start&&!draft.ranges.some(x=>x.start===r.start&&x.end===r.end))addRange();
    const ranges=draft.ranges.length?draft.ranges:[r];if(strikethrough&&ranges.every(r=>r.end===r.start)){status.textContent='Markiere zuerst die gewünschte Textstelle im Antwortfeld.';return;}const mark=safeIssue({code:code.value,weight:Number(weight.value),ranges,strikethrough},input.value);if(!mark){status.textContent='Bitte prüfe die Auswahl. Ein Fehlernest braucht mindestens zwei sinntragende Wörter.';return;}
    draft.issues.push(mark);draft.ranges=[];draft.selection=null;rangeCount.textContent='';status.textContent='';drawRows();preview();
   }
   tools.append(button('+ Teilmarkierung',()=>{if(!addRange())status.textContent='Markiere zuerst die gewünschte Textstelle im Antwortfeld.';},'Auswahl als Teilmarkierung hinzufügen'),rangeCount,code,weight,button('Markieren',()=>markSelection()),button('Durchstreichen',()=>markSelection(true)));
   const ordering=document.createElement('div');ordering.className='teacher-order-tools';
   ordering.append(orderNumber,button('Reihenfolge markieren',()=>{
    const r=selected();if(!draft.ranges.length||r.end>r.start&&!draft.ranges.some(x=>x.start===r.start&&x.end===r.end))addRange();
    const ranges=draft.ranges.length?draft.ranges:[r];let number=Number(orderNumber.value);const used=new Set(draft.issues.flatMap(issue=>issue.order||[]).map(p=>p.number));
    if(ranges.some(part=>part.end<=part.start)||number+ranges.length-1>99){status.textContent='Markiere eine Wortgruppe oder einzelne Verbteile im Antwortfeld.';return;}
    const order=ranges.map(part=>({...part,number:number++}));if(order.some(part=>used.has(part.number))){status.textContent='Diese Reihenfolgenummer ist bereits vergeben. Bitte wähle eine freie Nummer.';return;}
    const previous=draft.issues.find(issue=>issue.orderGroup==='manual'&&issue.code==='Sb');const parts=[...(previous?.order||[]),...order];
    const mark=safeIssue({...previous,code:'Sb',weight:previous?.weight??.5,orderGroup:'manual',ranges:parts.map(({start,end})=>({start,end})),order:parts},input.value);
    if(!mark){status.textContent='Die ausgewählten Textstellen dürfen sich nicht überschneiden.';return;}
    if(previous)draft.issues[draft.issues.indexOf(previous)]=mark;else draft.issues.push(mark);
    draft.ranges=[];draft.selection=null;rangeCount.textContent='';status.textContent='';nextOrderNumber();drawRows();preview();
   }));const orderingHint=document.createElement('small');orderingHint.textContent='Wortgruppen zusammen auswählen; getrennte Verbteile einzeln nummerieren.';ordering.append(orderingHint);
   const decisions=document.createElement('div');decisions.className='teacher-decisions';
   async function save(decision,release=false){
    if(input.value!==draft.answer){status.textContent='Die Antwort hat sich geändert. Bitte die Korrektur neu öffnen.';return;}
    const proposed=draft.issues.filter(issue=>issue.code==='Sb').flatMap(issue=>issue.order||[]).map(part=>part.number);if(new Set(proposed).size!==proposed.length){status.textContent='Jede Reihenfolgenummer darf pro Satz nur einmal vorkommen.';return;}
    const issues=draft.issues.map(i=>safeIssue(i,draft.answer));if(issues.some(i=>!i)){status.textContent='Bitte prüfe die Markierungen.';return;}
    const numbers=issues.flatMap(issue=>issue.order||[]).map(part=>part.number);if(new Set(numbers).size!==numbers.length){status.textContent='Jede Reihenfolgenummer darf pro Satz nur einmal vorkommen.';return;}
    const ok=await writeReview(entry,p=>({...p,answer:draft.answer,decision,issues,locked:!release,accepted:(p.accepted||[]).filter(v=>normalize(v)!==normalize(draft.answer))}));if(ok){editing.delete(id);refresh();}else status.textContent='Die Korrektur wurde noch nicht gespeichert. Bitte erneut versuchen.';
   }
   decisions.append(button('✓',()=>save('correct'),'Als richtig bewerten'),button('!',()=>save('warning'),'Mit gelbem Hinweis bewerten'),button('×',()=>save('incorrect'),'Als falsch bewerten'),button('Freigeben',()=>save(record.decision|| (draft.issues.some(i=>i.weight>0)?'incorrect':'correct'),true),'Korrektur speichern und freigeben'),button('Automatisch',async()=>{if(await writeReview(entry,()=>null))editing.delete(id);refresh();},'Automatische Bewertung wiederherstellen'));
   decisions.children[0].className='teacher-good';decisions.children[1].className='teacher-warning';decisions.children[2].className='teacher-bad';decisions.children[0].innerHTML=solvedIcon;decisions.children[1].innerHTML=warningIcon;decisions.children[2].innerHTML=crossIcon;
   panel.append(tools,ordering,rows,decisions,status);drawRows();preview();
  }
 }
 const oldPaint=paintFieldResults;paintFieldResults=function(){oldPaint();if([11,13].includes(round[pos]?.type)){applyLocks();paintManual();paintTeacherPanels();}};
 const oldCorrections=paintFreiarbeitCorrections;paintFreiarbeitCorrections=function(){oldCorrections();if([11,13].includes(round[pos]?.type)){paintManual();for(const [i,e]of (round[pos]?.entries||[]).entries()){const d=editing.get(profileFor(e)?.assessment.id);if(d)faDrawCorrections(i,inputFor(i).value,{issues:d.issues,uncertain:false});}}};
 const oldRender=render;render=function(){oldRender();schedulePhoneLayout();if([11,13].includes(round[pos]?.type)){applyLocks();paintManual();paintTeacherPanels();}};
 const oldScroll=scrollToExerciseStart;scrollToExerciseStart=function(){if(!refreshing)return oldScroll();};
 function refresh(){
  if(refreshing)return;refreshing=true;
  try{
   if(viewingOverview){showOverview(true);updateRunHistory();return;}
   if(![11,13].includes(round[pos]?.type))return;
   for(const field of fieldResults){if(!field.id?.startsWith('translation-'))continue;const i=Number(field.id.split('-').pop()),e=round[pos]?.entries?.[i],input=inputFor(i);if(!e||!input)continue;
    const r=matchedReview(input.value,e);if(r)field.result=r.decision==='correct'?'correct':r.decision==='incorrect'?'incorrect':'review';
    else{field.result=automaticMatches(input.value,automaticVariants(e))?'correct':input.value?'review':'missing';}
   }
   // Teacher comment inputs are excluded from answer serialization and Tab navigation.
   paintFieldResults();paintFreiarbeitCorrections();paintNavigation();updateRunHistory();
  }finally{refreshing=false;}
 }
 if(api){api.onSettingsChange(refresh);api.onStateChange(()=>requestAnimationFrame(refresh));}
 if(!api){const toggle=document.createElement('button');toggle.type='button';toggle.className='plain';toggle.textContent='Lehrerkorrektur einschalten';toggle.onclick=()=>{localTeacher=!localTeacher;toggle.textContent=localTeacher?'Lehrerkorrektur beenden':'Lehrerkorrektur einschalten';if(!localTeacher)for(const input of document.querySelectorAll('[data-kyklopp-settings][id^="translation-"]')){input.readOnly=false;delete input.dataset.kykloppSettings;}refresh();};document.querySelector('.shell>.top')?.append(toggle);}
 window.translationAssessment={version,assess,refresh,profileFor};
 refresh();schedulePhoneLayout();
}
export const translationAssessmentCSS=`
.fa-inline-correction.fa-teacher-strike{text-decoration-line:line-through;text-decoration-style:solid;text-decoration-color:#c02630;text-decoration-thickness:1.6px}
.fa-inline-correction.fa-teacher-strike.fa-correction-dim{text-decoration-color:#aeb4bc}
.assessment-teacher .teacher-strike-toggle{display:flex;align-items:center;gap:5px;margin:4px 0 0;font:12px/1.3 Arial,sans-serif;cursor:pointer}
.assessment-teacher .teacher-strike-toggle input{width:auto;min-width:0;height:auto;min-height:0;margin:0;padding:0;accent-color:#c02630}
#card .fa-translation.fa-ordering textarea{line-height:2.2;padding-top:max(16px,1em)}
.fa-ordered-phrase{position:static}
.fa-inline-correction.fa-ordered-phrase:not(.fa-teacher-strike){text-decoration-line:none}
.fa-order-number{position:absolute;top:0;left:0;transform:translateX(-50%);z-index:2;min-width:15px;height:15px;padding:0 2px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border:1.3px solid #c02630;border-radius:50%;background:#fff;color:#c02630;font:10px/1 Arial,sans-serif;text-decoration:none}
.fa-order-bracket{position:absolute;z-index:1;box-sizing:border-box;height:6px;border:1px solid #c02630;border-bottom:0;background:transparent;pointer-events:none}
.fa-correction-dim .fa-order-bracket{border-color:#aeb4bc}
.fa-correction-dim .fa-order-number{border-color:#aeb4bc;color:#aeb4bc}
.fa-order-suggestion{list-style:none;padding:0;margin:7px 0 0}.fa-order-suggestion li{display:flex;gap:7px;align-items:baseline;margin-top:4px}.fa-order-list-number{display:inline-flex;flex:none;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 2px;border:1px solid currentColor;border-radius:50%;font:12px/1 Arial,sans-serif}
.teacher-order-tools{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-top:6px}.teacher-order-tools small{flex-basis:100%;color:#53697e}.teacher-order-number{width:60px}
.assessment-order-row{display:flex;flex-wrap:wrap;gap:5px;padding:0 0 7px}.assessment-order-row label{display:flex;align-items:center;gap:5px;margin:0;padding:3px 5px;border:1px solid #cbd7e3;border-radius:5px}.assessment-order-row select{width:55px}.assessment-order-row label>span{overflow-wrap:anywhere;max-width:220px}

@media(max-width:640px){
 #card:is([data-task="11"],[data-task="13"]){padding-left:8px;padding-right:8px}
 #card:is([data-task="11"],[data-task="13"]) .fa-sentence-heading{padding:10px 9px;gap:8px}
 #card:is([data-task="11"],[data-task="13"]) .fa-vocab-notes{padding:6px 9px;font-size:12px;line-height:1.45}
 #card:is([data-task="11"],[data-task="13"]) .fa-translation{padding:9px}
 #card:is([data-task="11"],[data-task="13"]) .fa-correction-editor{display:flex;flex-wrap:wrap;gap:6px;margin-left:0;margin-right:0}
 #card .fa-correction-editor .field-wrap{flex:0 0 100%;width:100%;min-width:0;order:0}
 #card .fa-correction-editor textarea{min-height:86px;overflow-y:hidden;resize:none;padding:8px 30px 8px 9px;line-height:1.75}
 #card .fa-correction-editor .fa-correction-margin{display:contents;position:static;pointer-events:auto}
 #card .fa-correction-editor .fa-correction-margin[hidden]{display:none}
 #card .fa-correction-editor .fa-correction-symbol{position:relative;top:auto!important;left:auto;right:auto;order:1;flex:none;font-size:12px}
 #card .teacher-field-lock{margin-bottom:5px;font-size:12px}
}

.fa-correction-symbol,.fa-correction-symbol.fa-correction-active,.fa-correction-symbol.fa-correction-nest,.fa-correction-symbol.fa-correction-advisory{box-sizing:border-box;border:1px solid #a3232d;border-radius:3px;background:#bd303b;color:#fff;min-width:23px;min-height:22px;padding:1px 4px;line-height:18px;text-align:center;cursor:pointer;z-index:6;outline-offset:2px}
.fa-correction-symbol.fa-correction-dim{background:#adb4bd;border-color:#adb4bd;color:#fff}
.fa-correction-symbol.fa-correction-nest,.fa-correction-symbol.fa-correction-nest.fa-correction-active{min-width:30px;min-height:21px;padding:0 5px 3px;border:1.5px solid currentColor;border-top:0;border-radius:0 0 8px 8px;background:transparent;color:#c02630}
.fa-correction-symbol.fa-correction-nest.fa-correction-dim{background:transparent;color:#aeb4bc;border-color:currentColor}
.fa-correction-symbol:focus-visible{outline:2px solid #1873c8}
.correction-popover.vocabulary-popover{position:fixed;right:auto;transform:none;z-index:1000;max-width:min(340px,calc(100vw - 24px));max-height:calc(100dvh - 20px);overflow-y:auto;box-sizing:border-box;pointer-events:auto;white-space:normal}
.correction-popover.vocabulary-popover::after{top:var(--arrow-top,50%)}
.correction-popover.opens-right::after{left:auto;right:100%;border-left-color:transparent;border-right-color:#595959}
.correction-popover strong{font-weight:600}.correction-popover p{margin:4px 0 0}

.assessment-teacher{margin:7px 0 0;padding:7px;border:1px solid #cbd7e3;border-radius:6px;background:#f5f8fc;font:13px/1.4 Arial,sans-serif;position:relative;color:#263e54}
.assessment-teacher button{font:inherit;padding:5px 9px;min-height:32px;border-radius:5px;cursor:pointer}.assessment-teacher select{font:inherit;min-height:32px;max-width:100%}
.teacher-inline-tools,.teacher-decisions{display:flex;flex-wrap:wrap;align-items:center;gap:5px}.teacher-decisions{margin-top:6px}.teacher-status{display:block;color:#53697e}.teacher-status:empty{display:none}
.assessment-review-row{display:grid;grid-template-columns:minmax(0,1fr) 85px 60px minmax(130px,1fr) 32px;align-items:center;gap:4px;margin:5px 0}.assessment-review-row span{overflow-wrap:anywhere}.teacher-mark-list:empty{display:none}
.teacher-field-lock{display:flex;align-items:center;gap:7px;margin:0 0 7px;font:14px/1.4 Arial,sans-serif;color:#536578}.teacher-field-lock svg,.assessment-teacher button>svg{width:19px;height:19px;flex:none}.teacher-locked .fa-correction-editor::after{content:'';position:absolute;inset:0;background:rgba(30,45,60,.09);border-radius:6px;pointer-events:none;z-index:4}.assessment-teacher .teacher-good,.assessment-teacher .teacher-warning,.assessment-teacher .teacher-bad{display:inline-flex;justify-content:center;align-items:center;border:0;border-radius:50%;width:32px;height:32px;min-height:32px;padding:0;flex:none}.assessment-teacher .teacher-good>svg,.assessment-teacher .teacher-warning>svg,.assessment-teacher .teacher-bad>svg{width:32px;height:32px}.teacher-comment{width:100%;min-width:0;font:inherit;padding:5px 7px;border:1px solid #cbd7e3;border-radius:5px}.assessment-teacher button:has(>svg){align-items:center;gap:5px}.teacher-good{background:#6faa00;color:white}.teacher-warning{background:#ffce00;color:#342b00}.teacher-bad{background:#b42f36;color:white}
@media(max-width:600px){.assessment-review-row{grid-template-columns:minmax(0,1fr) 75px 52px 30px}.teacher-comment{grid-column:1/4;grid-row:2}.assessment-review-row>button{grid-column:4;grid-row:1}}
`;

// Uploaded worksheets contain a serialized installer. Replace only that
// versioned integration, keeping their own tasks, answers and grading intact.
export function upgradeTranslationTeacher(source){
 if(!source.includes('const translationAssessmentProfiles=')||!source.includes('legacy-with-inline-teacher-1'))return source;
 return source.replace(/function installTranslationAssessment\(\)\{[\s\S]*?\n\}\s*installTranslationAssessment\(\);/,()=>installTranslationAssessment.toString()+'\ninstallTranslationAssessment();');
}
