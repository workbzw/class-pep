/* The adventure is a single screen in the existing workbench, including in offline files. */
function QuestAdventure(options){
  'use strict';
  const {mount,initialGrade,esc,ico,sound,note,exit,custom,chrome}=options;
  const B=QuestBook, book=B.open(initialGrade);
  let team=book.team, stage=B.next(team), initial=null, battle=null;
  let view,root,page,panel,previousFocus,disposed=false;
  const $=selector=>mount.querySelector(selector);
  const art=id=>'url("'+new URL(media[id],document.baseURI).href+'")';
  mount.style.setProperty('--qa-forest',art('forest'));
  const btn=(id,content,cls='',label='')=>`<button type="button" data-qa="${id}" class="${cls}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${content}</button>`;
  const actor=(kind,cls='')=>`<canvas class="qa-actor ${cls}" data-actor="${kind}" aria-hidden="true"></canvas>`;
  function draw(canvas,kind){
    const size=320;
    canvas.width=canvas.height=size;
    drawQuestActor(canvas.getContext('2d'),kind,size/2,size/2,size*.88);
  }
  function paint(parent){
    for(const el of parent.querySelectorAll('[data-actor]'))draw(el,Number(el.dataset.actor));
  }
  function save(){
    const ok=book.save();
    mount.classList.toggle('qa-unsaved',!ok);
    if(!ok)note('未能保存进度，请在班级菜单导出备份');
  }
  const points=()=>team.stars.reduce((sum,n)=>sum+n,0);
  const shards=()=>team.cleared.filter(i=>i!==7).length;
  const stars=n=>[1,2,3].map(i=>`<span class="${i<=n?'lit':''}">${ico('star')}</span>`).join('');
  function change(screen){
    view?.destroy();view=null;panel=null;
    mount.innerHTML='<div class="qa-view"></div>';root=mount.firstElementChild;
    page=screen;
    return root;
  }
  function start(config){
    battle=config;
    view=QuestBattle({root:change('battle'),stage,items:config.items,mode:config.mode,seconds:config.seconds,
      pet:team.pet,calm:Stage.calm(),esc,sound,chrome,onCalm:on=>Stage.calm(on),onExit:prepare,onFinish:result});
  }
  function prepare(){
    battle=null;
    view=QuestPrep({root:change('prepare'),stage,team,initial,custom,favorites:Activities.saved(),esc,sound,chrome,
      draw,onBack:map,onStart:config=>{initial=config;start(config)}});
  }
  function select(s){
    stage=s;
    for(const el of root.querySelectorAll('.qa-node')){
      el.setAttribute('aria-pressed',String(el.dataset.qa==='stage-'+stage.id));
    }
    const done=team.cleared.includes(stage.id);
    $('.qa-mission').innerHTML=`
      <div class="qa-portrait">${actor(stage.enemy)}</div>
      <div class="qa-brief">
        <div><span class="qa-tag">${stage.type} · 第 ${stage.id} 关</span><b>${stage.title}</b>${done?'<span class="qa-stars">'+stars(team.stars[stage.id-1])+'</span>':''}</div>
        <p>${stage.desc}</p>
      </div>
      ${btn('prepare',ico('play')+(done?'再次挑战':'进入挑战'),'qa-gold')}`;
    paint($('.qa-mission'));
    center();
  }
  function center(){
    if(page!=='map')return;
    const track=$('.qa-scroll'),point=$('.qa-node[aria-pressed=true]');
    const clipped=track.scrollWidth>track.clientWidth;
    if(clipped)track.scrollLeft=point.offsetLeft-track.clientWidth/2;
    $('[data-qa=prev]').hidden=!clipped||stage.id===1;
    $('[data-qa=forward]').hidden=!clipped||stage.id===7;
  }
  function map(){
    change('map');
    const target=B.next(team);
    root.innerHTML=`
      <div class="qa-scroll">
        <div class="qa-land">
          ${B.stages.map(s=>{
            const done=team.cleared.includes(s.id);
            const current=!done&&target===s;
            const hero=current?`<span class="qa-team">${actor(4)}${actor(5)}</span>`:'';
            const crown=s.id===7?`<span class="qa-crown">${ico('crown')}</span>`:'';
            return `<button data-qa="stage-${s.id}" style="left:${s.x}%;top:${s.y}%" class="qa-node ${s.id===7?'qa-boss':''} ${done?'is-clear':''} ${current?'is-next':''}" aria-label="第 ${s.id} 关 ${s.title}${done?' 已通关':current?' 推荐':''}">
              ${hero}<span class="qa-stone">${s.id}${done?'<i>'+ico('tick')+'</i>':crown}</span><span class="qa-sign">${s.title}</span></button>`;
          }).join('')}
        </div>
      </div>
      <div class="qa-top">
        <div class="qa-left">
          ${btn('exit',ico('home'),'round','返回教师工作台')}
          ${btn('classes',ico('users')+'<b>'+esc(team.name)+'</b>'+ico('chevron'),'qa-pill qa-class','班级与存档')}
        </div>
        ${btn('story','<small>元气冒险　·　第一章</small><strong>糖果森林</strong>'+ico('book'),'qa-banner','冒险故事与玩法')}
        <div class="qa-right">
          ${btn('story',ico('flag')+'<b>'+team.cleared.length+' / 7</b>','qa-pill qa-score','章节进度与玩法')}
          ${chrome()}
        </div>
      </div>
      ${btn('prev',ico('chevron'),'round qa-pan','上一关')+btn('forward',ico('chevron'),'round qa-pan','下一关')}
      <div class="qa-bottom">
        ${btn('camp',`<span>${actor(B.pets.find(p=>p.id===team.pet)?.kind??4)}</span>班级营地`,'qa-camp')}
        <div class="qa-mission" aria-live="polite"></div>
      </div>`;
    $('.qa-land').style.backgroundImage=art('candyMap');
    paint(root);
    select(stage);
  }
  function close(){
    if(!panel)return;
    panel.remove();panel=null;root.inert=false;
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  }
  function modal(title,html,cls=''){
    if(!panel){
      previousFocus=document.activeElement;
      root.inert=true;panel=document.createElement('div');panel.className='qa-dim';
      mount.append(panel);
    }
    panel.innerHTML=`<section role="dialog" aria-modal="true" aria-label="${esc(title)}" class="qa-window ${cls}">
      <div class="qa-heading"><h2>${esc(title)}</h2>${btn('close',ico('x'),'round','关闭')}</div>
      <div class="qa-body">${html}</div></section>`;
    paint(panel);
    (panel.querySelector('input[type=text]')||panel.querySelector('button')).focus({preventScroll:true});
  }
  function story(){
    modal('元气号的航行日记',`
      <div class="qa-tale">${actor(4)}<div><b>第一章 · 糖果森林</b>
      <p>一场浓雾打碎了元气号的第一颗水晶，飞船落在糖果森林。全班都是船员，快和红狐元元、蓝熊气气一起寻找六块碎片，唤醒布丁大王！</p></div></div>
      <div class="qa-counts"><span>水晶碎片<b>${shards()} / 6</b></span><span>布丁大王<b>${team.cleared.includes(7)?'已苏醒':'沉睡中'}</b></span><span>星星<b>${points()} / 21</b></span></div>
      <div class="qa-lines">
        <p><b>选关备课</b>　点击地图任意一关，进入挑战，挑选符合教学进度的题目。可重复挑战，每关保留最高星级。</p>
        <p><b>全班合击</b>　全班举牌由老师判分，或请两位代表同屏作答。攒满四格能量后全班一起答题，答对发动合击。</p>
        <p><b>建设营地</b>　通关得一星，正确率达到 75% 得两星，全对得三星。通过 3 关和 7 关后营地升级。第 1、7 关各藏着一位伙伴。</p>
      </div>
      <div class="qa-actions">${btn('close','回到地图','qa-blue')}</div>`);
  }
  function camp(){
    const level=B.camp(team);
    modal('班级营地',`
      <div class="qa-vista"><span>${B.camps[level]} · ${team.cleared.length===7?'已建成':'再过 '+((level?7:3)-team.cleared.length)+' 关升级'}</span></div>
      <div class="qa-counts"><span>共同挑战<b>${team.rounds} 次</b></span><span>累计答对<b>${team.correct} 题</b></span><span>收集星星<b>${points()} / 21</b></span></div>
      <div class="qa-pets">
        ${B.pets.map(p=>{
          const has=team.cleared.includes(p.unlock),active=team.pet===p.id;
          return `<button data-qa="pet-${p.id}" aria-pressed="${active}" ${has?'':'disabled'}>${actor(p.kind)}
            <span><b>${p.name}</b><small>${has?p.hint:'通过第 '+p.unlock+' 关解锁'}</small></span>
            ${has?'<i>'+(active?'已出战':'出战')+'</i>':''}</button>`;
        }).join('')}
      </div>
      <div class="qa-actions">${btn('review',ico('book')+'错题本 · '+team.wrong.length,'qa-soft')}
        ${btn('classes',ico('users')+'班级与存档','qa-soft')+btn(page==='map'?'close':'map','回到地图','qa-blue')}</div>`,'qa-base');
    $('.qa-vista').style.backgroundImage=art('camp');
    $('.qa-vista').style.backgroundPosition='center '+level*50+'%';
  }
  function classes(){
    modal('班级与存档',`
      <div class="qa-roster">${book.teams.map((t,i)=>btn('switch-'+i,
        ico('users')+'<b>'+esc(t.name)+'</b><span>'+B.grades[t.grade]+'年级 · '+t.cleared.length+' / 7 关</span>'+(t===team?ico('tick'):''),
        t===team?'current':'')).join('')}</div>
      <div class="qa-actions">
        ${btn('add',ico('plus')+'新建班级','qa-blue')+btn('rename',ico('edit')+'修改当前班','qa-soft')}
        ${btn('delete','删除当前班','qa-text')}
      </div>
      <div class="qa-files"><p>${mount.classList.contains('qa-unsaved')?'当前未能写入浏览器，请先导出备份，再刷新页面。':'进度只保存在当前浏览器。换电脑或清理缓存前，请导出备份。'}文件包含当前班级、成绩和最近 20 道错题，导入会新建副本。请勿填写学生个人信息。</p>
      <div class="qa-actions">${btn('export',ico('download')+'导出当前班','qa-soft')+btn('import','导入存档','qa-soft')}</div>
      <input type="file" accept=".json,application/json" hidden></div>`);
    $('input[type=file]').onchange=async e=>{
      const input=e.target,file=input.files[0];
      if(!file)return;
      try{
        if(file.size>512*1024)throw Error();
        const data=B.restore(await file.text());
        if(disposed||!input.isConnected)return;
        const name=data.name;
        for(let i=1;book.teams.some(t=>t.name===data.name);i++)data.name=name.slice(0,12)+'·副本'+i;
        book.teams.push(data);
        switchTo(book.teams.length-1);
      }catch{
        if(input.isConnected){input.value='';note('无法读取，请使用元气冒险导出的 JSON 存档')}
      }
    };
  }
  function edit(isNew){
    modal(isNew?'新建班级':'修改当前班',`
      <form class="qa-form">
        <label>班级昵称<input type="text" required maxlength="20" autocomplete="off" placeholder="例如 三年级二班" value="${isNew?'':esc(team.name)}"></label>
        <label>选题默认年级<select>${B.grades.slice(1).map((g,i)=>`<option value="${i+1}" ${team.grade===i+1?'selected':''}>${g}年级</option>`).join('')}</select></label>
        <p>用班级昵称区分存档，无需输入学生姓名。</p>
        <div class="qa-actions">${btn('classes','返回','qa-soft')}<button type="submit" class="qa-blue">保存班级</button></div>
      </form>`);
    $('.qa-form').onsubmit=e=>{
      e.preventDefault();
      const name=$('.qa-form input').value.trim(), grade=Number($('.qa-form select').value);
      if(!name)return note('请填写班级昵称');
      if(book.teams.some(t=>t.name===name&&(isNew||t!==team)))return note('这个班级昵称已使用');
      if(isNew)book.teams.push(B.create(grade,name));
      else Object.assign(team,{name,grade});
      switchTo(isNew?book.teams.length-1:book.teams.indexOf(team));
    };
  }
  function switchTo(index){
    book.select(index);team=book.team;initial=null;battle=null;
    stage=B.next(team);save();map();
  }
  function review(list=team.wrong){
    modal('错题本',`
      <p>${list===team.wrong?'保留本班最近 20 道错题，掌握后可手动移除。':'以下是本次错题，班级错题本保留最近 20 道。'}${list.length?'重练不限时，计入第 '+stage.id+' 关成绩。':''}</p>
      <div class="qa-errors">${list.length?list.map((x,i)=>`<div>
        <b>${i+1}. ${esc(x.q)}</b><strong>${esc(x.a)}</strong><p>${esc(x.why)}</p>
        ${list===team.wrong?btn('remove-'+i,'已掌握','qa-text'):''}</div>`).join(''):'<p>还没有错题。</p>'}</div>
      <div class="qa-actions">${btn('close','返回','qa-soft')+(list.length?btn('practice',ico('restart')+'只练这些题','qa-blue'):'')}</div>`);
    const retry=$('[data-qa=practice]');
    if(retry)retry.onclick=()=>{
      const config={items:list.slice(),title:'错题再练',mode:initial?.mode||'host',seconds:0};
      start(config);
    };
  }
  function result(data){
    const reward=B.settle(team,stage,data);
    save();
    const {won,correct,answered,wrong,skills,reason}=data;
    const {stars:count,complete,pet,upgrade,first}=reward;
    const headline=complete?'糖果森林通关！':won?'挑战成功！':reason==='time'?'时间到！':'本次挑战结束';
    const summary=complete?'森林水晶重新点亮，元气号带着全班从天空学校起航！':
      won?stage.ending:'一起讲讲刚才的解题思路，准备好了再来一次。';
    const bonuses=[];
    if(first&&stage.id!==7)bonuses.push('水晶碎片 '+shards()+' / 6');
    if(pet)bonuses.push('新伙伴 · '+pet.name);
    if(upgrade)bonuses.push('建成'+B.camps[B.camp(team)]);
    change('result');
    root.innerHTML=`<div class="qa-end"><div class="qa-prize">
      <div class="qa-trio">${actor(4)}${won?'<div class="qa-stars">'+stars(count)+'</div>':''}${actor(5)}</div>
      <div class="qa-caption">${esc(team.name)} · 第 ${stage.id} 关 · ${stage.title}</div>
      <h2>${headline}</h2><p>${summary}</p>
      <div class="qa-counts"><span>本次答对<b>${correct} / ${answered}</b></span>
      <span>班级通关<b>${team.cleared.length} / 7</b></span><span>收集星星<b>${points()} / 21</b></span></div>
      ${bonuses.length?'<div class="qa-bonus">'+bonuses.map(b=>'<span>'+b+'</span>').join('')+'</div>':''}
      ${skills.length?'<p class="qa-skills">本场技能　'+skills.map(esc).join(' · ')+'</p>':''}
      <div class="qa-actions">
        ${btn('map',ico('flag')+'地图','qa-soft')}
        ${wrong.length?btn('missed','回顾错题 · '+wrong.length,'qa-soft'):''}
        ${btn('prepare','重新选题','qa-soft')}
        ${won?(team.cleared.length===7?btn('camp','查看营地','qa-gold'):btn('next',ico('play')+'下一关','qa-gold')):btn('retry',ico('restart')+'再来一次','qa-gold')}
      </div>
    </div></div>`;
    paint(root);
    const missed=$('[data-qa=missed]');
    if(missed)missed.onclick=()=>review(wrong);
  }
  function click(e){
    if(e.target===panel)return close();
    const el=e.target.closest('[data-qa]');
    if(!el||el.disabled||el.closest('[inert]'))return;
    const [action,value]=el.dataset.qa.split('-');
    sound('tap');
    switch(action){
      case 'exit':return exit();
      case 'prev':return select(B.stages[stage.id-2]);
      case 'forward':return select(B.stages[stage.id]);
      case 'stage':return select(B.stages[+value-1]);
      case 'prepare':return prepare();
      case 'next':stage=B.next(team);return prepare();
      case 'map':stage=B.next(team);return map();
      case 'retry':return start(battle);
      case 'story':return story();
      case 'close':return close();
      case 'camp':return camp();
      case 'review':return review();
      case 'remove':team.wrong.splice(+value,1);save();return review();
      case 'pet':
        team.pet=team.pet===value?'':value;save();
        if(page==='map'){
          const canvas=$('.qa-camp canvas');
          draw(canvas,B.pets.find(p=>p.id===team.pet)?.kind??4);
        }
        return camp();
      case 'classes':return classes();
      case 'add':return edit(true);
      case 'rename':return edit(false);
      case 'switch':return switchTo(+value);
      case 'delete':return modal('删除班级',`<p>确定删除「${esc(team.name)}」的全部进度和错题吗？删除后无法撤销。</p><div class="qa-actions">${btn('classes','取消','qa-soft')+btn('confirm','确认删除','qa-danger')}</div>`);
      case 'confirm':
        book.teams.splice(book.teams.indexOf(team),1);
        if(!book.teams.length)book.teams.push(B.create(initialGrade));
        return switchTo(0);
      case 'import':return $('input[type=file]').click();
      case 'export':return Activities.download(B.backup(team),'元气冒险-'+team.name+'.json','application/json');
    }
  }
  function key(e){
    if(e.isComposing||e.repeat||page==='battle')return;
    if(e.key==='Escape'){
      if(panel)close();else if(page==='map')exit();else map();
    }else if(panel&&e.key==='Tab'){
      const nodes=panel.querySelectorAll('button:not(:disabled),input:not([hidden]),select');
      const first=nodes[0],last=nodes[nodes.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  }
  mount.addEventListener('click',click);document.addEventListener('keydown',key);
  window.addEventListener('resize',center);
  map();save();
  return {destroy(){
    disposed=true;view?.destroy();window.removeEventListener('resize',center);
    document.removeEventListener('keydown',key);mount.removeEventListener('click',click);
  }};
}
