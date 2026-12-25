// Teacher workspace. Every game continues to accept V2 links, codes and single-file packs.
function Workbench({screen,btn,ico,esc,logo,fullscreenBtn,audioBtn,openModal,closeModal,gameName,note,teacher,applyActivity,start,snapshot}){
 const api=Activities, subjects=['全部','数学','语文','英语','科学'], grades=['全部年级',...'一二三四五六'.split('').map(c=>c+'年级')];
 const pref='yuanqi-desk-prefs',recents='yuanqi-recent-lessons';
 // Keep the web-only footer when the workbench replaces the initial page.
 const filing=screen.querySelector('.wb-filing');
 if(filing&&location.hostname==='class.helloworld.today')filing.querySelector('span').hidden=true;
 const read=(key,otherwise)=>{try{return JSON.parse(localStorage.getItem(key))??otherwise}catch{return otherwise}};
 function store(key,data){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
 let prefs=read(pref,{});
 let grade=Number.isInteger(prefs.grade)&&grades[prefs.grade]&&prefs.grade>0?prefs.grade:2;
 let subject=subjects.includes(prefs.subject)?prefs.subject:'全部';
 let tab='work',view='saved',q='',scope=0,kind='全部',hero,results=[],slide=0,lastY=0;
 const txt=x=>api.title(x);
 const save=()=>store(pref,{grade,subject});
 const attr=on=>'aria-pressed="'+on+'"';
 const count=x=>api.readText(x)?.trim().split(/\n/).filter(Boolean).length||(x.bank==='math'?2642:40);
 const meta=x=>[gameName(x.game),x.seconds?x.seconds+' 秒':'不限时'];
 const control=x=>x.game==='pair'?'全班合作':x.control==='host'?'老师判分':'同屏对战';
 const topic=x=>api.lesson(x)?.subject||api.builtins.get(x.bank)?.subject||'自编';
 const art={
   'math-tug':2,'math-times':0,'math-share':1,'poem-pair':4,'idiom-tug':3,'word-race':5,'animal-pair':8,'food-tug':7,'school-race':6,'water-tug':10,'animal-race':11,'tool-pair':10,
   'count-dots':1,'ten-steps':0,'make-ten':2,'whole-tens':6,'picture-words':5,'opposite-words':3,'first-colours':7,'five-senses':11,
   'quick-sums':2,'missing-factor':9,'read-clock':6,'length-units':10,'word-parts':3,'measure-words':4,'first-numbers':6,'materials-lab':10,
   'three-digits':0,'double-product':2,'find-remainder':1,'poem-authors':3,'body-words':6,'everyday-force':9,
   'order-ops':0,'angle-math':1,'similar-words':4,'sound-lab':9,
   'decimal-product':0,'decimal-division':1,'box-volume':9,'idiom-meaning':4,'calendar-words':6,'food-web':11,
   'divide-fractions':0,'percent-math':2,'ratio-share':1,'writing-tricks':3,'past-tense':6,'earth-moon':9
 };
 const byGrade=i=>api.lessons.filter(l=>!i||l.grade===grades[i]).map(api.fromLesson);
 const bySubject=x=>subject==='全部'||topic(x)===subject;
 const titleFor={work:'工作台',library:'活动广场',mine:'我的课堂'};
 function historyEntries(){
   const values=read(recents,[]);
   return Array.isArray(values)?values.flatMap(x=>{try{return x.bank!=='custom'?[api.clean(x)]:[]}catch{return []}}):[];
 }
 function remember(x){
   if(x.bank==='custom')return;
   store(recents,[api.clean(x),...historyEntries().filter(v=>!api.same(x,v))].slice(0,16))
 }
 function picture(x){
   const index=art[x.bank]??({rocket:0,pair:1,tug:2})[x.game];
   return '<div class="wb-picture" aria-hidden="true"><div style="--col:'+index%3+';--row:'+Math.floor(index/3)+'"></div></div>'
 }
 function card(x,i,keys){
   const matching=keys.has(JSON.stringify(api.clean(x))), l=api.lesson(x);
   const bag=topic(x),color=['','blue','red','purple','green'][subjects.indexOf(bag)]||'blue';
   const details=tab==='work'?meta(x).join(' · '):[l?.grade,gameName(x.game)].filter(Boolean).join(' · ')+'<i class="wb-n"> · '+count(x)+' 题</i>';
   return '<article class="wb-card">'+btn('peek-'+i,picture(x)+'<span class="wb-caption"><b>'+esc(txt(x))+'</b><span><em class="wb-'+color+'">'+bag+'</em>'+details+'</span></span>','wb-main')+
     btn('pin-'+i,ico('heart'),'wb-heart',matching?'取消收藏':'收藏活动',attr(matching))+
     btn('launch-'+i,ico('play'),'wb-go','开始'+esc(txt(x)))+'</article>'
 }
 function items(){
   const field=q.toLowerCase().trim();
   let list=tab==='mine'?(view==='saved'?api.saved():historyEntries()):byGrade(tab==='work'?grade:scope);
   list=list.filter(x=>{
     const l=api.lesson(x);
     return (tab==='mine'||bySubject(x))&&(tab!=='library'||kind==='全部'||gameName(x.game)===kind)&&
        (!field||[txt(x),l?.grade,topic(x),l?.tip,l?.desc,gameName(x.game),control(x),api.readText(x)].join(' ').toLowerCase().includes(field))
   });
   if(tab==='work'&&!field&&subject==='全部'&&list.length>4){
     const preferred=list.filter(x=>x.bank!==hero?.bank);
     const front=[];
     for(const name of ['数学','数学','语文','英语']){
       const next=preferred.find(x=>topic(x)===name&&!front.includes(x));
       if(next)front.push(next)
     }
     list=front.concat(preferred.filter(x=>!front.includes(x)),list.filter(x=>x.bank===hero?.bank))
   }
   return list
 }
 function updateList(){
   const box=screen.querySelector('.wb-grid');if(!box)return;
   results=items();
   const keys=new Set(api.saved().map(x=>JSON.stringify(x)));
   box.innerHTML=results.map((x,i)=>card(x,i,keys)).join('')||'<div class="wb-empty">'+ico(tab==='mine'?'heart':'search')+
      '<b>'+(tab==='mine'&&!q?(view==='saved'?'还没有收藏的活动':'还没有使用过内置活动'):'没找到匹配的活动')+'</b>'+
      (q?btn('clearQuery','清除搜索','wb-soft'):btn('wbTab-library','浏览全部活动','wb-soft'))+'</div>';
   const resultCount=screen.querySelector('.wb-total');if(resultCount)resultCount.textContent=results.length+' 个活动'
 }
 function gradePicker(){
   const v=tab==='library'?scope:grade;
   return '<div class="wb-grades '+(tab==='library'?'wb-all':'')+'" role="group" aria-label="选择年级">'+grades.map((s,i)=>i||tab==='library'?btn('pickGrade-'+i,i?s:'全部','','','aria-pressed="'+(i===v)+'"'):'').join('')+'</div>'
 }
 const filters=()=>'<div class="wb-subjects" role="group" aria-label="筛选学科">'+subjects.map((s,i)=>btn('topic-'+i,s,'','',attr(subject===s))).join('')+'</div>';
 function feature(){
   const group=byGrade(grade).filter(bySubject);
   const choices=group.slice(0,4);
   if(!choices.length){hero=null;return ''}
   slide%=choices.length;hero=choices[slide];
   const l=api.lesson(hero);
   const detail=[grades[grade]+topic(hero),count(hero)+' 题',hero.seconds?hero.seconds+' 秒':'不限时'];
   return '<section class="wb-showcase wb-'+hero.game+'"><div class="wb-landscape"></div>'+
     '<div class="wb-actor"><img alt="" src="'+media[{tug:'players',rocket:'rockets',pair:'cheers'}[hero.game]]+'">'+
     (hero.game==='tug'?'<span class="wb-ribbon">'+ico('star')+'</span>':'')+'</div>'+
     '<div class="wb-sparkles" aria-hidden="true"><i>✦</i><i>✦</i><i>✦</i></div>'+
     '<div class="wb-feature-copy"><div class="wb-rec">'+ico('star')+'今日推荐</div><h1 class="wb-name length-'+l.title.length+'">'+esc(l.title)+'</h1>'+
     '<div class="wb-spec">'+detail.map(s=>'<span>'+s+'</span>').join('')+'</div>'+
     '<div class="wb-ctas">'+btn('launch-x',ico('play')+'开始游戏','wb-yellow')+btn('peek-x',ico('edit')+'备课选题','wb-glass')+'</div></div>'+
     (choices.length<2?'':'<div class="wb-dots">'+choices.map((x,i)=>btn('slide-'+i,'<span></span>','',esc(txt(x)),attr(i===slide))).join('')+'</div>')+
     '</section>'
 }
 function supplies(){
   return '<section class="wb-supplies"><div class="wb-supply-title"><h2>课堂工具</h2>'+btn('newActivity',ico('plus')+'自编题库','wb-text')+'</div><div class="wb-toolgrid">'+
   [['math','智能出题'],['names','随机点名'],['timer','倒计时'],['wheel','幸运转盘']].map(([id,label])=>btn('aid-'+id,toolDrawing(id)+label,'wb-aid wb-'+id)).join('')+'</div></section>'
 }
 function render(reset=true){
   if(reset)lastY=0;
   const work=tab==='work',mine=tab==='mine';
   screen.style.setProperty('--wb-covers','url("'+new URL(media.covers,document.baseURI).href+'")');
   screen.style.setProperty('--wb-park','url("'+new URL(media.stadium,document.baseURI).href+'")');
   screen.style.setProperty('--wb-space','url("'+new URL(media.space,document.baseURI).href+'")');
   screen.innerHTML='<div class="wb-top"><div class="wb-width wb-head">'+btn('wbTab-work',logo(),'wb-brand','返回工作台')+
    '<div class="wb-nav" role="navigation" aria-label="教师工作台">'+Object.entries(titleFor).map(([id,label],i)=>btn('wbTab-'+id,ico(['home','gallery','heart'][i])+label,'','',attr(tab===id))).join('')+
      btn('adventure','<svg aria-hidden="true" viewBox="0 0 36 36" stroke="#87420f" stroke-width="1.8" stroke-linejoin="round"><path d="M17 21V3l15 4-15 6" fill="#ff6146"/><path d="M1 32 15 11q2-3 4 0l13 21Z" fill="#40cca2"/><path d="m9 20 6-9q2-3 4 0l6 9-6-1-3 3-3-3Z" fill="white"/><path d="m17 32 9-13 9 13Z" fill="#ffc636"/></svg>元气冒险','wb-adventure')+'</div>'+
    '<div class="wb-actions">'+btn('enterCode',ico('code')+'<span>输入活动码</span>','wb-code','输入活动码')+audioBtn()+fullscreenBtn()+'</div></div></div>'+
    '<div class="wb-width wb-body"><div class="wb-bar">'+(mine?'<h1>我的课堂</h1>':gradePicker())+
    '<label class="wb-search">'+ico('search')+'<input type="search" aria-label="搜索活动、知识点" placeholder="'+(mine?'搜索我的课堂':work?'搜索本年级活动、知识点':'搜索活动、知识点')+'" value="'+esc(q)+'"></label></div>'+
    (work?'<div class="wb-highlight"><div id="wb-banner">'+feature()+'</div>'+supplies()+'</div>':'')+
    '<div class="wb-section">'+(mine?'<div class="wb-subjects">'+btn('showMine-saved','我的收藏','','',attr(view==='saved'))+btn('showMine-recent','最近使用','','',attr(view==='recent'))+'</div>'+btn('newActivity',ico('plus')+'自编题库','wb-soft'):
    '<h2>'+(work?'精选活动':'活动广场')+'</h2>'+filters()+(work?btn('wbMore',ico('gallery')+'全部活动','wb-text wb-more'):'<span class="wb-total"></span>'))+'</div>'+
    (tab==='library'?'<div role="group" aria-label="按玩法筛选" class="wb-kinds">'+['全部','答题拔河','火箭竞速','闪电配对'].map((s,i)=>btn('gameKind-'+i,(i?ico(['','tug','rocket','pair'][i]):'')+(i?s:'全部玩法'),'','',attr(kind===s))).join('')+'</div>':'')+
    '<div class="wb-grid" aria-live="polite"></div>'+
    (mine?'<p class="wb-tip">'+(view==='saved'?'收藏只保存在这台设备上，可在活动详情里下载到其他电脑使用。':'显示最近使用的内置活动。自编活动可在备课时点爱心收藏。')+'</p>':'')+'</div>';
   if(filing)screen.append(filing);
   updateList();
   screen.querySelector('.wb-search input').oninput=e=>{q=e.target.value;updateList()};
   screen.scrollTop=lastY;
   screen.querySelector('.wb-grades [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function open(){render(false)}
 function launch(x){applyActivity(x);start()}
 function go(t){
   tab=t;kind='全部';scope=0;slide=0;q='';
   if(t==='library')subject='全部';
   if(t==='work'){const last=read(pref,{});subject=subjects.includes(last.subject)?last.subject:'全部'}
   render()
 }
 function command(act){
   const [key,id]=act.split('-'),n=Number(id);
   switch(key){
     case 'wbTab':go(id);break;
     case 'wbMore':go('library');break;
     case 'showMine':view=id;q='';render();break;
     case 'pickGrade':if(tab==='library')scope=n;else{grade=n;save()}slide=0;q='';render();break;
     case 'topic':subject=subjects[n];if(tab==='work')save();slide=0;q='';render();break;
     case 'gameKind':kind=['全部','答题拔河','火箭竞速','闪电配对'][n];render();break;
     case 'slide':slide=n;screen.querySelector('#wb-banner').innerHTML=feature();updateList();break;
     case 'clearQuery':q='';render();break;
     case 'launch':launch(id==='x'?hero:results[n]);break;
     case 'peek':teacher.detail(id==='x'?hero:results[n],'desk');break;
     case 'pin':{
       const x=results[n],on=teacher.toggle(x);
       if(on){updateList();screen.querySelector('[data-do="pin-'+n+'"]')?.focus({preventScroll:true})}
       break;
     }
     case 'aid':if(id==='math')mathPicker();else window.ClassTools.open(id);break;
     default:return false;
   }
   return true;
 }
 function mathPicker(){
   const input=read('yuanqi-math-v3-'+grade,{});
   openMathEditor({openModal,btn,ico,esc,note,grades,grade,input,store,teacher,launch})
 }
 return {open,command,grade:()=>grade,remember,updateList,leave:()=>{lastY=screen.scrollTop}}
}

