// The dialog owns its whole session. Nothing in the roster is written to storage.
(() => {
  'use strict';
  const kinds={names:'随机点名',timer:'课堂倒计时',wheel:'幸运转盘'};
  const glyphs={
    names:'<rect x="2" y="4" width="20" height="16" rx="4"/><circle cx="9" cy="10" r="2"/><path d="M5.5 16c1-3 6-3 7 0M15 10h3m-3 4h2"/>',
    timer:'<circle cx="12" cy="14" r="8.5"/><path d="M12 14l3-4M9 2h6m-3 0v3m7 3 2-2"/>',
    wheel:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 9V3m0 12v6m2.6-10.5 5.5-3.3m-10.7 6.3-5.5 3.3m10.7-3.3 5.5 3.3M9.4 10.5 3.9 7.2"/>',
    close:'<path d="M6 6l12 12m0-12L6 18"/>',
    shuffle:'<path d="M3 6h2c5 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1.5 4.5-3.5M14 9c1-2 2.5-3 4-3h3m-3-3 3 3-3 3"/>',
    reset:'<path d="M4 11a8.5 8.5 0 1 1 2 7M4 5v6h6"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
    board:'<rect x="2" y="4" width="20" height="14" rx="3"/><path d="M12 18v4m-5 0h10M16 4v14"/>',
    play:'<path d="M7 4q0-1 1-.5l13 8q1 .5 0 1l-13 8q-1 .5-1-.5Z" fill="currentColor"/>',
    pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    star:'<path d="M12 2.5l3 6.2 6.9 1-5 4.8 1.2 6.9-6.1-3.3-6.1 3.3 1.2-6.9-5-4.8 6.9-1Z" fill="currentColor"/>',
    tools:'<path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13q10 4 20 0M12 13v4"/><rect x="2" y="8" width="20" height="13" rx="4"/>'
  };
  const icon=id=>'<svg class="ct-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+glyphs[id]+'</svg>';
  const button=(id,label,cls='',attr='')=>'<button type="button" data-tool="'+id+'" class="'+cls+'" '+attr+'>'+label+'</button>';
  const esc=txt=>String(txt).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pick=n=>Math.floor(Math.random()*n);
  const defaults=['第一组','第二组','第三组','第四组','第五组','第六组'];
  const presets=[30,60,120,180,300,600];
  const pad=n=>String(n).padStart(2,'0');
  const split=text=>text.split(/[\r\n,，、;；\t]+/).map(x=>x.trim()).filter(Boolean);
  const duplicate=list=>new Set(list.map(x=>x.normalize('NFKC').replace(/\s+/g,' '))).size!==list.length;
  const length=x=>Array.from(x).length;
  let session=null;

  function open(kind='names'){
    if(!Object.prototype.hasOwnProperty.call(kinds,kind))kind='names';
    if(session){session.switchTo(kind);return}
    const launcher=document.activeElement;
    const dialog=document.createElement('dialog');
    dialog.id='class-tools';
    dialog.setAttribute('aria-label','课堂工具箱');
    dialog.setAttribute('aria-modal','true');
    dialog.innerHTML='<div class="ct-bar">'+
      '<div class="ct-brand"><i>'+icon('tools')+'</i>课堂工具箱</div>'+
      '<div class="ct-tabs" role="group" aria-label="切换课堂工具">'+
        Object.keys(kinds).map(k=>button(k,icon(k)+kinds[k])).join('')+
      '</div><div class="ct-window">'+button('board',icon('board')+'<span>收起设置</span>','ct-collapse','aria-expanded="true" aria-controls="ct-options"')+
      button('close',icon('close')+'<span>关闭</span>','ct-close','aria-label="关闭工具箱"')+'</div></div>'+
      '<div class="ct-body"></div>';
    const $=selector=>dialog.querySelector(selector);
    const field=id=>$('[data-tool="'+id+'"]');
    const write=(selector,s)=>{const el=$(selector);if(el.textContent!==s)el.textContent=s};
    const focus=el=>el?.focus({preventScroll:true});
    const state={
      names:{mode:'number',count:'40',text:'',history:[],pool:[]},
      timer:{total:180000,left:180000,end:0},
      wheel:{text:defaults.join('\n'),items:defaults.slice(),result:-1,rotation:0}
    };
    let current,frame=0,busy=false;
    function cancel(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;
      busy=false;
      const t=state.timer;
      if(t.end){
        t.left=Math.max(0,t.end-Date.now());
        t.end=0;
      }
    }
    function close(){
      if(session?.close!==close)return;
      cancel();
      session=null;
      dialog.removeEventListener('click',click);
      dialog.removeEventListener('keydown',keys);
      dialog.removeEventListener('input',input);
      dialog.removeEventListener('cancel',close);
      dialog.removeEventListener('close',close);
      if(dialog.open&&dialog.close)dialog.close();
      dialog.remove();
      if(launcher?.isConnected)focus(launcher);
    }
    function setBoard(only){
      dialog.classList.toggle('ct-board-only',only);
      const label=only?'显示设置':'收起设置';
      field('board').setAttribute('aria-expanded',String(!only));
      field('board').setAttribute('aria-label',label);
      write('.ct-collapse span',label);
      dialog.scrollTop=0;
    }
    function switchTo(k){
      if(current===k)return;
      cancel();
      current=k;
      setBoard(false);
      dialog.dataset.kind=k;
      for(const id of Object.keys(kinds))field(id).setAttribute('aria-pressed',String(k===id));
      const [stage,controls,settings]={names:namesView,timer:timerView,wheel:wheelView}[k]();
      $('.ct-body').innerHTML='<div class="ct-board">'+
        '<div class="ct-stage">'+stage+'</div>'+
        '<div class="ct-actions">'+controls+'</div></div>'+
        '<div id="ct-options" class="ct-settings">'+settings+'<div class="ct-error" role="alert"></div></div>';
      ({names:renderNames,timer:renderTimer,wheel:renderWheel})[k]();
      dialog.scrollTop=0;
      focus(field('go').disabled?field(k):field('go'));
    }
    function error(message=''){
      write('.ct-error',message);
      field('board').disabled=!!message;
      field('go').disabled=!!message||busy;
      return !!message;
    }
    function primary(){return button('go','','ct-go')}
    function setPrimary(label,glyph){
      const b=field('go');
      if(b.textContent!==label)b.innerHTML=icon(glyph)+label;
    }
    function lock(on){
      busy=on;
      dialog.querySelectorAll('.ct-body button,.ct-body input,.ct-body textarea').forEach(el=>{el.disabled=on});
      $('.ct-stage').setAttribute('aria-busy',String(on));
    }
    function motion(duration,paint,finish){
      lock(true);
      const start=performance.now();
      function step(now){
        const p=reduced()?1:Math.min(1,Math.max(0,(now-start)/duration));
        paint(p);
        if(p<1)frame=requestAnimationFrame(step);
        else{
          frame=0;
          lock(false);
          finish();
          focus(field('go'));
        }
      }
      step(start);
    }
    function celebrate(){
      if(reduced())return;
      const el=$('.ct-stage');
      if(el.getAnimations)for(const a of el.getAnimations())a.cancel();
      if(!el.animate)return;
      el.animate([{transform:'scale(.985)'},{transform:'scale(1.012)'},{transform:'scale(1)'}],{duration:380,easing:'ease-out'});
    }
    // Names are drawn without replacement within one round.
    function namesView(){
      const n=state.names;
      const number=n.mode==='number';
      const stage='<div class="ct-ticket">'+
        '<i class="ct-spark">'+icon('star')+'</i><i class="ct-spark">'+icon('star')+'</i>'+
        '<div class="ct-card"><span class="ct-label"></span><div class="ct-picked" role="status"></div>'+
        '<div class="ct-sub"></div></div></div>';
      const controls=primary()+button('reset',icon('reset')+'重置','ct-secondary');
      const panel='<h2>点名方式</h2><div class="ct-mode">'+
        button('number','按学号','','aria-pressed="'+number+'"')+
        button('list','自定义名单','','aria-pressed="'+!number+'"')+'</div>'+
        (number?'<label class="ct-row" for="ct-count">班级人数 <small>1–100 人</small></label>'+
          '<div class="ct-stepper">'+button('minus',icon('minus'),'','aria-label="减少人数"')+
          '<input id="ct-count" inputmode="numeric" autocomplete="off" maxlength="3" value="'+esc(n.count)+'">'+
          button('plus',icon('plus'),'','aria-label="增加人数"')+'</div>':
          '<label class="ct-row" for="ct-list">每行一位同学 <small>最多 100 人</small></label>'+
          '<textarea id="ct-list" spellcheck="false" autocomplete="off" autocorrect="off" placeholder="可粘贴一列姓名或代号">'+esc(n.text)+'</textarea>'+
          '<div class="ct-privacy">'+icon('lock')+'名单仅在本次使用，关闭工具箱即清空</div>')+
        '<div class="ct-rule"></div><div class="ct-row">本轮已点 <small id="ct-counted"></small></div>'+
        '<div class="ct-meter"><i></i></div><div class="ct-history"></div>';
      return [stage,controls,panel];
    }
    function nameCard(text,show=true){
      const card=$('.ct-picked');
      card.classList.toggle('ct-empty',!show);
      card.style.setProperty('--ct-length',Math.max(2.5,length(text)));
      card.textContent=text;
    }
    function renderNames(){
      const n=state.names,byNumber=n.mode==='number';
      let message='';
      if(byNumber){
        n.count=$('#ct-count').value;
        const count=Number(n.count);
        if(!/^\d{1,3}$/.test(n.count)||count<1||count>100)message='请填写 1 至 100 之间的整数';
        n.pool=message?[]:Array.from({length:count},(_,i)=>pad(i+1)+'号');
        field('minus').disabled=count<=1;
        field('plus').disabled=count>=100;
      }else{
        n.text=$('#ct-list').value;
        n.pool=split(n.text);
        if(!n.pool.length)message='请先输入名单';
        else if(n.pool.length>100)message='名单最多可填 100 人';
        else if(n.pool.some(s=>length(s)>12))message='每个名字或代号最多 12 个字';
        else if(duplicate(n.pool))message='有重复名字，请给同名同学加上不同代号';
      }
      error(message);
      const total=n.pool.length,used=n.history.length,done=used&&used===total;
      write('.ct-label',used?'请这位同学回答':'下一位同学');
      nameCard(used?n.history[used-1]:'?',!!used);
      write('.ct-sub',done?'本轮已全部点到':message?'等待名单':'还有 '+(total-used)+' 人 · 本轮不重复');
      setPrimary(done?'开启新一轮':used?'再抽一位':'开始点名','shuffle');
      field('reset').disabled=!used;
      write('#ct-counted',used+' / '+total+' 人');
      $('.ct-meter i').style.width=(total?used/total*100:0)+'%';
      $('.ct-history').innerHTML=used?n.history.slice().reverse().map(s=>'<span>'+esc(s)+'</span>').join(''):'<small>点名后，名单会显示在这里</small>';
    }
    function drawName(){
      const n=state.names;
      const pool=n.history.length===n.pool.length?n.pool:n.pool.filter(s=>!n.history.includes(s));
      if(!pool.length)return;
      const final=pool[pick(pool.length)];
      write('.ct-label','正在抽取');
      write('.ct-sub','本轮不重复');
      $('.ct-picked').setAttribute('aria-live','off');
      setPrimary('抽取中','shuffle');
      let last=-1;
      motion(1150,p=>{
        const index=Math.floor(15*(1-Math.pow(1-p,1.8)));
        if(index!==last){nameCard(pool[pick(pool.length)]);last=index}
      },()=>{
        if(n.history.length===n.pool.length)n.history=[];
        n.history.push(final);
        $('.ct-picked').setAttribute('aria-live','polite');
        renderNames();
        celebrate();
      });
    }

    // Countdown uses an absolute deadline so it survives main-thread stalls.
    function timerView(){
      const stage='<div class="ct-dial">'+
        '<svg viewBox="0 0 400 400" aria-hidden="true">'+
        '<circle cx="200" cy="200" r="184" stroke="#e9f0fe" stroke-width="23" fill="none"/>'+
        '<circle class="ct-arc" cx="200" cy="200" r="184" stroke="currentColor" stroke-linecap="round" stroke-width="23" fill="none" pathLength="100" stroke-dasharray="100" transform="rotate(-90 200 200)"/>'+
        Array.from({length:60},(_,i)=>'<path d="M200 34v'+(i%5?5:11)+'" stroke="#c3d5f2" stroke-width="'+(i%5?2:4)+'" stroke-linecap="round" transform="rotate('+i*6+' 200 200)"/>').join('')+
        '</svg><div class="ct-clock"><span role="status"></span><b role="timer"></b><small></small></div></div>';
      const controls=primary()+button('reset',icon('reset')+'重置','ct-secondary');
      const panel='<h2>常用时长</h2><div class="ct-presets">'+presets.map(t=>button('seconds-'+t,t<60?t+' 秒':(t/60)+' 分钟')).join('')+'</div>'+
        '<div class="ct-rule"></div><div class="ct-row">自定时长 <small>最长 99 分 59 秒</small></div>'+
        '<div class="ct-fields">'+['分','秒'].map((s,i)=>'<label><input aria-label="'+(i?'秒数':'分钟数')+'" id="ct-part'+i+'" inputmode="numeric" autocomplete="off" maxlength="2">'+s+'</label>').join('<b>:</b>')+'</div>'+
        button('extra',icon('plus')+'加 30 秒','ct-more')+
        '<p class="ct-note">切换工具时自动暂停，关闭工具箱后结束计时。</p>';
      return [stage,controls,panel];
    }
    function updateTime(){
      const t=state.timer;
      const sec=Math.ceil(t.left/1000);
      const status=t.left===0?'done':t.end?'running':t.total===t.left?'ready':'paused';
      const dial=$('.ct-dial');
      if(dial.dataset.status!==status)dial.dataset.status=status;
      dial.classList.toggle('ct-urgent',t.left<=10000&&status==='running');
      write('.ct-clock span',({running:'计时中',paused:'已暂停',done:'时间到！',ready:'准备开始'})[status]);
      write('.ct-clock b',pad(Math.floor(sec/60))+':'+pad(sec%60));
      write('.ct-clock small',status==='done'?'请停笔，准备分享':status==='running'?'剩余时间':'分　 /　 秒');
      $('.ct-arc').setAttribute('stroke-dashoffset',String(status==='done'?0:100*(1-t.left/t.total)));
    }
    function renderTimer(sync=true){
      const t=state.timer;
      const running=!!t.end;
      if(sync){
        $('#ct-part0').value=pad(Math.floor(t.total/60000));
        $('#ct-part1').value=pad((t.total/1000)%60);
        error();
      }
      for(const sec of presets){
        const b=field('seconds-'+sec);
        b.setAttribute('aria-pressed',String(t.total===sec*1000));
        b.disabled=running;
      }
      $('#ct-part0').disabled=running;
      $('#ct-part1').disabled=running;
      field('extra').disabled=t.left>0&&t.total>5969000;
      setPrimary(running?'暂停':!t.left?'再计一次':t.left===t.total?'开始计时':'继续计时',running?'pause':'play');
      updateTime();
    }
    function setTime(ms,sync=true){
      cancel();
      state.timer={total:ms,left:ms,end:0};
      renderTimer(sync);
    }
    function tick(){
      const t=state.timer;
      t.left=Math.max(0,t.end-Date.now());
      if(!t.left){
        frame=0;
        t.end=0;
        renderTimer();
        celebrate();
        return;
      }
      updateTime();
      frame=requestAnimationFrame(tick);
    }
    function toggleTimer(){
      const t=state.timer;
      if(t.end)cancel();
      else{
        if(!t.left)t.left=t.total;
        t.end=Date.now()+t.left;
        tick();
      }
      renderTimer();
    }
    function timeInput(){
      const parts=[$('#ct-part0').value,$('#ct-part1').value];
      const [m,s]=parts.map(Number);
      const ms=(m*60+s)*1000;
      if(error(parts.some(x=>!/^\d{0,2}$/.test(x))||!ms||s>=60?'请输入有效时长，秒数为 0 至 59':'')){
        field('extra').disabled=true;
        return;
      }
      setTime(ms,false);
    }

    // The pointer is at twelve o'clock. Sector 0 is centred on that axis.
    function wheelView(){
      const w=state.wheel;
      const stage='<div class="ct-wheel-wrap"><div class="ct-disc">'+
        '<svg viewBox="-250 -250 500 500" aria-hidden="true" class="ct-wheel"></svg>'+
        '<svg viewBox="0 0 60 72" class="ct-pointer" aria-hidden="true"><path d="M8 34A24 24 0 1 1 52 34L30 68Z" stroke="white" fill="#ff6655" stroke-width="6" stroke-linejoin="round"/><circle cx="30" cy="25" r="9" fill="white"/></svg>'+
        button('spin',icon('star'),'ct-hub','aria-label="转动转盘"')+'</div>'+
        '<div class="ct-result" role="status"></div></div>';
      const panel='<div class="ct-row"><h2>转盘选项</h2><small id="ct-pieces"></small></div>'+
        '<label class="ct-help" for="ct-items">每行一项，可填 2–12 项，每项最多 8 字</label>'+
        '<textarea autocomplete="off" autocorrect="off" spellcheck="false" id="ct-items" placeholder="第一组&#10;第二组">'+esc(w.text)+'</textarea>'+
        '<div class="ct-templates">'+button('groups','分组')+button('jobs','班级任务')+button('choices','字母选项')+'</div>';
      return [stage,primary(),panel];
    }
    const fills=['#cfe6ff','#ffeab0','#b6f2e5','#e7d9ff','#ffd3d2','#bfedff'];
    function wheelSVG(items){
      const n=items.length,half=Math.PI/n;
      const x=220*Math.sin(half),y=-220*Math.cos(half);
      const dots=Array.from({length:36},(_,i)=>'<circle transform="rotate('+i*10+')" cy="-235" r="5.2" fill="'+(i%2?'#fff':'#ffdf66')+'"/>').join('');
      return '<circle r="247" fill="#417cf1"/>'+dots+
        items.map((item,i)=>{
          const a=i*360/n;
          const target=length(item)>4?Math.ceil(length(item)/2):length(item);
          const chars=Array.from(item);
          const lines=[chars.slice(0,target).join(''),chars.slice(target).join('')].filter(Boolean);
          // Fit each upright label inside the sector's inscribed circle, even mid-spin.
          const room=Math.min(132,266*Math.sin(half));
          const size=Math.min(40,Math.floor(room/Math.hypot(target,lines.length*1.13)));
          return '<g transform="rotate('+a+')">'+
            '<path fill="'+fills[i===n-1&&i%6===0?3:i%6]+'" stroke="white" stroke-width="3" d="M0 0 L'+(-x)+' '+y+' A220 220 0 0 1 '+x+' '+y+'Z"/>'+
            '<text class="ct-wlabel" fill="#132f5b" font-weight="800" font-size="'+size+'" text-anchor="middle" transform="rotate('+(-a)+' 0 -145)">'+
            lines.map((txt,j)=>'<tspan x="0" y="'+(-145+size*(.35+1.13*(j-(lines.length-1)/2)))+'">'+esc(txt)+'</tspan>').join('')+
            '</text></g>';
        }).join('');
    }
    function turn(degrees){
      $('.ct-wheel').style.transform='rotate('+degrees+'deg)';
      // Keep every label upright, including the final one below the pointer.
      const labels=dialog.querySelectorAll('.ct-wlabel');
      labels.forEach((el,i)=>el.setAttribute('transform','rotate('+(-degrees-i*360/labels.length)+' 0 -145)'));
    }
    function renderWheel(){
      const w=state.wheel;
      w.text=$('#ct-items').value;
      const items=split(w.text);
      let message='';
      if(items.length<2||items.length>12)message='请填写 2 至 12 个选项';
      else if(items.some(s=>length(s)>8))message='每个选项最多 8 个字';
      else if(duplicate(items))message='有重复的选项，请换成不同的内容';
      write('#ct-pieces',items.length+' 项');
      setPrimary('开始转动','wheel');
      field('spin').disabled=error(message);
      $('.ct-disc').classList.toggle('ct-invalid',!!message);
      if(!message)w.items=items;
      $('.ct-wheel').innerHTML=wheelSVG(w.items);
      turn(w.rotation);
      write('.ct-result',message?'请检查选项':w.result<0?'每项机会相同':'抽中「'+w.items[w.result]+'」');
    }
    function spin(){
      const w=state.wheel;
      const index=pick(w.items.length);
      const angle=360/w.items.length;
      const target=(360-angle*index)%360;
      const delta=5*360+(target-w.rotation+360)%360;
      write('.ct-result','转动中…');
      setPrimary('转动中','wheel');
      motion(3400,p=>{
        // A brief acceleration followed by smooth deceleration to the chosen centre.
        const f=1-Math.pow(1-p,4)*(1+4*p);
        turn(w.rotation+delta*f);
      },()=>{
        w.rotation=target;
        w.result=index;
        turn(target);
        write('.ct-result','抽中「'+w.items[index]+'」');
        setPrimary('再转一次','wheel');
        celebrate();
      });
    }

    function click(event){
      const b=event.target.closest('button[data-tool]');
      if(!b||b.disabled)return;
      const id=b.dataset.tool;
      if(id==='close')return close();
      if(id==='board')return setBoard(!dialog.classList.contains('ct-board-only'));
      if(Object.prototype.hasOwnProperty.call(kinds,id))return switchTo(id);
      if(busy)return;
      if(id==='go'||id==='spin')return ({names:drawName,timer:toggleTimer,wheel:spin})[current]();
      if(current==='names'){
        const n=state.names;
        if(id==='number'||id==='list'){
          if(n.mode===id)return;
          n.mode=id;
          n.history=[];
          current=null;
          switchTo('names');
          focus(id==='list'?$('#ct-list'):field(id));
          return;
        }
        if(id==='plus'||id==='minus'){
          $('#ct-count').value=Math.max(1,Math.min(100,(Number(n.count)||0)+(id==='plus'?1:-1)));
        }
        n.history=[];
        renderNames();
      }else if(current==='timer'){
        const t=state.timer;
        if(id.startsWith('seconds-'))setTime(Number(id.slice(8))*1000);
        else if(id==='reset')setTime(t.total);
        else if(id==='extra'){
          if(!t.left)return setTime(30000);
          t.total+=30000;
          t.left+=30000;
          if(t.end)t.end+=30000;
          renderTimer();
        }
      }else{
        const samples={groups:defaults,jobs:['领读','擦黑板','分发练习','收作业','整理书架','浇花'],choices:['A','B','C','D']};
        if(!samples[id])return;
        $('#ct-items').value=samples[id].join('\n');
        input();
      }
    }
    function input(){
      if(current==='names'){state.names.history=[];renderNames()}
      else if(current==='timer')timeInput();
      else{state.wheel.result=-1;state.wheel.rotation=0;renderWheel()}
    }
    function keys(e){
      e.stopPropagation();
      if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return;
      if(e.key==='Escape'){e.preventDefault();close();return}
      if(e.target.tagName==='TEXTAREA')return;
      if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();if(!e.repeat)field('go').click()}
      if(e.code==='Space'&&!e.target.matches('button,input')){e.preventDefault();if(!e.repeat)field('go').click()}
    }
    session={switchTo,close};
    dialog.addEventListener('click',click);
    dialog.addEventListener('input',input);
    dialog.addEventListener('keydown',keys);
    dialog.addEventListener('cancel',close);
    dialog.addEventListener('close',close);
    document.body.appendChild(dialog);
    if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
    switchTo(kind);
  }
  window.ClassTools={open,close(){session?.close()},get active(){return !!session}};
})();
