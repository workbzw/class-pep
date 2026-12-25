/* One class shares a deck. Keep the teacher's edits local until the challenge starts. */
function QuestPrep(options){
 'use strict';
 const {root,stage,team,initial,custom,favorites=[],esc,sound,onBack,onStart,draw,chrome}=options;
 const banks=window.AcademyBanks,lab=window.MathLab;
 const grades=['一','二','三','四','五','六'].map((g,i)=>[i+1,g+'年级']);
 const subjects=['数学','语文','英语','科学'];
 const topics=['','ten','hundred','thousand','multi','decimalMulti','fractionMulti'];
 const restore=initial?.items?.length?initial:null, prev=restore?.picker;
 const library=[];
 if(restore && !['lesson','math'].includes(prev?.source))library.push({name:'上次选题 · '+restore.title,deck:{title:restore.title,items:prev?.generated||restore.items}});
 if(custom?.text)library.push({name:'自编 · '+(custom.title||'我的题库'),activity:{...custom,title:custom.title||'我的题库',bank:'custom'}});
 for(const activity of favorites)library.push({name:'收藏 · '+Activities.title(activity),activity});
 const pick={
   source:prev?.source || (restore?'mine':'lesson'),
   grade:prev?.grade || team.grade,subject:prev?.subject || '数学',lesson:prev?.lesson,
   topic:prev?.topic,option:prev?.option,level:prev?.level || '标准',count:prev?.count || 12
 };
 let mine=library.length?'0':'paste',draft='',title='',items=[],selected=new Set(),reveal=false;
 let mode=restore?.mode==='duo'?'duo':'host', seconds=[180,300,0].includes(restore?.seconds)?restore.seconds:180;
 const icons={
   back:'<path d="M20 12H4m8-8-8 8 8 8" stroke-width="3"/>',
   next:'<path d="m9 5 7 7-7 7" stroke-width="3"/>',
   down:'<path d="m6 9 6 6 6-6" stroke-width="3"/>',
   heart:'<path fill="currentColor" d="M12 21 4 13C-3 5 6-1 12 6c6-7 15-1 8 7Z"/>',
   flag:'<path fill="#ffc438" d="M5 5q4-4 9-1t7 0v10q-4 2-7 0t-9 1Z"/><path d="M5 3v18"/>',
   book:'<path d="M12 6Q7 2 2 5v14q5-3 10 0 5-3 10 0V5q-5-3-10 1v13"/>',
   math:'<rect x="3" y="2" width="18" height="20" rx="3"/><path d="M7 7h10M7 12h.1m5 0h.1m5 0h.1M7 17h.1m5 0h.1m5 0h.1"/>',
   mine:'<path d="M8 5h-4q-2 0-2 2v11q0 2 2 2h12q2 0 2-2v-5M9 15l1-5 8-8 4 4-8 8-5 1ZM16 4l4 4"/>',
   reload:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
   time:'<circle cx="12" cy="13.5" r="8.5"/><path d="M12 9v5l3 1M10 2h4m-2 0v3m5 1 2-2"/>',
   preview:'<rect x="4" y="4" width="16" height="18" rx="3"/><rect x="8" y="2" width="8" height="5" rx="2" fill="white"/><path d="m8.5 14 2.5 2.5 4.5-5"/>',
   eye:'<path d="M1 12q11-16 22 0Q12 28 1 12Z"/><circle cx="12" cy="12" r="3"/>',
   play:'<path d="M6 4.6Q6 2 8.5 3.5l12 7q2 1.5 0 3l-12 7Q6 22 6 19.4Z" fill="currentColor"/>',
   duo:'<g fill="#ffb142"><circle cx="15.8" cy="7" r="4.1"/><path d="M9 20v-2a6.8 6.8 0 0 1 13.6 0v2Z"/></g><g fill="#69d4ff"><circle cx="8" cy="8.5" r="4.1"/><path d="M1.2 21v-1.3a6.8 6.8 0 0 1 13.6 0V21Z"/></g>',
   host:'<path d="m10 15-3 6m7-6 3 6"/><rect x="2" y="3" width="20" height="13" rx="2.4" fill="#56ddb1"/><path d="M6 8h6M6 12h3" stroke="white"/><path d="m14 12 6-5"/>'
 };
 const icon=id=>'<svg class="qp-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg>';
 function button(key,label,value='',active){
   return '<button type="button" data-qp="'+key+'" value="'+esc(value)+'"'+(active==null?'':' aria-pressed="'+active+'"')+'>'+label+'</button>';
 }
 function select(key,label,choices,current=pick[key]){
   const options=choices.map(([id,name])=>'<option value="'+esc(id)+'"'+(current===id?' selected':'')+'>'+esc(name)+'</option>').join('');
   return '<div class="qp-select'+(key==='grade'?' qp-years':'')+'"><select data-qp="'+key+'" aria-label="'+label+'">'+options+'</select>'+icon('down')+'</div>';
 }
 const page=document.createElement('div');
 page.className='qp-page';
 page.innerHTML=`
  <div class="qp-top">
   <button type="button" data-qp="back" aria-label="返回地图">${icon('back')}<span>返回地图</span></button>
   <div class="qp-heading" data-qp-stage="第 ${esc(stage.id)} 关 · ${esc(stage.title)}" role="heading" aria-level="1">挑战准备</div>
   ${chrome()}
  </div>
  <div class="qp-panel">
   <div class="qp-stage">
    <div class="qp-monster"><canvas aria-hidden="true"></canvas></div>
    <div class="qp-target">
     <div><b>第 ${esc(stage.id)} 关</b><strong>${esc(stage.title)}</strong></div>
     <div>${esc(stage.name)}<span>${icon('heart')}${esc(stage.hp)}</span></div>
    </div>
    <div class="qp-team">${icon('flag')}<span>${esc(team.name)}</span></div>
   </div>
   <div class="qp-body">
    <div class="qp-config">
     <div class="qp-tabs" role="group" aria-label="题目来源">${[['lesson','课堂题库','book'],['math','数学出题','math'],['mine','我的题库','mine']].map(([id,name,img])=>button('source',icon(img)+name,id,pick.source===id)).join('')}</div>
     <div class="qp-fields"></div>
     <div class="qp-caption">合作方式</div>
     <div class="qp-modes" role="group" aria-label="合作方式">
      ${button('mode',icon('host')+'老师判分','host',mode==='host')}
      ${button('mode',icon('duo')+'双人合作','duo',mode==='duo')}
     </div>
     <div class="qp-help" aria-live="polite"></div>
     <div class="qp-timer" role="group" aria-label="挑战时长"><span>${icon('time')}时长</span>
      ${[[180,'3 分钟'],[300,'5 分钟'],[0,'不限时']].map(([v,text])=>button('seconds',text,v,seconds===v)).join('')}
     </div>
    </div>
    <div class="qp-preview">
     <div class="qp-toolbar"><span>${icon('preview')}题目预览</span>
      ${button('all','取消全选')}${button('reveal',icon('eye')+'显示答案','',false)}
     </div>
     <div class="qp-list" role="group" aria-label="勾选挑战题目"></div>
    </div>
   </div>
   <div class="qp-footer">
    <div class="qp-summary" role="status"><strong></strong><div></div></div>
    ${button('start',icon('play')+'开始挑战')}
   </div>
  </div>`;
 root.replaceChildren(page);
 const $=s=>page.querySelector(s), control=key=>$('[data-qp="'+key+'"]');
 const list=$('.qp-list'),fields=$('.qp-fields');
 draw($('canvas'),stage.enemy);

 function renderFields(){
   const {grade,source}=pick;
   const year=select('grade','出题年级',grades);
   fields.classList.toggle('qp-import',source==='mine');
   if(source==='lesson'){
     const lessons=Activities.lessons.filter(x=>x.grade===grades[grade-1][1]&&x.subject===pick.subject);
     if(!lessons.some(x=>x.id===pick.lesson))pick.lesson=lessons[0].id;
     fields.innerHTML='<div class="qp-line qp-subjects">'+year+subjects.map(s=>button('subject',s,s,s===pick.subject)).join('')+'</div>'+
       '<div class="qp-line">'+select('lesson','课堂题库',lessons.map(x=>[x.id,x.title]))+
       (lessons.length>1?button('next','下一组'+icon('next')):'')+'</div>';
   }else if(source==='math'){
     const range=lab.topics.filter(t=>t.grades.includes(grade));
     const topic=range.find(t=>t.id===pick.topic)||range.find(t=>t.id===topics[grade]);
     pick.topic=topic.id;
     if(!topic.options.some(x=>x.id===pick.option))pick.option=topic.options[0].id;
     fields.innerHTML='<div class="qp-line">'+year+select('topic','数学知识点',range.map(x=>[x.id,x.name]))+'</div>'+
       '<div class="qp-line qp-options">'+select('option','练习范围',topic.options.map(x=>[x.id,x.name]))+
       select('level','难度',['基础','标准','挑战'].map(s=>[s,s]))+select('count','题量',[6,12,20].map(n=>[n,n+' 题']))+button('reload',icon('reload')+'换题')+'</div>';
   }else{
     const entries=library.map((x,i)=>[String(i),x.name]);
     fields.innerHTML=select('mine','自编与收藏',[...entries,['paste','临时粘贴题目']],mine)+
       (mine==='paste'?'<textarea data-qp="paste" rows="2" maxlength="50000" aria-label="粘贴题目，每行一题" placeholder="每行一题，用 | 或制表符分隔&#10;题目 | 正确答案 | 错项1 | 错项2 | 错项3 | 可选解析">'+esc(draft)+'</textarea>':
       '<div class="qp-hint">可从列表切换至临时粘贴，也可使用已收藏的活动。</div>');
   }
 }
 function validated(text){
   const result=banks.validate(text);
   if(result.errors.length)throw Error(result.errors[0]);
   return result.items;
 }
 function loadDeck(first=false){
   let error='',cards=[];
   const {source}=pick;
   title='';
   try{
     if(source==='lesson'){
       const entry=Activities.catalog.get(pick.lesson);
       title=entry.title;
       cards=validated(entry.text);
     }else if(source==='math'){
       title=lab.topics.find(t=>t.id===pick.topic).name+' · '+pick.level;
       cards=first && prev?.generated || validated(lab.generate(pick));
     }else if(mine==='paste'){
       title='临时题库';
       if(draft.trim())cards=validated(draft.replace(/\t/g,'|'));
       else error='每行一题，粘贴后自动预览。\n例如  3 + 4 = ? | 7 | 6 | 8 | 9';
     }else{
       const {deck,activity}=library[mine];
       title=deck?deck.title:Activities.title(activity);
       const text=deck?null:Activities.readText(activity);
       cards=deck?deck.items:text?validated(text):banks.make(activity.bank);
     }
   }catch(e){error=e.message}
   items=cards.map(({q,a,opts,choices,why,explain})=>({q,a,opts:opts||choices,why:why||explain||''}));
   // The class notebook can contain the same prompt with different answers.
   const id=({q,a})=>JSON.stringify([q,a]);
   const remembered=first && restore ?new Set(restore.items.map(id)):null;
   selected=new Set(items.flatMap((item,i)=>!remembered||remembered.has(id(item))?[i]:[]));
   reveal=false;
   list.innerHTML=items.length?items.map((item,i)=>
     '<label><input type="checkbox" data-qp="item" value="'+i+'"'+(selected.has(i)?' checked':'')+'>'+
     '<span class="qp-index">'+(i+1)+'</span><span>'+esc(item.q)+'<span class="qp-answer">'+
     esc(item.opts.join('  /  '))+'<b>答案 · '+esc(item.a)+'</b>'+esc(item.why)+'</span></span></label>').join(''):
     '<div class="qp-empty" role="status">'+esc(error||'暂无题目，请换一组试试。')+'</div>';
   list.scrollTop=0;
   updateReveal();
   updateSummary();
 }
 function updateReveal(){
   list.classList.toggle('qp-revealed',reveal);
   const toggle=control('reveal');
   toggle.disabled=!items.length;
   toggle.setAttribute('aria-pressed',reveal);
   toggle.innerHTML=icon('eye')+(reveal?'隐藏答案':'显示答案');
 }
 function updateSummary(){
   const n=selected.size;
   control('all').disabled=!items.length;
   control('all').textContent=n&&n===items.length?'取消全选':'全选';
   control('start').disabled=!n;
   $('.qp-summary strong').textContent=title||'题目准备中';
   $('.qp-summary div').textContent=n?'已选 '+n+' / '+items.length+' 题':'请至少选择 1 题';
 }
 function updateMode(){
   $('.qp-help').textContent=mode==='host'?'全班一起作答，老师揭晓答案后判定对错。':'两人分站左右同时作答，双方答对触发合击。';
 }
 function activate(key,value){
   for(const node of page.querySelectorAll('[data-qp="'+key+'"]'))node.setAttribute('aria-pressed',node.value===value);
 }
 function changeDeck(key,value){
   if(key==='mine')mine=value;
   else if(key==='next'){
     const el=control('lesson');
     pick.lesson=el.options[(el.selectedIndex+1)%el.length].value;
   }else if(key!=='reload'){
     pick[key]=['grade','count'].includes(key)?Number(value):value;
     if(key==='grade')pick.topic=undefined;
     if(key==='grade'||key==='topic')pick.option=undefined;
     if(key==='source')activate(key,value);
   }
   const restoreFocus=fields.contains(document.activeElement);
   renderFields();
   loadDeck();
   if(restoreFocus)(key==='subject'?fields.querySelector('[aria-pressed="true"]'):control(key))?.focus({preventScroll:true});
 }
 function onClick(e){
   const target=e.target.closest('button[data-qp]');
   if(!target||target.disabled)return;
   const key=target.dataset.qp,value=target.value;
   sound('tap',key==='start'?1.18:1);
   if(key==='back')return onBack();
   if(key==='start'){
     const picker={...pick};
     if(pick.source!=='lesson')picker.generated=items;
     return onStart({items:items.filter((_,i)=>selected.has(i)),mode,seconds,title,picker});
   }
   if(key==='all'){
     const checked=selected.size!==items.length;
     selected.clear();
     list.querySelectorAll('input').forEach((input,i)=>{input.checked=checked;if(checked)selected.add(i)});
     updateSummary();
   }else if(key==='reveal'){
     reveal=!reveal;
     updateReveal();
   }else if(key==='mode'||key==='seconds'){
     if(key==='mode'){mode=value;updateMode()}
     else seconds=Number(value);
     activate(key,value);
   }else if(target.getAttribute('aria-pressed')!=='true')changeDeck(key,value);
 }
 function onChange({target}){
   const key=target.dataset.qp;
   if(key==='item'){
     const i=Number(target.value);
     if(target.checked)selected.add(i);
     else selected.delete(i);
     updateSummary();
   }else if(target.tagName==='SELECT'&&key)changeDeck(key,target.value);
 }
 function onInput({target}){
   if(target.dataset.qp==='paste'){draft=target.value;loadDeck()}
 }
 renderFields();
 updateMode();
 loadDeck(true);
 page.addEventListener('click',onClick);
 page.addEventListener('change',onChange);
 page.addEventListener('input',onInput);
 return {destroy(){
   page.removeEventListener('click',onClick);
   page.removeEventListener('change',onChange);
   page.removeEventListener('input',onInput);
   page.remove();
 }};
}
