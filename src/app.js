(() => {
'use strict';
const $=s=>document.querySelector(s);
const app=$('#app'),screen=$('#screen'),layer=$('#layer'),toast=$('#toast'), banks=window.AcademyBanks;
const games=[
 {id:'tug',name:'答题拔河',short:'拔河',glyph:'tug',rule:'答对一题拉一格，领先 5 格就获胜'},
 {id:'rocket',name:'火箭竞速',short:'竞速',glyph:'rocket',rule:'答对一题冲一段，先到 10 分就获胜'},
 {id:'pair',name:'闪电配对',short:'配对',glyph:'pair',rule:'全班一起，找出所有题目和答案'}
];
const glyphs={
 plus:'<path d="M12 4v16M4 12h16" stroke-width="2.65"/>',
 gallery:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 share:'<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10.5 6-4m-6 7 6 4"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 heart:'<path d="M12 21 4 13C-3 5 6-1 12 6c6-7 15-1 8 7Z"/>',
 code:'<rect x="1.5" y="4" width="21" height="16" rx="3"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M8 15h8"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="M3 18l5-5 3 3 5-6 5 7"/>',
 book:'<path d="M12 6Q7 2 2 5v14q5-3 10 0 5-3 10 0V5q-5-3-10 1v13"/>',
 help:'<circle cx="12" cy="12" r="10"/><path d="M8.9 9a3.2 3.2 0 0 1 6.3.5c0 2.6-3.2 2.6-3.2 4.4M12 17.3v.2"/>',
 audio:'<path fill="currentColor" d="M2 9h4l5-5v16l-5-5H2z"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path fill="currentColor" d="M2 9h4l5-5v16l-5-5H2z"/><path d="m16 9 6 6m0-6-6 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5" stroke-width="3.2"/>',
 shrink:'<path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6" stroke-width="3"/>',
 chevron:'<path d="m6 9 6 6 6-6" stroke-width="3"/>',
 tick:'<path d="m4 12 5 5L20 6" stroke-width="3.5"/>',
 x:'<path d="M6 6l12 12M18 6 6 18" stroke-width="3"/>',
 play:'<path d="M6 4.6Q6 2 8.5 3.5l12 7q2 1.5 0 3l-12 7Q6 22 6 19.4Z" fill="currentColor"/>',
 users:'<circle cx="8" cy="8" r="4" fill="currentColor"/><path d="M1 20a7 7 0 0 1 14 0Z" fill="currentColor"/><path d="M15 5q6 .7 3 6m0 3q4 1 4 6h-3"/>',
 clock:'<circle cx="12" cy="13.5" r="8.5"/><path d="M12 9v5l3 1M10 2h4m-2 0v3m5 1 2-2"/>',
 home:'<path d="M2 11 12 2l10 9m-17-2v12h5v-7h4v7h5V9"/>',
 pause:'<rect x="6" y="4" rx="1" width="3" height="16" fill="currentColor"/><rect x="15" y="4" rx="1" width="3" height="16" fill="currentColor"/>',
 undo:'<path d="M3 10h11q7 0 7 5t-7 5H9M8 5l-5 5 5 5"/>',
 restart:'<path d="M3 11a9 9 0 1 1 1.5 6M3 4v7h7"/>',
 eye:'<path d="M1 12q11-16 22 0Q12 28 1 12Z"/><circle cx="12" cy="12" r="3"/>',
 flag:'<path d="M4 22V4q4-3 8 0t9 0v11q-4 3-9 0t-8 0Z"/>',
 star:'<path d="m12 2 3 6.5 7 .9-5.2 5.2L18 22l-6-3.5L5.5 22l1.3-7.4L2 9.4l7-.9Z" fill="currentColor"/>',
 tug:'<path d="M2 13h20" stroke-width="4"/><path d="m2 10 2-5m18 5-2-5M9 9h6v6l2 6-5-2-5 2 2-6Z" fill="currentColor"/>',
 rocket:'<path d="M7 13c0-6 7-11 15-11 0 7-4 15-11 15Zm0-3-5 2 1-4 8-3m3 12-2 5 4-1 3-8M7 17l-4 4"/><circle cx="15" cy="9" r="2"/>',
 pair:'<rect x="9" y="4" width="12" height="16" rx="2" transform="rotate(9 15 12)"/><path d="M5 6H2l2 15 4-1m5-8h4m-2-2v4"/>',
 crown:'<path fill="currentColor" d="m2 6 6 5 4-8 4 8 6-5-3 12H5Z"/><path d="M6 21h12"/>',
 calc:'<rect x="3" y="2" width="18" height="20" rx="3"/><path d="M7 7h10M7 12h.1m5 0h.1m5 0h.1M7 17h.1m5 0h.1m5 0h.1" stroke-width="3"/>',
 edit:'<path d="M13 6 18 1l5 5-15 15-6 1 1-6Zm1-1 5 5"/>'
};
const ico=n=>'<svg class="ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[n]+'</svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const btn=(action,body,cls='',label='',extra='')=>'<button type="button" class="'+cls+'" data-do="'+action+'" '+(label?'aria-label="'+label+'" title="'+label+'" ':'')+extra+'>'+body+'</button>';
const round=(action,glyph,label)=>btn(action,ico(glyph),'round',label);
function shuffle(entries){const r=entries.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r}
const names=['红狐队','蓝熊队'],alias=['red','blue'];
const storeKey='yq-classroom-01';
let config={game:'tug',bank:'math',seconds:90,control:'touch',sound:true,custom:''};
try{
 const s=JSON.parse(localStorage.getItem(storeKey)||'null');
 if(s&&games.some(g=>g.id===s.game)&&['touch','host'].includes(s.control)&&[0,60,90,120].includes(s.seconds)&&typeof s.custom==='string'&&typeof s.sound==='boolean')config=s;
}catch(e){}
const kit=Activities;
// Resolve static resources against the original site root when a lesson changes.
const webRoot=/^https?:$/.test(location.protocol)?new URL('./',document.baseURI).href:'';
if(webRoot){
 const base=document.querySelector('base')||document.createElement('base');
 base.href=webRoot;
 if(!base.parentElement)document.head.prepend(base);
}
const restored=banks.validate(config.custom);
if(restored.errors.length||config.custom.length>50000)config.custom='';
let custom=config.custom?restored.items:[],shared=null;
if(!config.customTitle||typeof config.customTitle!=='string'||config.customTitle.length>32)config.customTitle='我的题库';
if(!kit.catalog.has(config.bank)&&!banks.sets.some(b=>b.id===config.bank)&&!(config.bank==='custom'&&custom.length))config.bank='math';
let toastID,focusReturn,dialog='',run=null,session=0,phase='home',lastTick=performance.now(),usedDeck=null;
const game=()=>games.find(g=>g.id===config.game);
const isPair=()=>config.game==='pair';
const hosted=()=>!isPair()&&config.control==='host';
const toTime=n=>n===0?'不限时':n+' 秒';
function snapshot(){
 const {bank,game,control,seconds}=config;
 if(bank==='incoming')return {bank:'custom',text:shared.text,title:shared.title,game,control,seconds};
 if(bank==='custom')return {bank,title:config.customTitle,text:config.custom,game,control,seconds};
 return {bank,game,control,seconds};
}
const bankName=()=>esc(kit.title(snapshot()));
function applyActivity(entry,render=true){
 const x=kit.clean(entry);
 shared=x.bank==='custom'?x:null;
 Object.assign(config,{bank:shared?'incoming':x.bank,game:x.game,control:x.control,seconds:x.seconds});
 if(render){if(!shared)save();home()}
}
const formatTime=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
function save(){try{localStorage.setItem(storeKey,JSON.stringify(config.bank==='incoming'?{...config,bank:custom.length?'custom':'math'}:config));return true}catch(e){return false}}
function note(msg){clearTimeout(toastID);toast.textContent=msg;toast.className='show';toastID=setTimeout(()=>toast.className='',2150)}
const pool={}, sounding=new Set();let ctx;
function unlock(){
 if(!config.sound||!window.AudioContext)return;
 try{
 if(!ctx){
   ctx=new AudioContext();
   for(const key of ['tap','hit','win']){
     const bin=atob(media[key].split(',')[1]);
     ctx.decodeAudioData(Uint8Array.from(bin,s=>s.charCodeAt(0)).buffer).then(b=>pool[key]=b).catch(()=>{});
   }
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }catch(e){}
}
function sound(key,rate=1){
 if(!config.sound||!ctx||!pool[key])return;
 const b=ctx.createBufferSource();b.buffer=pool[key];b.playbackRate.value=rate;
 const gain=ctx.createGain();gain.gain.value=key==='tap'?.48:.82;
 b.connect(gain);gain.connect(ctx.destination);sounding.add(b);b.onended=()=>sounding.delete(b);b.start();
}
document.addEventListener('pointerdown',unlock,{passive:true});
function audioBtn(){return round('sound',config.sound?'audio':'mute',config.sound?'关闭音效':'开启音效')}
function fullscreenBtn(){return round('full',document.fullscreenElement?'shrink':'full',document.fullscreenElement?'退出全屏':'全屏显示')}
function logo(){
 return '<div class="logo"><svg viewBox="0 0 70 64" class="brand" aria-hidden="true"><path d="M18 41 2 32l18-3L7 17l24 5" stroke="#143968" stroke-width="6" fill="white" stroke-linejoin="round"/><path d="m41 4 7 15 17 3-12 13 2 18-16-9-16 7 4-17-11-14 17-1z" stroke="white" stroke-width="10" fill="#ffc633" stroke-linejoin="round"/><path d="m41 4 7 15 17 3-12 13 2 18-16-9-16 7 4-17-11-14 17-1z" fill="#ffce22" stroke="#123a70" stroke-width="4" stroke-linejoin="round"/><path d="m41 13-4 10-11 1" stroke-linecap="round" stroke="#fff9ce" fill="none" stroke-width="4"/><path d="M37 28v4m8-4v4" stroke="#143462" stroke-linecap="round" stroke-width="4"/></svg>元气课堂</div>'
}
let lastSelection;
function refreshAddress(){
 const x=snapshot();
 if(!webRoot)return;
 const key=x.bank==='custom'?(config.bank==='incoming'?'incoming':'draft'):kit.codeFor(x);
 if(lastSelection&&lastSelection!==key){
   // Never place a teacher's new draft into the address bar.
   const href=x.bank==='custom'?webRoot:kit.urlFor(x);
   try{history.replaceState(null,'',href)}catch{}
   document.title=x.bank==='custom'?'元气课堂 · 大屏互动游戏':kit.title(x)+' · '+game().name+' | 元气课堂';
 }
 lastSelection=key;
}
let quest=null;
function leaveAdventure(){
 if(quest){quest.destroy();quest=null}
}
function adventure(){
 closeModal();leaveAdventure();
 if(phase==='desk')workspace.leave();
 phase='quest';session++;run=null;usedDeck=null;lastSelection=null;
 Stage.setup(config.game,'quest');
 screen.scrollTop=0;screen.innerHTML='<div id="quest"></div>';
 if(location.hash!=='#adventure'){
   try{history.pushState(null,'',webRoot+'#adventure')}catch{}
 }
 document.title='元气冒险 · 糖果森林 | 元气课堂';
 quest=QuestAdventure({mount:$('#quest'),initialGrade:workspace.grade(),esc,ico,sound,note,exit:desk,
   custom:config.custom?{title:config.customTitle,text:config.custom}:null,
   chrome:()=>'<div class="qa-chrome">'+audioBtn()+fullscreenBtn()+'</div>'});
}
function desk(){
 closeModal();leaveAdventure();
 if(!webRoot&&location.hash==='#adventure'){try{history.replaceState(null,'',location.pathname)}catch{}}
 phase='desk';session++;run=null;usedDeck=null;lastSelection=null;
 if(webRoot){try{history.replaceState(null,'',webRoot)}catch{}}
 document.title='元气课堂 · 教师工作台';
 Stage.setup(config.game,'desk');workspace.open()
}
function home(){
 leaveAdventure();
 if(phase==='desk'){workspace.leave();lastSelection='desk';screen.scrollTop=0}
 refreshAddress();
 closeModal();phase='home';session++;run=null;usedDeck=null;
 Stage.setup(config.game,'home');
 const g=game();
 screen.innerHTML='<header>'+btn('desk',logo()+'<span class="to-desk">工作台</span>','desk-return','返回教师工作台')+'<nav aria-label="选择游戏">'+games.map(it=>btn('game-'+it.id,ico(it.glyph)+it.short,'tab','切换到'+it.name,'aria-pressed="'+(it.id===config.game)+'"')).join('')+'</nav><div class="tools">'+round('help','help','玩法说明')+audioBtn()+fullscreenBtn()+'</div></header>'+
 '<div class="title-block"><div class="headline" aria-label="'+g.name+'"><b class="speed left"></b><i class="shine s1">✦</i><i class="shine s2">✦</i>'+
 Array.from(g.name,(ch,i)=>'<span data-ch="'+ch+'" class="letter c'+i+'">'+ch+'</span>').join('')+'<b class="speed right"></b></div>'+
 '<div class="sash"><span>'+g.rule+'</span></div></div>'+
 '<div class="lobby-action">'+btn('start',ico('play')+'开始比赛','start')+
 '<div class="options">'+btn('banks',ico('book')+'<span class="bank-title">'+bankName()+'</span>'+ico('chevron'),'opt','选择或编辑题库')+
 (isPair()?'<span class="opt">'+ico('users')+'全班合作</span>':btn('control',ico('users')+(hosted()?'老师判分':'同屏对战')+ico('chevron'),'opt','切换操作方式'))+
 btn('time',ico('clock')+toTime(config.seconds)+ico('chevron'),'opt','比赛时长')+'</div></div>'+
 '<div class="teacher-actions">'+btn('gallery',ico('gallery')+'活动广场','teacher-link')+btn('share',ico('share')+'分享同款','teacher-link')+'</div>';
}
function openModal(kind,title,html){
  if(!dialog)focusReturn=document.activeElement;
  dialog=kind;layer.hidden=false;screen.inert=true;
  layer.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="dialog-heading" class="modal '+kind+'"><div class="mhead"><h2 id="dialog-heading">'+title+'</h2>'+round('close','x','关闭')+'</div><div class="mbody">'+html+'</div></section>';
  layer.querySelector('.mhead button').focus({preventScroll:true});
}
function closeModal(){
  if(dialog&&phase==='desk')workspace.updateList();
  layer.hidden=true;layer.innerHTML='';dialog='';screen.inert=false;
  if(focusReturn?.isConnected)focusReturn.focus({preventScroll:true});focusReturn=null;
}
const row=(action,title,small,on,icon)=>btn(action,'<span class="badge">'+icon+'</span><span class="info"><b>'+title+'</b><small>'+small+'</small></span>'+(on?ico('tick'):''),'selectrow'+(on?' chosen':''),'','aria-pressed="'+on+'"');
function bankDialog(){
 const current=snapshot(), featured=kit.lesson(current)||config.bank==='incoming';
 openModal('banks','选择题库',(featured?'<div class="featured-bank"><b>'+bankName()+'</b><span>'+kit.readText(current).trim().split(/\r?\n/).length+' 题</span>'+btn('inspect',ico('eye')+'查看题目','flat')+'</div>':'')+'<div class="pickgrid">'+banks.sets.map((b,i)=>row('bank-'+b.id,b.name,b.note,config.bank===b.id,['＋','诗','Aa','？','字'][i])).join('')+
 row(custom.length?'bank-custom':'edit',esc(config.customTitle),custom.length?custom.length+' 道题 · 已导入':'粘贴或导入新题目',config.bank==='custom',ico('edit'))+'</div>'+
 '<div class="bank-foot">'+btn('gallery',ico('gallery')+'活动广场','flat wide')+btn('edit',ico('edit')+(custom.length?'编辑我的题库':'导入我的题库'),'flat wide')+'</div>');
}
const sample='太阳从哪边升起？|东方|南方|西方|北方|从地球上看，太阳东升西落。\n一周有几天？|7|5|6|8\n有几个季节？|四个|两个|三个|五个\n我国的首都是？|北京|上海|成都|南京\n三角形有几条边？|3|4|5|2\n小蝌蚪长大后可能变成？|青蛙|鲤鱼|小鸟|蝴蝶';
let editSource=null;
function editBank(source=null){
 editSource=source;
 const draft=source?kit.readText(source):config.custom;
 openModal('edit',source?'改编活动':'我的题库','<input id="draftName" aria-label="活动名称" placeholder="活动名称（选填）" maxlength="12" value="'+esc(source?kit.title(source).slice(0,12):config.customTitle==='我的题库'?'':config.customTitle)+'"><p>每行一题，用竖线分隔。也可以从 Excel 直接粘贴 5 或 6 列。</p><div class="template">题目 | 正确答案 | 干扰项一 | 干扰项二 | 干扰项三 | 解析（选填）</div>'+
 '<textarea id="importArea" aria-label="自定义题目" spellcheck="false" maxlength="50000" placeholder="'+esc(sample.split('\n').slice(0,2).join('\n'))+'">'+esc(draft)+'</textarea><div class="hint" id="errors" role="status"></div><div class="foot">'+(custom.length&&!source?btn('export','备份题库','soft'):'')+btn('sample','填入示例','soft')+btn('read','读入文件','soft')+'<input hidden id="localfile" type="file" accept=".txt,.tsv">'+btn('save','保存并使用','primary')+'</div>');
 $('#localfile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   if(file.size>180000)return note('文件过大，请选用 200 题以内的文本');
   try{const raw=await file.text();if($('#importArea')){$('#importArea').value=raw;validateDraft()}}catch(err){note('文件读取失败，请粘贴题目')}
 };
 $('#importArea').oninput=validateDraft;validateDraft();
}
function validateDraft(){
 const text=$('#importArea').value.trim().replace(/\t/g,'|'),res=banks.validate(text),el=$('#errors');
 el.classList.toggle('warn',!!text&&!!res.errors.length);
 el.textContent=!text?'最多 200 题 · 题干 24 字，选项 10 字，解析 64 字。仅保存在本机。':res.errors[0]||('已识别 '+res.items.length+' 题，保存后会替换原有自建题库。');
 return {text,...res};
}
function help(){
 const rules=isPair()?['选择一张题目卡，再找到对应的答案卡。也可以先从答案开始。','匹配成功的卡片会盖上星章。配错可以继续尝试，点同一张可以取消。','全班合作找齐所有配对。自建题库使用不同答案，最多展示 6 对。']:
 [game().rule+'。计时结束时，得分高的队伍获胜。','同屏对战时，两队各自作答。左侧可按 A S D F，右侧可按 J K L 和分号键。答错会短暂停留并显示正确答案。','老师判分时，两队先举牌。老师揭晓答案，再给一方或双方加分。误判可撤销。'];
 openModal('help',game().name+'怎么玩','<ol>'+rules.map(x=>'<li>'+x+'</li>').join('')+'</ol><p class="hint">空格键暂停或继续，切换到其他标签页时会自动暂停。'+(isPair()?'':'可在首页切换对战方式。')+'</p>'+btn('close','知道了','primary wide'));
}
function pause(){
 if(!run||phase!=='play')return;
 phase='pause';Stage.freeze(true);pauseControls()
}
function pauseControls(){
 openModal('pause','比赛暂停中','<p class="summary">'+game().name+' · '+bankName()+' · '+(config.seconds?formatTime(Math.ceil(run.left)):'不限时')+'</p>'+
 btn('resume',ico('play')+'继续比赛','primary wide')+
 '<div class="foot center">'+btn('restart',ico('restart')+'重新开始','soft')+btn('finish',ico('flag')+'提前结算','soft')+'</div>'+
 '<div class="foot center">'+(config.seconds?btn('extend',ico('plus')+'加时 30 秒','soft'):'')+btn('motion',Stage.calm()?'恢复动效':'减少动效','soft')+'</div>'+
 '<div class="foot center">'+btn('home',ico('home')+'游戏首页','flat')+btn('desk',ico('gallery')+'返回工作台','flat')+'</div>');
}
function resume(){if(phase!=='pause')return;closeModal();lastTick=performance.now();phase='play';Stage.freeze(false)}
function nextDeck(){
 const text=kit.readText(snapshot());
 const data=usedDeck?shuffle(usedDeck):text?shuffle(banks.validate(text).items):banks.make(config.bank,40);
 return data.map(item=>({...item,choices:shuffle(item.choices)}));
}
// Give the teams the same four-question sets, in offset order and with independent answer pads.
function secondDeck(deck){
 const out=[];
 for(let start=0;start<deck.length;start+=4){
   const group=deck.slice(start,start+4);
   const delta=Math.ceil(group.length/2);
   for(let j=0;j<group.length;j++){
     const item=group[(j+delta)%group.length], choices=shuffle(item.choices);
     if(choices.indexOf(item.a)===item.choices.indexOf(item.a))choices.push(choices.shift());
     out.push({...item,choices});
   }
 }
 return out;
}
function start(again=false,wrongOnly=false){
 if(!again&&!wrongOnly)workspace.remember(snapshot());
 const specific=wrongOnly&&run?[...run.misses.values()]:null;
 if(!again)usedDeck=specific;
 const list=nextDeck();
 if(!list.length){note('请先添加题目');return}
 closeModal();session++;phase='ready';
 run={id:session,elapsed:0,limit:config.seconds,left:config.seconds,deck:list,second:secondDeck(list),streak:[0,0],points:[0,0],totals:[0,0],misses:new Map(),errors:[],queue:[],index:[0,0],locks:[false,false],show:false,history:[],pairs:0,turns:0,chosen:null,matchLock:false,goal:config.game==='tug'?5:10,clock:0};
 if(isPair()){
   const pool=Array.from(new Map(list.map(x=>[x.a.normalize('NFKC').trim(),x])).values()).slice(0,6);
   run.cards=shuffle(pool.flatMap((q,i)=>[{q,side:0,i},{q,side:1,i}]));
   run.goal=pool.length;
 }
 Stage.setup(config.game,'play',run.goal);
 screen.innerHTML='<div class="count" aria-live="polite"></div>';
 let n=3;const id=session;
 const step=()=>{
   if(id!==session||phase!=='ready')return;
   if(n<1){live();return}
   sound('tap',1+.09*(3-n));
   $('.count').innerHTML='<strong>'+n--+'</strong><div>'+game().name+' · '+bankName()+'</div>'+btn('skip','跳过倒计时','skip');
   setTimeout(step,655);
 };
 step();
}
function live(fromUndo=false){
 if(phase!=='ready')return;
 phase='play';lastTick=performance.now();
 const scoreTag=i=>'<div class="score '+alias[i]+'"><span>'+names[i]+'</span><b id="p'+i+'">0</b></div>';
 const hud='<div class="hud"><div class="tools">'+round('pause','pause','暂停比赛')+audioBtn()+'</div>'+
 (isPair()?'<div class="pair-count">已配对 <b id="matched">0</b> / '+run.goal+'</div>':scoreTag(0))+
 '<div class="timer">'+ico('clock')+'<b id="timer">'+(config.seconds?formatTime(config.seconds):'00:00')+'</b></div>'+
 (isPair()?'<div class="pair-count">尝试 <b id="turns">0</b> 次</div>':scoreTag(1))+
 '<div class="tools right">'+fullscreenBtn()+'</div></div>';
 screen.innerHTML=hud+(isPair()?'<div id="match"></div>':hosted()?'<div id="host"></div>':'<div id="duel"><section id="side0" class="panel red"></section><section id="side1" class="panel blue"></section></div>');
 if(isPair())matchBoard();else if(hosted())hostBoard();else{panel(0);panel(1)}
 if(fromUndo)undo();
 if(document.hidden)pause();
}
function current(i=0){
 while(run.index[i]>=run.deck.length){
    const extra=nextDeck();run.deck.push(...extra);run.second.push(...secondDeck(extra));
 }
 return (i?run.second:run.deck)[run.index[i]];
}
function sizeClass(str){const len=Array.from(str.replace(/\s/g,'')).length;return len>16?' longer':len>10?' long':len>6?' mid':''}
function cardOptions(item,i,host=false){
 return '<div class="answers">'+item.choices.map((s,n)=>{
 const correct=s===item.a, cls='choice'+(s.length>7?' short':s.length>4?' small':'');
 const label='ABCD'[n], key=(i?'JKL;':'ASDF')[n];
 return host?'<div class="'+cls+(run.show&&correct?' ok':'')+'"><b>'+label+'</b><span>'+esc(s)+'</span></div>':
 btn('pick-'+i+'-'+n,'<b>'+key+'</b><span>'+esc(s)+'</span>',cls,'','data-answer="'+n+'"');
 }).join('')+'</div>';
}
function panel(i){
 const q=current(i), el=$('#side'+i);
 el.innerHTML='<div class="question'+sizeClass(q.q)+'">'+esc(q.q)+'</div>'+cardOptions(q,i);
}
function hostBoard(){
 const item=current();
 $('#host').innerHTML='<div class="host-card"><div class="question'+sizeClass(item.q)+'">'+esc(item.q)+'</div>'+cardOptions(item,0,true)+'</div><div class="grading">'+
 (run.show?['红狐队答对','都答对','蓝熊队答对','都没答对'].map((s,i)=>btn('grade-'+i,s,'grade '+['red','both','blue','none'][i])).join(''):
 btn('undo',ico('undo')+'撤销','soft','撤销上一次判分',run.history.length?'':'disabled')+btn('reveal',ico('eye')+'揭晓答案','primary')+
 btn('grade-4','跳过此题','soft'))+'</div>';
}
function matchBoard(){
 $('#match').innerHTML='<div class="pairguide">找出对应的<span>题目</span>和<em>答案</em></div><div class="grid pairs-'+run.goal+'">'+run.cards.map(({q,i,side},n)=>{
 const text=side?q.a:q.q;
 return btn('match-'+n,'<small>'+(side?'答':'题')+'</small><span>'+esc(text)+'</span>','tile '+(side?'answer':'prompt')+sizeClass(text),'','aria-pressed="false"');
 }).join('')+'</div>';
}
function later(ms,fn){run.queue.push({at:run.clock+ms,fn})}
function callout(side,cnt){
 const el=document.createElement('div');
 el.className='callout '+alias[side];
 el.innerHTML=(cnt>1?ico('star')+cnt+' 连对！':'+1');
 screen.appendChild(el);
 setTimeout(()=>el.remove(),740);
}
function updateScores(which){
 for(let i=0;i<2;i++){
  const el=$('#p'+i);
  if(!el)continue;el.textContent=run.points[i];
  if(which.includes(i)){
   el.classList.remove('bounce');void el.offsetWidth;el.classList.add('bounce');
   Stage.score(run.points,i);callout(i,run.streak[i]);
  }
 }
 if(!which.length)Stage.score(run.points);
}
function winCheck(){
 const [a,b]=run.points;
 const ended=config.game==='tug'?Math.abs(a-b)>=run.goal:Math.max(a,b)>=run.goal;
 if(ended)settle('goal');return ended;
}
function mistake(q){run.misses.set(q.q,q);run.errors.push(q)}
function pick(i,n){
 if(phase!=='play'||hosted()||isPair()||run.locks[i])return;
 const q=current(i), box=$('#side'+i),buttons=box.querySelectorAll('.choice');
 run.locks[i]=true;
 const good=q.choices[n]===q.a;
 run.totals[i]++;
 for(const b of buttons)b.disabled=true;
 buttons[q.choices.indexOf(q.a)].classList.add('ok');
 if(!good){run.streak[i]=0;buttons[n].classList.add('bad');mistake(q);sound('tap',.58)}
 else{
   run.streak[i]++;run.points[i]++;sound('hit',(i===0?1:1.09)+Math.min(4,run.streak[i])*.04);updateScores([i]);
   if(winCheck())return;
 }
 later(good?470:1470,()=>{run.index[i]++;run.locks[i]=false;panel(i)});
}
function grade(k){
 if(phase!=='play'||!hosted()||((k===4)===run.show))return;
 const q=current();
 run.history.push({shown:run.show,points:[...run.points],totals:[...run.totals],err:run.errors.length});
 const earned=[];
 if(k!==4){
   for(let i=0;i<2;i++){
     run.totals[i]++;
     if(k===1||k===i*2){run.points[i]++;earned.push(i)}
   }
   if(k!==1)mistake(q);
   sound(earned.length?'hit':'tap',earned.length?1:.6);
 }
 run.index[0]++;run.show=false;updateScores(earned);
 if(!winCheck())hostBoard();
}
function undo(){
 if(!hosted()||!run?.history.length||phase!=='play')return;
 const prev=run.history.pop();run.points=prev.points;run.totals=prev.totals;
 run.errors.length=prev.err;run.misses=new Map(run.errors.map(q=>[q.q,q]));
 run.index[0]--;run.show=prev.shown;updateScores([]);hostBoard();
}
function match(n){
 if(phase!=='play'||!isPair()||run.matchLock)return;
 const tiles=document.querySelectorAll('.tile'),a=tiles[n];
 if(!a||a.disabled)return;
 const first=run.chosen;
 a.setAttribute('aria-pressed',String(first!==n));
 if(n===first){run.chosen=null;return}
 if(first===null){run.chosen=n;sound('tap');return}
 const b=tiles[first];run.chosen=null;run.turns++;$('#turns').textContent=run.turns;
 if(run.cards[first].i===run.cards[n].i){
   run.pairs++;$('#matched').textContent=run.pairs;
   sound('hit',1+run.pairs*.046);
   for(const item of [a,b]){
     item.disabled=true;item.classList.add('found');
     item.setAttribute('aria-label','已配对');
     const r=item.getBoundingClientRect();
     Stage.burst(r.x+r.width/2,r.y+r.height/2,12,-1,'star');
     item.innerHTML=ico('star');
   }
   if(run.pairs===run.goal)settle('goal');
 }else{
   run.matchLock=true;mistake(run.cards[first].q);mistake(run.cards[n].q);sound('tap',.55);
   for(const tile of [a,b])tile.classList.add('miss');
   later(620,()=>{for(const tile of [a,b]){tile.classList.remove('miss');tile.setAttribute('aria-pressed','false')}run.matchLock=false});
 }
}
function settle(why){
 if(!run||!['play','pause'].includes(phase))return;
 closeModal();phase='ending';Stage.freeze(false);run.queue=[];run.reason=why;
 const id=session;
 const [a,b]=run.points;
 run.winner=isPair()?(run.pairs===run.goal?null:-1):a===b?null:a>b?0:1;
 if(isPair()&&run.pairs<run.goal){
   document.querySelectorAll('.tile:not(.found)').forEach(e=>{
     const k=Number(e.dataset.do.split('-')[1]),q=run.cards[k].q;
     run.misses.set(q.q,q);
   });
 }
 if(why==='goal')Stage.burst(innerWidth*.5,innerHeight*.37,58);
 setTimeout(()=>{if(id===session)result()},why==='goal'?880:150);
}
function result(){
 phase='result';
 const i=run.winner;
 Stage.setup(config.game,'result',run.goal,i);
 const success=!isPair()||run.pairs===run.goal;
 if(success){sound('win');Stage.burst(innerWidth*.2,innerHeight*.62,88);Stage.burst(innerWidth*.8,innerHeight*.62,88)}
 const title=isPair()?(success?'配对成功！':'再接再厉！'):i===null?'势均力敌！':names[i]+'获胜！';
 const score=isPair()?'<div class="record"><b>'+run.pairs+' / '+run.goal+'</b> 完成配对 · 尝试 '+run.turns+' 次</div>':
 '<div class="finalscore">'+[0,1].map(j=>'<div class="'+alias[j]+'">'+names[j]+'<b>'+run.points[j]+'</b><small>答对 '+run.points[j]+' / '+run.totals[j]+' 题</small></div>').join('<span>VS</span>')+'</div>';
 screen.innerHTML='<div class="results">'+ico('crown')+'<h1>'+title+'</h1><div class="summary">'+game().name+' · '+bankName()+' · 用时 '+Math.ceil(run.elapsed)+' 秒</div>'+score+
 (run.misses.size?btn('review',ico('book')+'回顾题目（'+run.misses.size+'）','flat wide'):'')+
 '<div class="foot center">'+btn('home',ico('home')+'首页','soft')+btn('again',ico('restart')+'再来一局','primary')+'</div>'+
 '<div class="result-more">'+btn('desk',ico('gallery')+'工作台','takeback')+btn('share',ico('share')+'分享同款','takeback')+(hosted()&&run.reason==='goal'?btn('takeback',ico('undo')+'撤销最后一次判分','takeback'):'')+'</div></div>';
}
function review(){
 openModal('review','一起回顾 · '+run.misses.size+' 题','<div class="records">'+[...run.misses.values()].map((q,n)=>'<div class="rec"><b>'+(n+1)+'. '+esc(q.q)+'</b><strong>'+esc(q.a)+'</strong>'+(q.explain?'<p>'+esc(q.explain)+'</p>':'')+'</div>').join('')+'</div>'+btn('retry',ico('restart')+'只练这些题','primary wide'));
}
function tick(now){
 if(phase==='play'){
   const ms=Math.max(0,now-lastTick);
   run.clock+=ms;run.elapsed=config.seconds?Math.min(run.limit,run.clock/1000):run.clock/1000;run.left=Math.max(0,run.limit-run.elapsed);
   const term=config.seconds?Math.ceil(run.left):Math.floor(run.elapsed);
   if(term!==run.lastSecond){
     const timer=$('#timer');timer.textContent=formatTime(term);timer.parentElement.classList.toggle('urgent',!!config.seconds&&term<=10);run.lastSecond=term;
   }
   if(config.seconds&&run.left<=0)settle('time');
   else{
     const due=run.queue.filter(q=>q.at<=run.clock);
     run.queue=run.queue.filter(q=>q.at>run.clock);
     for(const q of due)q.fn();
   }
 }
 lastTick=now;requestAnimationFrame(tick);
}
const teacher=TeacherUI({$,btn,esc,ico,openModal,closeModal,note,gameName:id=>games.find(g=>g.id===id).name,toTime,snapshot,applyActivity,editBank,start});
const workspace=Workbench({screen,btn,ico,esc,logo,fullscreenBtn,audioBtn,openModal,closeModal,gameName:id=>games.find(g=>g.id===id).name,note,teacher,applyActivity,start,snapshot});
function command(act){
 const [k,v,n]=act.split('-');
 if(phase==='ending')return;
 if(k==='pick')return pick(+v,+n);
 if(k==='match')return match(+v);
 if(k==='grade')return grade(+v);
 if(!['sound','skip'].includes(k))sound('tap',1.1);
 if(k==='desk')return desk();
 if(k==='adventure')return adventure();
 if(phase==='desk'&&workspace.command(act))return;
 if(phase!=='quest'&&teacher.command(act))return;
 switch(k){
   case 'game':config.game=v;save();home();break;
   case 'banks':bankDialog();break;
   case 'bank':config.bank=v;save();home();break;
   case 'edit':editBank();break;
   case 'sample':{
     if($('#importArea').value.trim()&&!confirm('用示例替换编辑框里的内容？保存前不会更改题库。'))return;
     $('#importArea').value=sample;validateDraft();break;
   }
   case 'export':{
     const blob=new Blob([config.custom],{type:'text/plain;charset=utf-8'});
     const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='元气课堂-我的题库.txt';a.click();
     setTimeout(()=>URL.revokeObjectURL(a.href),10000);break;
   }
   case 'read':$('#localfile').click();break;
   case 'save':{
     const {text,items,errors}=validateDraft();if(errors.length){$('#errors').textContent=errors[0];$('#errors').classList.add('warn');return}
     if(text.length>50000){note('题库过长，请拆分导入');return}
     if(custom.length && config.custom!==text && !confirm('这将替换本机的自编题库。已收藏的活动会保留，确认保存吗？'))return;
     if(editSource){config.game=editSource.game;config.seconds=editSource.seconds;config.control=editSource.control}
     config.customTitle=$('#draftName').value.trim()||'我的题库';
     config.custom=text;config.bank='custom';custom=items;const saved=save();home();note(saved?'已保存 '+items.length+' 道题':'浏览器限制，题目仅在本次打开时生效');break;
   }
   case 'control':openModal('control','答题方式',row('how-touch','同屏对战','两位代表同时在屏幕两侧答题，自动判分。',!hosted(),ico('users'))+row('how-host','老师判分','大家先亮答案，老师揭晓后手动计分。',hosted(),ico('flag')));break;
   case 'how':config.control=v;save();home();break;
   case 'time':openModal('time','比赛时长',[60,90,120,0].map((d,i)=>row('duration-'+d,toTime(d),['快速热身','课堂练习','小组比赛','到达目标或老师提前结算'][i],config.seconds===d,ico('clock'))).join(''));break;
   case 'duration':config.seconds=+v;save();home();break;
   case 'help':help();break;
   case 'sound':config.sound=!config.sound;save();if(config.sound){unlock();sound('tap')}else if(ctx){for(const node of sounding)node.stop();ctx.suspend().catch(()=>{})}$('[data-do=sound]').outerHTML=audioBtn();break;
   case 'full':try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();p.catch(()=>note('请在浏览器菜单里选择全屏'))}catch(e){note('请在浏览器菜单里选择全屏')}break;
   case 'start':start();break;
   case 'again':case 'restart':start(true);break;
   case 'retry':start(false,true);break;
   case 'skip':live();break;
   case 'home':home();break;
   case 'close':if(phase==='pause')resume();else closeModal();break;
   case 'pause':pause();break;
   case 'extend':
     if(phase==='pause'&&config.seconds){run.limit+=30;run.left+=30;run.lastSecond=null;pauseControls();note('本局已加时 30 秒')}break;
   case 'motion':if(phase==='pause'){Stage.calm(!Stage.calm());pauseControls()}break;
   case 'resume':resume();break;
   case 'reveal':run.show=true;hostBoard();break;
   case 'undo':undo();break;
   case 'takeback':
     if(phase==='result'&&hosted()&&run.reason==='goal'&&run.history.length){
        Stage.setup(config.game,'play',run.goal);run.lastSecond=null;phase='ready';live(true);
     }break;
   case 'finish':settle('manual');break;
   case 'review':review();break;
 }
}
app.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');
 if(e.pointerType==='touch'&&b?.dataset.do.startsWith('pick-'))return;
 if(b&&!b.disabled&&!b.closest('[inert]'))command(b.dataset.do);
 else if(e.target===layer&&dialog!=='edit')command('close');
});
// Touch presses on independent answer pads must not cancel one another.
app.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-do^="pick-"]');
 if(e.pointerType==='touch'&&b&&!b.disabled&&!dialog){e.preventDefault();command(b.dataset.do)}
});
document.addEventListener('keydown',e=>{
 if(window.ClassTools.active)return;
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
 unlock();
 if(phase==='quest')return;
 if(e.key==='Escape'){
   if(dialog)command('close');else if(phase==='play')pause();else if(phase==='ready')home();return;
 }
 if(dialog&&e.key==='Tab'){
    const focusable=Array.from(layer.querySelectorAll('button:not([disabled]),textarea,input:not([hidden]),select,a[href]')).filter(el=>el.getClientRects().length),i=focusable.indexOf(document.activeElement);
    if(e.shiftKey&&i<=0){e.preventDefault();focusable[focusable.length-1].focus()}
    else if(!e.shiftKey&&i===focusable.length-1){e.preventDefault();focusable[0].focus()}
    return;
 }
 if(dialog&&phase!=='pause')return;
 if(e.code==='Space'&&(phase==='play'||phase==='pause')){
   e.preventDefault();phase==='play'?pause():resume();return
 }
 if(phase==='play'&&!isPair()&&!hosted()){
   const pos=['KeyA','KeyS','KeyD','KeyF','KeyJ','KeyK','KeyL','Semicolon'].indexOf(e.code);
   if(pos>=0){e.preventDefault();pick(Math.floor(pos/4),pos%4)}
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play')pause()});
document.addEventListener('fullscreenchange',()=>{const b=$('[data-do=full]');if(b)b.outerHTML=fullscreenBtn()});
function visit(){
 if(location.hash==='#adventure')return adventure();
 try{
   lastSelection=null;
   const activity=kit.incoming();
   if(activity)applyActivity(activity,false);
   if(!activity&&!['#game','#gallery'].includes(location.hash))return desk();
   home();
   if(location.hash==='#gallery')teacher.command('gallery');
 }catch{
   desk();note('活动链接不完整，请核对活动码或重新获取课件');
 }
}
visit();requestAnimationFrame(tick);
addEventListener('hashchange',()=>{if(phase==='quest'||location.hash.startsWith('#q=')||['#adventure','#gallery','#game','#desk'].includes(location.hash))visit()});
})();