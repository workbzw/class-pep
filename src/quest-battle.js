/* One battle lives only as long as its screen. The caller owns the saved campaign. */
function QuestBattle(options) {
  'use strict';
  const {root,stage,items,mode,seconds,pet,sound,esc,onExit,onFinish,onCalm,chrome} = options;
  let {calm} = options;

  const icons = {
    flag:'<path d="M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0" />',
    pause:'<path d="M8 6v12m8-12v12" stroke-width="4.8"/>',
    clock:'<circle cx="12" cy="13" r="8.5"/><path d="M10 2h4m-2 7v5l3 1m3-9 2-2"/>',
    heart:'<path d="M12 21 3.7 13C-2 6.6 6.8-1 12 6.2 17.2-1 26 6.6 20.3 13Z" fill="#ff5d71" stroke="#ffecee"/><path d="M6 9q0-2 2-2" stroke="white"/>',
    bolt:'<path d="M13 2h6l-5 8h6L8 22l2-9H4l5-11Z" fill="#ffe65d" stroke="#fff9cd"/>',
    eye:'<path d="M2 12Q12-4 22 12 12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    skip:'<path d="M5 5l10 7L5 19zm14 0v14"/>',
    check:'<path stroke-width="3.5" d="m4 12 5 5 11-11"/>',
    retry:'<path d="M4 4v6h6M4 10a8 8 0 1 1 1 7"/>',
    play:'<path d="M6 4v16l13-8Z" fill="currentColor"/>',
    add:'<path d="M12 4v16M4 12h16"/>'
  };
  const icon = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg>`;
  const full = 4;
  const skills = new Set();
  const wrong = new Set();
  const keys = ['KeyA','KeyS','KeyD','KeyF','KeyJ','KeyK','KeyL','Semicolon'];
  let hp = stage.hp, streak = 0, correct = 0, answered = 0, round = 0;
  let charge = pet === 'bud' ? 1 : 0, water = pet === 'drop', rage = false;
  let deck = [], cards, shared, special, revealed;
  let paused = false, destroyed = false, remaining = seconds * 1000, last = performance.now();
  let transition = null, frame, shownTime, savedFocus;
  if (charge) skills.add('萌芽助力');

  root.innerHTML = `
    <div class="qb-battle${calm?' qb-calm':''}">
      <div class="qb-field">
        <div class="qb-scene" aria-hidden="true"></div>
        <div class="qb-hud">
          <div class="qb-stage">
            <div>${icon('flag')}第 ${stage.id} 关<span>${esc(stage.title)}</span></div>
            <div class="qb-stats"></div>
          </div>
          <div class="qb-enemy">
            <div class="qb-name">${stage.enemy===3?'<span class="qb-phase">首领</span>':''}${esc(stage.name)}</div>
            <div class="qb-track">${icon('heart')}<div class="qb-hp" role="meter" aria-label="剩余体力" aria-valuemax="${stage.hp}" aria-valuemin="0"><i></i></div><span class="qb-value"></span></div>
          </div>
          <div class="qb-tools">
            <div class="qb-time" role="timer">${icon('clock')}<span></span></div>
            <button class="round" data-qb="pause" aria-label="暂停" title="暂停 (Esc)">${icon('pause')}</button>
            ${chrome()}
          </div>
        </div>
        <div class="qb-announcement" role="status"></div>
        <div class="qb-charge"></div>
      </div>
      <div class="qb-desk"></div>
    </div>
    <div class="qb-shade" hidden>
      <div class="qb-modal" role="dialog" aria-modal="true" aria-label="冒险暂停">
        <div class="qb-title">冒险暂停</div>
        <div class="qb-summary"></div>
        <button class="qb-btn qb-primary" data-qb="resume">${icon('play')}继续挑战</button>
        <div class="qb-settings">
          ${seconds ? `<button class="qb-btn" data-qb="extend">${icon('add')}加时 30 秒</button>` : ''}
          <button class="qb-btn" data-qb="calm"></button>
        </div>
        <div class="qb-shortcuts"></div>
        <div class="qb-settings">
          <button data-qb="exit">返回选题</button>
          <button data-qb="finish">提前结算</button>
        </div>
      </div>
    </div>`;

  const $ = selector => root.querySelector(selector);
  const screen = $('.qb-battle'), desk = $('.qb-desk'), shade = $('.qb-shade');
  const scene = QuestScene($('.qb-scene'), {enemy:stage.enemy,calm});

  function shuffled(list) {
    const out = list.slice();
    for (let i = out.length-1; i>0; --i) {
      const j = Math.floor(Math.random()*(i+1));
      [out[i],out[j]] = [out[j],out[i]];
    }
    return out;
  }

  function draw(avoid) {
    if (!deck.length) {
      deck = shuffled(items);
      if (deck.length>1 && deck[deck.length-1] === avoid) deck.unshift(deck.pop());
    }
    const item = deck.pop();
    return {item,opts:shuffled(item.opts || item.choices),picked:null};
  }

  function timeString() {
    if (!seconds) return '不限时';
    const s = Math.ceil(remaining/1000);
    return Math.floor(s/60) + ':' + String(s%60).padStart(2,'0');
  }

  function clock() {
    const s = Math.ceil(remaining/1000);
    if (s === shownTime) return;
    shownTime = s;
    $('.qb-time span').textContent = timeString();
    $('.qb-time').classList.toggle('qb-urgent', !!seconds && s<=15);
  }

  function update() {
    $('.qb-stats').innerHTML = '答对 ' + correct + ' 题' + (streak>1 ? `<span>${streak} 连击</span>` : '');
    $('.qb-hp').setAttribute('aria-valuenow',hp);
    $('.qb-hp i').style.transform = 'scaleX(' + (hp/stage.hp) + ')';
    $('.qb-value').textContent = hp + ' / ' + stage.hp;
    if (rage) $('.qb-phase').textContent = '二阶段';
    const filled = charge === full;
    const cells = Array.from({length:full},(_,i)=>`<i class="${i<charge?'qb-lit':''}"></i>`).join('');
    const meter = $('.qb-charge');
    meter.classList.toggle('qb-ready',filled);
    meter.innerHTML = `${icon('bolt')}${filled?'全班合击':rage?'能量翻倍':'合击能量'}<span>${cells}</span><b>${charge}/${full}</b>`;
  }

  function choice(card,side,i) {
    const value = card.opts[i], locked = shared ? revealed : card.picked !== null;
    const good = locked && String(value) === String(card.item.a);
    const bad = locked && !good && card.picked === i;
    const label = shared ? 'ABCD'[i] : 'ASDFJKL;'[side*4+i];
    const tag = shared ? 'div' : 'button';
    const attrs = shared ? '' : `data-qb="pick" data-side="${side}" data-index="${i}" ${locked?'disabled':''}`;
    const badge = good || bad
      ? `<span role="img" aria-label="${good?'正确答案':'需要再练'}">${icon(good?'check':'retry')}</span>`
      : `<span>${label}</span>`;
    return `<${tag} class="qb-choice${good?' qb-correct':bad?' qb-retry':''}" ${attrs}>
      ${badge}<strong>${esc(value)}</strong></${tag}>`;
  }

  function panel(card,side) {
    const waiting = !shared && card.picked !== null && !transition;
    const {q,why,explain} = card.item;
    const title = shared ? (special?'全班合击题':'全班作答') : (side?'蓝熊队':'红狐队');
    const note = shared && revealed && (why || explain);
    return `<div class="qb-card ${shared?'qb-class':side?'qb-blue':'qb-red'}">
      <div class="qb-caption">
        <span>${title}</span>
        <b>${waiting?'等伙伴作答':special?'答对释放大招':'第 '+round+' 轮'}</b>
      </div>
      <div class="qb-question"><strong>${esc(q)}</strong></div>
      <div class="qb-options">${card.opts.map((_,i)=>choice(card,side,i)).join('')}</div>
      ${note?`<div class="qb-why">${esc(note)}</div>`:''}
    </div>`;
  }

  function display() {
    const skip = `<button class="qb-skip" data-qb="skip" title="跳过本轮 (N)">${icon('skip')}跳过</button>`;
    const grade = `<button class="qb-btn" data-qb="wrong" title="需要再练 (←)">${icon('retry')}再练练</button>
      <button class="qb-btn qb-right" data-qb="right" title="全班答对 (→)">${icon('check')}${special?'答对，放大招':'答对了'}</button>`;
    const reveal = `<button class="qb-btn qb-primary" data-qb="reveal" title="揭晓答案 (空格)">${icon('eye')}揭晓答案</button>`;
    desk.className = 'qb-desk ' + (shared?'qb-host':'qb-pair') + (special?' qb-special':'');
    desk.innerHTML = cards.map(panel).join('') + `<div class="qb-actions">${shared?(revealed?grade:reveal):''}${skip}</div>`;
    if (transition) for (const b of desk.querySelectorAll('button')) b.disabled = true;
    fitText();
  }

  // Chinese, English and math prompts share the same panels. Keep short text large.
  function fitText() {
    for (const el of desk.querySelectorAll('.qb-question strong,.qb-choice strong,.qb-why')) {
      el.style.fontSize = '';
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (size>11 && (el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)) {
        size = Math.max(11,Math.floor(size*.9));
        el.style.fontSize = size+'px';
      }
    }
  }

  function nextRound() {
    const previous = cards?.[cards.length-1]?.item;
    ++round;
    special = charge === full;
    shared = mode === 'host' || special;
    revealed = false;
    cards = [draw(previous)];
    if (!shared) cards.push(draw(cards[0].item));
    $('.qb-announcement').textContent = '';
    display();
  }

  function record(card,right) {
    ++answered;
    if (right) ++correct;
    else {
      // The class review log keeps the most recently missed questions.
      wrong.delete(card.item);
      wrong.add(card.item);
    }
    card.right = right;
  }

  function pick(side,index) {
    if (shared) return;
    const card = cards[side];
    if (!card || card.picked !== null || !Number.isInteger(index) || index<0 || index>=card.opts.length) return;
    card.picked = index;
    record(card,String(card.opts[index]) === String(card.item.a));
    if (cards.every(c=>c.picked !== null)) resolve();
    else {
      sound('tap');
      // Keep the other player's live pointer target in place on multi-touch boards.
      desk.querySelectorAll('.qb-card')[side].outerHTML = panel(card,side);
      fitText();
    }
  }

  function after(ms,run) {
    transition = {ms,run};
  }

  function announce(text) {
    const el = $('.qb-announcement');
    el.textContent = text;
  }

  function resolve() {
    const hits = cards.filter(c=>c.right).length;
    const missed = cards.some(c=>c.right === false);
    const bonus = water && missed && !special;
    if (bonus) {
      water = false;
      skills.add('水滴守护');
    }
    const side = special || hits===2 ? 2 : shared ? ((round-1)%2) : cards[0].right ? 0 : 1;
    streak = missed ? 0 : streak + hits;
    const attack = !hits ? [bonus?'guard':'miss',0,'']
      : special ? ['ultimate',400,'元气冲击波']
      : hits===2 ? ['combo',240,'双星合击']
      : streak && streak%3===0 ? ['crit',150,'星光暴击']
      : ['hit',100,side?'闪电球':'烈焰飞弹'];
    const [action,power,skill] = attack;
    if (skill) skills.add(skill);
    const damage = Math.min(hp,power);
    hp -= damage;
    charge = special ? (hits?0:full) : Math.min(full,charge + hits*(rage?2:1) + Number(bonus));
    const second = stage.enemy===3 && !rage && hp>0 && hp<=stage.hp/2;
    update();
    scene.action(action,hits?side:2,damage);
    announce([skill,bonus && '水滴守护 +1'].filter(Boolean).join(' · ') || '一起再试试');
    sound(hits?'hit':'tap',special? .78 : hits===2 ? 1.15 : 1);
    after(special&&hits?1100:850,()=>{
      if (!hp) {
        scene.action('win',2);
        sound('win');
        announce('净化成功！');
        after(1000,()=>finish('win'));
      } else if (second) {
        rage = true;
        scene.action('rage',2);
        announce('第二阶段 · 能量翻倍');
        update();
        after(1250,nextRound);
      } else nextRound();
    });
    display();
  }

  function updateMenu() {
    $('.qb-summary').textContent = '答对 ' + correct + ' / ' + answered + ' 题　' + timeString();
    const toggle = $('[data-qb="calm"]');
    toggle.textContent = calm ? '减弱特效 · 开' : '减弱特效 · 关';
    toggle.setAttribute('aria-pressed',String(calm));
    $('.qb-shortcuts').textContent = (shared?'空格揭晓　← 再练练　→ 答对':'左侧 A S D F　右侧 J K L ；') + '　N 跳过';
  }

  function pause() {
    if (destroyed || paused || !hp) return;
    paused = true;
    savedFocus = document.activeElement;
    scene.pause(true);
    screen.inert = true;
    updateMenu();
    shade.hidden = false;
    $('[data-qb="resume"]').focus();
  }

  function resume() {
    paused = false;
    last = performance.now();
    scene.pause(false);
    shade.hidden = true;
    screen.inert = false;
    if (screen.contains(savedFocus)) savedFocus.focus();
  }

  function handle(command,button) {
    if (destroyed || !hp) return;
    if (paused) {
      if (command==='resume') resume();
      else if (command==='finish') finish('manual');
      else if (command==='exit') {
        destroy();
        onExit();
      } else if (command==='calm') {
        calm = !calm;
        scene.setCalm(calm);
        screen.classList.toggle('qb-calm',calm);
        onCalm(calm);
        updateMenu();
      } else if (command==='extend' && seconds) {
        remaining += 30000;
        updateMenu();
        clock();
        sound('tap');
      }
      return;
    }
    if (command==='pause') return pause();
    if (transition) return;
    if (command==='pick') return pick(Number(button.dataset.side),Number(button.dataset.index));
    if (command==='skip') {
      if (!shared && cards.some(c=>c.picked !== null)) resolve();
      else {
        sound('tap');
        nextRound();
      }
    } else if (shared && !revealed && command==='reveal') {
      revealed = true;
      sound('tap');
      display();
    } else if (shared && revealed && (command==='right' || command==='wrong')) {
      record(cards[0],command==='right');
      resolve();
    }
  }

  function touch(e) {
    const button = e.target.closest('[data-qb="pick"]');
    if (e.pointerType!=='touch' || !button || button.disabled) return;
    e.preventDefault();
    handle('pick',button);
  }

  function click(e) {
    const button = e.target.closest('[data-qb]');
    if (!button || button.disabled) return;
    if (e.pointerType==='touch' && button.dataset.qb==='pick') return;
    handle(button.dataset.qb,button);
  }

  function keydown(e) {
    if (destroyed || e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
    if (e.key==='Escape') {
      e.preventDefault();
      if (!e.repeat) handle(paused?'resume':'pause');
      return;
    }
    if (paused) {
      if (e.key==='Tab') {
        const controls = [...shade.querySelectorAll('button')];
        const from = controls.indexOf(document.activeElement);
        e.preventDefault();
        controls[(from + (e.shiftKey?-1:1) + controls.length)%controls.length].focus();
      }
      return;
    }
    if (e.code==='Space' && screen.contains(document.activeElement) && document.activeElement.matches('button')) return;
    const index = keys.indexOf(e.code);
    const command = e.code==='KeyN'?'skip':shared?({Space:'reveal',ArrowLeft:'wrong',ArrowRight:'right'})[e.code]:null;
    if (command || (!shared && index>=0)) {
      e.preventDefault();
      if (e.repeat || transition || !hp) return;
      if (command) handle(command);
      else pick(Math.floor(index/4),index%4);
    }
  }

  function visibility() {
    if (document.hidden) pause();
  }

  function tick(now) {
    const dt = Math.max(0,now-last);
    last = now;
    if (!paused) {
      if (seconds && hp>0) {
        remaining = Math.max(0,remaining-dt);
        clock();
        if (!remaining) return finish('time');
      }
      // Advance the scene and feedback on the same pause-aware clock.
      if (transition && (transition.ms-=dt)<=0) {
        const {run} = transition;
        transition = null;
        run();
      }
    }
    if (!destroyed) frame = requestAnimationFrame(tick);
  }

  function finish(reason) {
    if (destroyed) return;
    destroy();
    onFinish({won:reason==='win',correct,answered,wrong:[...wrong],skills:[...skills],reason});
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(frame);
    scene.destroy();
    root.removeEventListener('click',click);
    root.removeEventListener('pointerdown',touch);
    document.removeEventListener('keydown',keydown);
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('resize',fitText);
  }

  clock();
  update();
  nextRound();
  root.addEventListener('click',click);
  root.addEventListener('pointerdown',touch);
  document.addEventListener('keydown',keydown);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('resize',fitText);
  last = performance.now();
  frame = requestAnimationFrame(tick);
  return {destroy,pause};
}
