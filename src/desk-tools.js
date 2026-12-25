// Small, original vector illustrations used only on the teacher's dashboard.
function toolDrawing(id){
 const colors={math:['#62c7fe','#1965e9','#184dbd'],names:['#5fe8c6','#13b696','#12917c'],timer:['#ffc45a','#ff763c','#d74b21'],wheel:['#ab94ff','#7855e8','#5833bc']}[id];
 const [a,b,c]=colors,ink='url(#icon-'+id+')';
 const path={
 math:'<g transform="rotate(-9 32 32)"><rect x="12" y="6" width="40" height="53" rx="9" fill="'+c+'"/><rect x="12" y="4" width="40" height="52" rx="9" fill="'+ink+'"/><rect x="17" y="10" width="30" height="13" rx="4" fill="#d8f8ff"/><g stroke="#2978e1" stroke-width="2.8" stroke-linecap="round"><path d="M28 18h2m5-2v2m6-4v4"/></g><g fill="white"><rect x="18" y="28" width="7" height="8" rx="2"/><rect x="28.5" y="28" width="7" height="8" rx="2"/><rect x="18" y="40" width="7" height="8" rx="2"/><rect x="28.5" y="40" width="7" height="8" rx="2"/></g><rect x="39" y="28" width="7" height="20" rx="3" fill="#ffde52"/></g><path d="M51 1l2.5 6.5L60 10l-6.5 2.5L51 19l-2.5-6.5L42 10l6.5-2.5Z" fill="#ffd12f"/>',
 names:'<g transform="rotate(9 34 33)"><rect x="12" y="10" width="42" height="46" rx="8" fill="#7fe5cd"/></g><g transform="rotate(-7 30 35)"><rect x="6" y="11" width="46" height="46" rx="9" fill="'+c+'"/><rect x="6" y="8" width="46" height="46" rx="9" fill="'+ink+'"/><rect x="19" y="12" width="20" height="5" rx="2.5" fill="'+c+'"/><rect x="23" y="3" width="12" height="12" rx="4" fill="#ffd85d"/><circle cx="29" cy="28" r="7" fill="#fff"/><path d="M16 46q0-10 13-10t13 10Z" fill="white"/></g><circle cx="49" cy="46" r="12" fill="#ffc338" stroke="white" stroke-width="3"/><path d="m43 46 4 4 7-8" stroke="white" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 timer:'<g transform="rotate(9 32 33)"><path d="M29 6h6v11h-6zM46 17l6-6 4 4-5 7" fill="'+c+'"/><rect fill="#ff8f43" x="23" y="1" width="18" height="8" rx="3"/><circle cx="32" cy="36" r="25" fill="'+c+'"/><circle cx="32" cy="34" r="25" fill="'+ink+'"/><circle cx="32" cy="34" r="19" fill="#fffdf1"/><path d="M32 34V18a16 16 0 0 1 14 24Z" fill="#ffcf60"/><path d="M32 21v13l10 7" stroke="'+c+'" stroke-width="3.5" stroke-linecap="round" fill="none"/><circle cx="32" cy="34" r="3.7" fill="#ff7144"/></g>',
 wheel:'<path d="M25 45h14l5 11H20z" fill="'+c+'"/><rect x="14" y="54" width="36" height="7" rx="3.5" fill="'+b+'"/><circle cx="32" cy="30" r="26" fill="'+ink+'"/>'+['#ffd14d','#ff7a8d','#fff9ec','#69d6ff','#ffda70','#ff86a7','#fff6e8','#6bcfff'].map((v,i)=>'<path d="M32 30V9A21 21 0 0 1 46.85 15.15Z" fill="'+v+'" transform="rotate('+i*45+' 32 30)"/>').join('')+'<circle cx="32" cy="30" r="7" fill="#fff" stroke="'+b+'" stroke-width="3.5"/><path d="M24 2h16l-8 15Z" fill="#ff7355" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'
 };
 return '<svg aria-hidden="true" class="wb-drawing" viewBox="0 0 64 64"><defs><linearGradient id="icon-'+id+'" x1="0" y1="0" x2=".46" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs>'+path[id]+'</svg>'
}

function openMathEditor({openModal,btn,ico,esc,note,grades,grade,input,store,teacher,launch}){
 const topics=window.MathLab.topics;
 const levels=['基础','标准','挑战'],counts=[6,12,20];
 const defaults=['','ten','hundred','thousand','multi','decimalMulti','fractionMulti'];
 const form={grade,level:levels.includes(input?.level)?input.level:'标准',count:counts.includes(input?.count)?input.count:12,topic:input?.topic,option:input?.option};
 let current,activity;
 function make(){
   const output=document.querySelector('#mathQuestions');
   try{
     const text=window.MathLab.generate(form);
     const data=AcademyBanks.validate(text);
     if(data.errors.length||data.items.length!==form.count)throw Error('这组题未通过检查，请换一组');
     activity={bank:'custom',game:'tug',seconds:90,control:'touch',title:current.name+' · '+form.level,text};
     output.innerHTML=data.items.map((r,i)=>'<div><small>'+String(i+1).padStart(2,'0')+'</small><strong>'+esc(r.q)+'</strong><b>'+esc(r.a)+'</b></div>').join('');
     document.querySelector('#lab-count').textContent=data.items.length+' 题';
     output.scrollTop=0;
     store('yuanqi-math-v3-'+form.grade,form);
   }catch(e){activity=null;output.textContent=e.message}
 }
 function refresh(){
   const choices=topics.filter(t=>t.grades.includes(form.grade));
   current=choices.find(t=>t.id===form.topic)||choices.find(t=>t.id===defaults[form.grade])||choices[0];
   form.topic=current.id;
   if(!current.options.some(t=>t.id===form.option))form.option=current.options[0].id;
   const field=(key,title,entries)=>'<fieldset><legend>'+title+'</legend><div>'+entries.map(([value,name])=>'<button type="button" data-field="'+key+'" data-value="'+value+'" aria-pressed="'+(form[key]===value)+'">'+esc(name)+'</button>').join('')+'</div></fieldset>';
   const options=choices.map(t=>'<option value="'+t.id+'" '+(t===current?'selected':'')+'>'+esc(t.name)+'</option>').join('');
   document.querySelector('.lab-controls').innerHTML=field('grade','年级',grades.slice(1).map((g,i)=>[i+1,g.replace('年级','')]))+
    '<label for="lab-topic">知识点</label><div class="lab-select"><select id="lab-topic">'+options+'</select>'+ico('chevron')+'</div><p>'+esc(current.desc)+'</p>'+
    field('option','练习范围',current.options.map(o=>[o.id,o.name]))+
    field('level','难度',levels.map(n=>[n,n]))+field('count','题量',counts.map(n=>[n,n+' 题']));
   make()
 }
 function render(){
   openModal('laboratory',ico('calc')+'数学智能出题',
     '<div class="lab-layout"><div class="lab-controls"></div><div class="lab-output"><div class="lab-preview-head"><b>题目预览 <small id="lab-count"></small></b><button type="button" data-lab="reroll">'+ico('restart')+'换一批</button></div><div id="mathQuestions"></div></div></div>'+
     '<div class="lab-footer"><span>'+ico('tug')+'答题拔河 · 90 秒</span><button type="button" data-lab="edit" class="wb-soft">'+ico('edit')+'选题与设置</button><button type="button" class="wb-primary" data-lab="play">'+ico('play')+'直接开玩</button></div>');
   refresh();
   const el=document.querySelector('.laboratory .mbody');
   el.onchange=e=>{if(e.target.id==='lab-topic'){form.topic=e.target.value;form.option='';refresh();document.querySelector('#lab-topic').focus({preventScroll:true})}};
   el.onclick=e=>{
     const pick=e.target.closest('[data-field]');
     if(pick){
       let {field,value}=pick.dataset;
       if(field==='grade'||field==='count')value=+value;
       if(form[field]===value)return;
       form[field]=value;
       if(field==='grade'){form.topic='';form.option=''}
       refresh();el.querySelector('[data-field="'+field+'"][aria-pressed=true]')?.focus({preventScroll:true});
       return;
     }
     const job=e.target.closest('[data-lab]')?.dataset.lab;
     if(!job)return;
     if(job==='reroll')return make();
     if(!activity)return note('请先换一批题目');
     if(job==='play')launch(activity);
     if(job==='edit')teacher.detail(activity,'math',render)
   }
 }
 render()
}

