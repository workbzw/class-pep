// Run after build.mjs with Playwright installed locally or provided on NODE_PATH.
// Optionally pass an alternate local build as the first argument.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const file = path.resolve(process.argv[2] || path.join(__dirname, '../dist/元气课堂.html'));
const entries = [
  ['一周有几天？', '7', '6', '8', '9', '从周一到周日。'],
  ['四加一等于几？', '5', '1', '2', '3', '用加法。'],
  ['一年有几个季节？', '4', '1', '2', '3', '春夏秋冬。'],
  ['哪个数 < 3？', '2', '3', '4', '5', '2 < 3。'],
  ['三角形有几条边？', '3', '4', '5', '6', '三条边。'],
  ['偶数是哪一个？', '6', '7', '5', '3', '6 可以被 2 整除。']
];
const answer = new Map(entries.map(([q, a]) => [q, a]));
const tsv = entries.map(row => row.join('\t')).join('\r\n');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || '/usr/local/bin/google-chrome', headless: true
  });
  let step = '载入离线版';
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, hasTouch: true, offline: true });
  const faults = [];
  page.on('pageerror', e => faults.push(String(e)));
  page.on('request', r => { if (/^https?:/.test(r.url())) faults.push('外部请求 ' + r.url()); });
  page.setDefaultTimeout(5500);
  const at = s => page.locator(s);
  const act = id => at('[data-do="' + id + '"]');
  const click = id => act(id).click();
  const press = key => page.keyboard.press(key);
  const show = s => at(s).waitFor({ state: 'visible' });
  const text = s => at(s).textContent();
  const scores = async (a, b) => assert.deepEqual(await at('#p0,#p1').allTextContents(), [String(a), String(b)]);
  const start = async (action = 'start') => {
    await click(action);
    await click('skip');
    await show('#timer');
  };
  const grade = async n => {
    const q = await text('#host .question');
    await click('reveal');
    assert.equal(await text('#host .ok span'), answer.get(q));
    await click('grade-' + n);
  };
  async function pad(side, correct) {
    const panel = at('#side' + side);
    await panel.locator('.choice:enabled').first().waitFor();
    const q = await panel.locator('.question').textContent();
    assert.ok(answer.has(q), q);
    const i = (await panel.locator('.choice span').allTextContents()).findIndex(t => (t === answer.get(q)) === correct);
    assert.notEqual(i, -1);
    return { button: act('pick-' + side + '-' + i), key: (side ? 'jkl;' : 'asdf')[i], q };
  }
  function passed() { assert.deepEqual(faults, []); console.log('✓', step); }
  try {
    await page.goto(pathToFileURL(file).href + '#game');
    await show('[data-do=start]');
    assert.equal(await act('game-tug').getAttribute('aria-pressed'), 'true');
    passed();

    step = '弹窗返回、键盘焦点、取消开场';
    await click('help');
    await show('[role=dialog]');
    await press('Escape');
    assert.equal(await at('[role=dialog]').count(), 0);
    assert.equal(await at(':focus').getAttribute('data-do'), 'help');
    await click('time');
    await click('close');
    await click('start');
    await show('.count');
    await press('Escape');
    await show('.home .start');
    passed();

    step = '导入错误提示、示例、从 TSV 读取并跨刷新保存';
    await click('sound');
    await click('banks');
    await click('bank-english');
    assert.match(await act('banks').textContent(), /英语单词/);
    await click('banks');
    await at('.wide[data-do=edit]').click();
    await click('sample');
    assert.match(await text('#errors'), /6 题/);
    await at('#importArea').fill('问题|甲|乙|乙|丙');
    await click('save');
    assert.match(await text('#errors'), /重复/);
    await at('#localfile').setInputFiles({ name: '课堂.tsv', mimeType: 'text/tab-separated-values', buffer: Buffer.from(tsv) });
    await page.waitForFunction(() => document.querySelector('#errors')?.textContent.includes('已识别 6 题'));
    await click('save');
    await click('control');
    await click('how-host');
    await click('time');
    await click('duration-60');
    await page.reload();
    assert.equal(await act('sound').getAttribute('aria-label'), '开启音效');
    assert.match(await act('banks').textContent(), /我的题库/);
    assert.match(await act('control').textContent(), /老师判分/);
    assert.match(await act('time').textContent(), /60 秒/);
    await click('banks');
    await at('.wide[data-do=edit]').click();
    assert.equal(await at('#importArea').inputValue(), tsv.replace(/\r/g, '').replace(/\t/g, '|'));
    await click('close');
    passed();

    step = '完整倒计时、判分与撤销、暂停与继续、提前结算';
    await click('start');
    await show('#host');
    assert.ok(await act('undo').isDisabled());
    const first = await text('#host .question');
    await grade(0);
    await scores(1, 0);
    await click('undo');
    await scores(0, 0);
    assert.equal(await text('#host .question'), first);
    await click('grade-1');
    await scores(1, 1);
    await click('grade-4');
    await scores(1, 1);
    await press('Space');
    await show('.modal.pause');
    const frozen = await text('#timer');
    await page.waitForTimeout(1150);
    assert.equal(await text('#timer'), frozen);
    await press('Space');
    await page.waitForFunction(t => document.querySelector('#timer')?.textContent !== t, frozen);
    await click('pause');
    await click('finish');
    await show('.results');
    assert.match(await text('.results h1'), /势均力敌/);
    assert.equal(await act('review').count(), 0, '撤销后不能残留错题');
    await click('home');
    passed();

    step = '同屏拔河双点触摸、答错反馈、按键得分、终局与错题再练';
    await click('control');
    await click('how-touch');
    await start();
    const left = await pad(0, true), right = await pad(1, false);
    const touchPoints = await Promise.all([left, right].map(async p => {
      const { x, y, width, height } = await p.button.boundingBox();
      return { x: x + width / 2, y: y + height / 2 };
    }));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await scores(1, 0);
    assert.equal(await at('#side1 .bad').count(), 1);
    assert.equal(await text('#side1 .ok span'), answer.get(right.q));
    for (let i = 2; i <= 5; i++) await press((await pad(0, true)).key);
    await show('.results');
    assert.match(await text('.results h1'), /红狐队获胜/);
    assert.deepEqual(await at('.finalscore b').allTextContents(), ['5', '0']);
    await click('review');
    assert.equal(await at('.rec').count(), 1);
    assert.ok((await text('.rec b')).includes(right.q));
    assert.equal(await text('.rec strong'), answer.get(right.q));
    assert.ok(await text('.rec p'));
    await start('retry');
    assert.deepEqual(await at('#duel .question').allTextContents(), [right.q, right.q]);
    await press((await pad(1, true)).key);
    await scores(0, 1);
    await click('pause');
    await click('home');
    passed();

    step = '火箭竞速达到 10 分、再来一局和重新开始';
    await click('game-rocket');
    await click('control');
    await click('how-host');
    await start();
    for (let i = 0; i < 10; i++) await grade(2);
    await show('.results');
    assert.match(await text('.results h1'), /蓝熊队获胜/);
    assert.deepEqual(await at('.finalscore b').allTextContents(), ['0', '10']);
    await click('takeback');
    await scores(0, 9);
    await show('#host .ok');
    await click('grade-2');
    await show('.results');
    await start('again');
    await scores(0, 0);
    await grade(2);
    await click('pause');
    await start('restart');
    await scores(0, 0);
    await press('Escape');
    await click('home');
    passed();

    step = '合作配对、取消选择、误配恢复、完成 6 对与两题重练';
    await click('game-pair');
    await start();
    assert.equal(await at('.tile').count(), 12);
    const prompt = q => at('.tile.prompt').filter({ hasText: q });
    const solution = q => at('.tile.answer').filter({ hasText: answer.get(q) });
    const [a, b] = answer.keys();
    await prompt(a).click();
    await prompt(a).click();
    assert.equal(await prompt(a).getAttribute('aria-pressed'), 'false');
    await prompt(a).click();
    await solution(b).click();
    await page.waitForSelector('.tile.miss', { state: 'detached' });
    assert.equal(await text('#turns'), '1');
    for (const q of answer.keys()) {
      await solution(q).click();
      await prompt(q).click();
    }
    await show('.results');
    assert.match(await text('.results h1'), /配对成功/);
    assert.match(await text('.record'), /6 \/ 6.*7 次/);
    await click('review');
    assert.equal(await at('.rec').count(), 2);
    await start('retry');
    assert.equal(await at('.tile').count(), 4);
    await click('pause');
    await click('home');
    await show('.home .start');
    passed();
  } catch (err) {
    console.error('✗', step, faults, await at('#app').innerText().catch(() => ''));
    throw err;
  } finally {
    await browser.close();
  }
}
run().catch(err => { console.error(err); process.exitCode = 1; });
