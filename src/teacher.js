function TeacherUI({$,btn,ico,esc,openModal,closeModal,note,gameName,toTime,snapshot,applyActivity,editBank,start}){
 const api=Activities,subjects=['全部','数学','语文','英语','科学','我的课堂'];
 const web=/^https?:$/.test(location.protocol);
 const control=x=>x.game==='pair'?'全班合作':x.control==='host'?'老师判分':'同屏对战';
 const label=x=>[gameName(x.game),control(x),toTime(x.seconds)].join(' · ');
 const imgMap={tug:'players',rocket:'rockets',pair:'cheers'};
 const img=(x,i)=>'<span class="mini '+x.game+' art'+(i%2)+'"><img loading="lazy" alt="" src="'+media[imgMap[x.game]]+'"></span>';
 let section=0,query='',pool=[],current,from='',shareURL='',qr='',scroll=0;
 function gallery(reset=false){
   if(reset){query='';section=0;scroll=0}
   openModal('gallery',ico('gallery')+'活动广场',
    '<div class="browse-bar"><label class="find">'+ico('search')+'<input type="search" aria-label="搜索活动" placeholder="搜索活动、学科或年级" value="'+esc(query)+'"></label>'+
    btn('enterCode',ico('code')+'输入活动码','flat')+btn('newActivity',ico('edit')+'自编题库','primary')+'</div>'+
    '<div class="subjects">'+subjects.map((s,i)=>btn('filter-'+i,(i===5?ico('heart'):'')+s,'','','aria-pressed="'+(i===section)+'"')).join('')+'</div>'+
    '<div id="collection"></div>');
   $('.find input').oninput=e=>{query=e.target.value;scroll=0;list()};
   list();
 }
 function list(){
   const mine=section===5,records=api.saved(),filter=query.trim().toLowerCase();
   const source=mine?records:api.lessons.map(api.fromLesson);
   pool=source.filter(x=>{
     const l=api.lesson(x),b=api.builtins.get(x.bank);
     return (mine||!section||l?.subject===subjects[section])&&
        [api.title(x),l?.grade,l?.subject,l?.desc,b?.subject,label(x)].join(' ').toLowerCase().includes(filter)
   });
   const box=$('#collection');
   if(!pool.length){
     const empty=mine&&!records.length;
     box.innerHTML='<div class="empty">'+ico(empty?'heart':'search')+'<b>'+(empty?'还没有收藏活动':'没有搜到相关活动')+'</b><p>'+(empty?'点活动卡上的爱心，或在「分享同款」中收藏当前设置。':'试试“二年级”“英语”或“拔河”。')+'</p>'+btn('gallery',empty?'选一份活动':'查看全部','flat')+'</div>';
     return;
   }
   box.innerHTML=pool.map((x,i)=>{
     const l=api.lesson(x),b=api.builtins.get(x.bank);
     const value=l?l.grade+' · '+l.subject:b?b.subject+' · 基础题库':'自编题库';
     const on=records.some(a=>api.same(x,a));
     const topic=subjects.indexOf(l?.subject||b?.subject);
     return '<article class="activity theme'+Math.max(0,topic)+'"><button class="card-open" data-do="detail-'+i+'"><span class="card-picture">'+
       '<span class="sample-tag">'+ico(x.game)+gameName(x.game)+'</span>'+img(x,i)+'</span>'+
       '<span class="card-copy"><b>'+esc(api.title(x))+'</b><small>'+value+' · '+toTime(x.seconds)+'</small></span></button>'+
       btn('fav-'+i,ico('heart'),'favorite',on?'移除收藏':'收藏活动','aria-pressed="'+on+'"')+'</article>';
   }).join('');
   box.scrollTop=scroll;
 }
 function toggle(x){
   try{const on=api.toggle(x);note(on?'已收藏到本机「我的课堂」':'已移除收藏');return true}
   catch(e){note(e.message);return false}
 }
 function favoriteBtn(x){
   const on=api.saved().some(a=>api.same(a,x));
   return btn('favorite',ico('heart')+(on?'已收藏':'收藏到我的课堂'),'soft bookmark','','aria-pressed="'+on+'"')
 }
 const back=()=>btn('libraryBack','返回广场','flat');
 let prep=null;
 function detail(x,source,returnTo=null){
   const text=api.readText(x);
   const rows=text?text.trim().split(/\r?\n/).filter(s=>s.trim()):AcademyBanks.make(x.bank,40).map(r=>[r.q,r.a,...r.choices.filter(c=>c!==r.a),r.explain].join('|'));
   const data=AcademyBanks.validate(rows.join('\n')).items;
   prep={base:api.clean(x),source,returnTo,rows,data,settings:{game:x.game,seconds:x.seconds,control:x.control},keep:new Set(rows.map((_,i)=>i))};
   paintPrep()
 }
 function paintPrep(){
   const {base:x,source,rows,data,settings,keep}=prep;
   const l=api.lesson(x),b=api.builtins.get(x.bank);
   const field=(id,title,values)=>'<div class="prep-field"><h3>'+title+'</h3><div class="prep-options">'+values.map(([v,s])=>'<button type="button" data-setting="'+id+'" data-choice="'+v+'" aria-pressed="'+(settings[id]===v)+'">'+s+'</button>').join('')+'</div></div>';
   const actions=source==='gallery'?back():source==='math'?btn('mathBack','返回出题','flat'):'';
   openModal('detail',esc(api.title(x)),
    '<div class="prep-grid"><div class="prep-left">'+
    field('game','游戏玩法',['tug','rocket','pair'].map(id=>[id,ico(id)+gameName(id)]))+
    '<div id="prep-how">'+field('control','答题方式',[['touch','同屏对战'],['host','老师判分']])+'</div>'+
    '<div id="prep-coop" class="prep-field"><h3>答题方式</h3><p>全班合作，每轮最多 6 对相异答案。</p></div>'+
    field('seconds','比赛时长',[60,90,120,0].map(n=>[n,toTime(n)]))+
    '<div class="prep-tip"><strong>'+ico('book')+'课堂建议</strong><p>'+esc(l?l.tip:b?b.note:'可勾选本次课堂要练习的题目。收藏后，选题和比赛设置会一起保存在本机。')+'</p></div></div>'+
    '<div class="prep-right"><div class="prep-head"><label><input id="choose-all" type="checkbox">全选</label><span id="chosen-count"></span></div><div class="preview-rows">'+data.map((r,i)=>'<label><input type="checkbox" data-row="'+i+'" '+(keep.has(i)?'checked':'')+'><small>'+(i+1)+'</small><span>'+esc(r.q)+'</span><b>'+esc(r.a)+'</b></label>').join('')+'</div></div></div>'+
    '<div class="prep-footer">'+actions+'<div class="prep-tools">'+favoriteBtn(x)+btn('shareDetail',ico('share')+'分享','soft')+btn('adapt',ico('edit')+'改编','soft')+'</div><div class="prep-go">'+btn('loadActivity','载入设置','wb-soft')+btn('playActivity',ico('play')+'开始比赛','wb-primary')+'</div></div>');
   const grid=$('.prep-grid');
   const sync=()=>{
     $('#prep-how').hidden=settings.game==='pair';$('#prep-coop').hidden=settings.game!=='pair';
     $('#choose-all').checked=keep.size===rows.length;
     $('#choose-all').indeterminate=keep.size>0&&keep.size<rows.length;
     $('#chosen-count').textContent='已选 '+keep.size+' / '+rows.length+' 题';
     const all=keep.size===rows.length;
     // The arithmetic bank normally draws a new set every round. A subset always travels as an exact snapshot.
     current=all?{...x,...settings}:{...settings,bank:'custom',title:api.title(x),text:rows.filter((_,i)=>keep.has(i)).join('\n')};
     if(keep.size)$('.prep-footer .bookmark').outerHTML=favoriteBtn(current);
     for(const b of document.querySelectorAll('.prep-tools button,.prep-go button'))b.disabled=!keep.size;
     grid.querySelectorAll('[data-setting]').forEach(b=>b.setAttribute('aria-pressed',String(settings[b.dataset.setting])===b.dataset.choice?'true':'false'))
   };
   grid.onchange=e=>{
     const el=e.target;
     if(el.id==='choose-all'){
       grid.querySelectorAll('[data-row]').forEach((v,i)=>{v.checked=el.checked;el.checked?keep.add(i):keep.delete(i)})
     }else if(el.hasAttribute('data-row')){
       const i=+el.dataset.row;el.checked?keep.add(i):keep.delete(i)
     }else return;
     sync()
   };
   grid.onclick=e=>{
     const b=e.target.closest('[data-setting]');if(!b)return;
     const {setting,choice}=b.dataset;settings[setting]=setting==='seconds'?Number(choice):choice;sync()
   };
   sync()
 }

 let codeOrigin=false;
 function codeBox(){
   codeOrigin=!!document.querySelector('.modal.gallery');
   openModal('code',ico('code')+'输入活动码','<p>输入「分享同款」里的 5 位数字，即可载入相同的游戏、题库和比赛设置。</p>'+
   '<input id="class-code" type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="00000" aria-label="5 位活动码">'+
   '<div class="hint" id="code-error" role="status">课前热身可以试试 10014</div><div class="foot">'+(codeOrigin?back():'')+btn('loadCode','打开活动','primary')+'</div>');
   const el=$('#class-code');el.focus();
   el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)loadCode()};
 }
 function loadCode(){
   const input=$('#class-code');
   try{const x=api.byCode(input.value.trim().normalize('NFKC'));applyActivity(x);note('已载入「'+api.title(x)+'」')}
   catch{$('#code-error').textContent='活动码有误，请核对 5 位数字';$('#code-error').classList.add('warn');input.select()}
 }
 function share(x,source){
   current=api.clean(x);from=source;
   const code=api.codeFor(x);
   shareURL=api.urlFor(x);
   const loopback=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
   qr=shareURL&&!loopback&&shareURL.length<=1050?Transfer.qr(shareURL):'';
   const internal=location.hostname.endsWith('.chatgpt.site');
   const explain=loopback?'本机预览链接仅限当前设备。':internal?'链接沿用站点访问权限。':'';
   const lead=code?'<div class="code-slip"><small>活动码</small><strong>'+code+'</strong></div><p class="guide">在另一台设备打开元气课堂，进入「活动广场」，点「输入活动码」。</p>':
     '<p class="guide">自编题库含全部题目和答案，请确认没有学生信息。接收者可直接使用，也能另存或改编。</p>';
   const copy=shareURL?'<div class="url-bar"><input aria-label="同款链接" value="'+esc(shareURL)+'" readonly>'+btn('copyLink',ico('copy')+'复制链接','primary')+'</div>':'';
   const hint=shareURL?explain+(!code?' 链接过长时建议发送离线课件。':''):!web?'离线版可直接发送课件，接收者用电脑浏览器打开。':'题库较大，请发送离线课件，可直接在电脑上打开。';
   openModal('sharing',ico('share')+'分享同款',
    '<div class="share-pane">'+(qr?'<div class="qr">'+qr+'</div>':'')+'<div class="share-copy"><strong>'+esc(api.title(x))+'</strong><p class="summary">'+label(x)+'</p>'+lead+'</div></div>'+
    copy+(hint?'<p class="guide share-hint">'+hint+'</p>':'')+
    '<div class="share-actions">'+btn('offline',ico('download')+'下载离线课件','primary')+
    (qr||code?btn('poster',ico('image')+'保存海报','soft'):'')+
    (navigator.share&&shareURL&&!loopback?btn('nativeShare',ico('share')+'系统分享','soft'):'')+'</div>'+
    '<div class="minor-actions">'+(source==='detail'?btn('backDetail','查看活动','flat'):'')+favoriteBtn(x)+'</div>');
   if(shareURL)$('.url-bar input').onclick=e=>e.target.select();
 }
 async function copyLink(){
   const input=$('.url-bar input');
   try{await navigator.clipboard.writeText(input.value)}
   catch{
     input.focus();input.select();
     try{if(!document.execCommand('copy'))throw Error()}catch{note('链接已选中，请长按或按 Ctrl+C 复制');return}
   }
   note('同款链接已复制');
 }
 async function waitFor(button,fn){
   const b=$('[data-do="'+button+'"]');
   if(!b||b.disabled)return;
   b.disabled=true;b.setAttribute('aria-busy','true');
   try{await fn()}catch(e){if(e.name!=='AbortError')note('这次没有保存成功，请重试或换用电脑浏览器')}
   finally{b.disabled=false;b.removeAttribute('aria-busy')}
 }
 function command(act){
   const [key,id]=act.split('-');
   switch(key){
     case 'gallery':gallery(true);break;
     case 'filter':section=+id;query='';scroll=0;gallery();break;
     case 'detail':scroll=$('#collection').scrollTop;detail(pool[+id],'gallery');break;
     case 'fav':{
       scroll=$('#collection').scrollTop;
       if(toggle(pool[+id])){list();$('#collection').querySelectorAll('.favorite')[+id]?.focus({preventScroll:true})}
       break;
     }
     case 'favorite':if(toggle(current))$('.bookmark').outerHTML=favoriteBtn(current);break;
     case 'libraryBack':gallery();break;
     case 'enterCode':codeBox();break;
     case 'loadCode':loadCode();break;
     case 'inspect':detail(snapshot(),'current');break;
     case 'newActivity':editBank();break;
     case 'loadActivity':applyActivity(current);break;
     case 'playActivity':applyActivity(current);start();break;
     case 'adapt':{
       const text=api.readText(current)||AcademyBanks.make(current.bank,40).map(r=>[r.q,r.a,...r.choices.filter(c=>c!==r.a),r.explain].join('|')).join('\n');
       editBank({...current,bank:'custom',title:api.title(current),text});break;
     }
     case 'share':share(snapshot(),'home');break;
     case 'shareDetail':share(current,'detail');break;
     case 'backDetail':paintPrep();break;
     case 'mathBack':prep?.returnTo?.();break;
     case 'copyLink':copyLink();break;
     case 'nativeShare':waitFor(key,()=>navigator.share({title:'元气课堂 · '+api.title(current),url:shareURL}));break;
     case 'offline':waitFor(key,()=>api.offline(current));break;
     case 'poster':waitFor(key,()=>createPoster(current,qr,api.codeFor(current),label(current)));break;
     default:return false;
   }
   return true;
 }
 return {command,detail,toggle};
}

