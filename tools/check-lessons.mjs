// Run from any directory with node /path/to/ClassroomArcade/tools/check-lessons.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = name => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const browser = { window: {} };
runInNewContext(source('lessons'), browser); // Static pages can load lesson data independently.
const original = JSON.stringify(browser.window.Lessons);
assert.equal(browser.window.Lessons.length, 12);
runInNewContext(source('more-lessons'), browser);
runInNewContext(source('banks'), browser);
const { Lessons, AcademyBanks } = browser.window;
const ids = new Set(AcademyBanks.sets.map(b => b.id).concat('custom'));
const titles = new Set();
const subjects = ['数学', '语文', '英语', '科学'];
const games = ['tug', 'rocket', 'pair'];
const key = s => s.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
const checkUnique = arr => assert.equal(new Set(arr.map(key)).size, arr.length, '重复 ' + arr.join(' / '));

function verifyCalculation({ q, a, explain, choices }, id) {
  const parts = /^(\d+|□) ([＋−×÷]) (\d+) = (\d+|\?)$/.exec(q);
  assert.ok(parts, q);
  assert.notEqual(parts[1] === '□', parts[4] === '?', q);
  const x = Number(parts[1] === '□' ? a : parts[1]);
  const y = Number(parts[3]);
  const z = Number(parts[4] === '?' ? a : parts[4]);
  const op = parts[2];
  assert.equal({ '＋': x + y, '−': x - y, '×': x * y, '÷': x / y }[op], z, q);
  assert.ok(choices.every(s => Number.isInteger(+s) && +s > 0 && +s <= 100), q);
  if (id === 'math-tug') {
    assert.ok(x >= 10 && x <= 99 && y >= 10 && y <= 99 && z > 0 && z <= 100, q);
    assert.ok('＋−'.includes(op), q);
    const mid = x + (op === '＋' ? 1 : -1) * Math.floor(y / 10) * 10;
    assert.match(explain, new RegExp('= ' + mid + '，再算 ' + mid + ' .* = ' + z + '。$'), q);
  } else if (id === 'math-times') {
    assert.equal(op, '×');
    assert.ok(x >= 2 && x <= 9 && y >= 2 && y <= 9, q);
  } else {
    assert.equal(op, '÷');
    assert.ok(y >= 2 && y <= 9 && z >= 2 && z <= 9, q);
    assert.equal(explain, '用乘法验算，' + y + ' × ' + z + ' = ' + x + '。', q);
  }
}

// Independent expression parser for the arithmetic cards. Do not execute question text.
function calculate(expr) {
  const compact = expr.replaceAll(' ', '');
  const tokens = compact.match(/\d+(?:\.\d+)?|[()＋−×÷]/g) || [];
  assert.equal(tokens.join(''), compact, expr);
  let pos = 0;
  function atom() {
    if (tokens[pos] === '(') {
      pos++;
      const n = sum();
      assert.equal(tokens[pos++], ')', expr);
      return n;
    }
    const n = Number(tokens[pos++]);
    assert.ok(Number.isFinite(n), expr);
    return n;
  }
  function product() {
    let v = atom();
    while (tokens[pos] === '×' || tokens[pos] === '÷')
      v = tokens[pos++] === '×' ? v * atom() : v / atom();
    return v;
  }
  function sum() {
    let v = product();
    while (tokens[pos] === '＋' || tokens[pos] === '−')
      v = tokens[pos++] === '＋' ? v + product() : v - product();
    return v;
  }
  const result = sum();
  assert.equal(pos, tokens.length, expr);
  assert.ok(Number.isFinite(result), expr);
  return result;
}

function checkExtraMath({q, a, choices, explain}, id) {
  const values = (q.match(/\d+/g) || []).map(Number);
  const [x, y, z, w] = values;
  function oneRight(check) {
    const correct = Array.from(choices).filter(check);
    assert.deepEqual(correct, [a], q + ' 应只有一个正确选项');
  }
  switch (id) {
    case 'count-dots':
      assert.match(q, /^[●▲★■ ]+$/);
      assert.ok(q.split(' ').every((group, i, groups) =>
        group.length === 5 || (i === groups.length - 1 && group.length >= 1 && group.length <= 5)), q);
      return oneRight(v => +v === q.replaceAll(' ', '').length);
    case 'ten-steps':
    case 'whole-tens':
    case 'three-digits':
    case 'make-ten':
    case 'quick-sums':
    case 'missing-factor':
    case 'double-product':
    case 'order-ops':
    case 'decimal-product':
    case 'decimal-division':
      assert.equal(q.match(/[□?]/g)?.length, 1, q);
      assert.equal(q.split('=').length, 2);
      if (id === 'ten-steps') assert.ok([x, y, +a].every(n => n <= 10), q);
      if (id === 'whole-tens') assert.ok([x, y, +a].every(n => n <= 100 && n % 10 === 0), q);
      if (id === 'three-digits') assert.ok([x,y].every(n => n >= 100 && n <= 999), q);
      if (id === 'double-product') assert.ok([x,y].every(n => n >= 10 && n <= 99), q);
      if (id === 'quick-sums') assert.ok((x + z) % 10 === 0 || (y + z) % 10 === 0, q);
      if (id === 'make-ten') {
        const [p, r, total] = q.replace(/[□?]/, a).match(/\d+/g).map(Number);
        assert.ok(p < 10 && r < 10 && total > 10 && total < 20, q);
        assert.ok(explain.includes('把 ' + r + ' 分成 ' + (10 - p) + ' 和 ' + (total - 10)), q);
      }
      return oneRight(v => {
        assert.match(v, /^\d+(\.\d+)?$/);
        const [left, right] = q.replace(/[□?]/, v).split('=').map(calculate);
        return Math.abs(left - right) < 1e-9;
      });
    case 'read-clock': {
      const n = values.at(-1);
      assert.ok(x >= 1 && x <= 12 && n >= 1 && n <= 12);
      if (n === 12) assert.equal(values.length, 2);
      else assert.equal(y, x % 12 + 1);
      return oneRight(v => v === x + ':' + String((n % 12) * 5).padStart(2,'0'));
    }
    case 'length-units':
      return oneRight(v => {
        const m = /^(\d+)米(?:(\d+)厘米)? = (\d+)厘米$/.exec(q.replace('□', v));
        assert.ok(m, q);
        return +m[1]*100 + Number(m[2] || 0) === +m[3];
      });
    case 'find-remainder':
      return oneRight(v => {
        assert.match(v, /^\d+余\d+$/);
        const [quotient, rem] = v.split('余').map(Number);
        return rem > 0 && rem < y && quotient * y + rem === x;
      });
    case 'angle-math':
      return oneRight(v => v === ({直角:90,平角:180,周角:360}[q.slice(0,2)] - x) + '°');
    case 'box-volume':
      return oneRight(v => v === x*y*z + '立方厘米');
    case 'divide-fractions':
      assert.match(q, /^\d+\/\d+ ÷ \d+\/\d+ = \?$/);
      assert.ok(values.every(n => n > 0), q);
      return oneRight(v => {
        assert.match(v, /^[1-9]\d*(\/[1-9]\d*)?$/);
        const [top, bottom = 1] = v.split('/').map(Number);
        for (let n = 2; n <= Math.min(top, bottom); n++)
          assert.ok(top % n || bottom % n, '未约分 ' + v);
        return top * y * z === x * w * bottom;
      });
    case 'percent-math':
      return oneRight(v => q.includes('占') ? v === x*100/y + '%' : +v*100 === x*y);
    case 'ratio-share':
      return oneRight(v => +v > 0 && +v < z && +v*y === (z - v)*x);
    default: assert.fail('未验算的数学活动 ' + id);
  }
}

assert.equal(Lessons.length, 50);
assert.equal(JSON.stringify(Lessons.slice(0, 12)), original, '新增活动不能改动前 12 份题库');
assert.deepEqual(Array.from(Lessons.slice(0, 12), l => l.id), [
  'math-tug','math-times','math-share','poem-pair','idiom-tug','word-race',
  'animal-pair','food-tug','school-race','water-tug','animal-race','tool-pair'
]);
assert.equal(Lessons[0].id, 'math-tug');
assert.equal(Lessons[0].seconds, 90);
assert.equal(Lessons[0].control, 'touch');
let total = 0;
let mathCount = 0;
const allPrompts = new Set();
for (const lesson of Lessons) {
  const { id, title, grade, subject, game, control, seconds, desc, tip, text } = lesson;
  assert.deepEqual(Object.keys(lesson).sort(),
    ['id', 'title', 'grade', 'subject', 'game', 'control', 'seconds', 'desc', 'tip', 'text'].sort());
  assert.match(id, /^[a-z]+(?:-[a-z]+)+$/);
  assert.ok(!ids.has(id), '保留或重复 ID ' + id);
  ids.add(id);
  assert.match(title, /^[\u4e00-\u9fff]{4,7}$/);
  assert.ok(!titles.has(title), title);
  titles.add(title);
  assert.match(grade, /^[一二三四五六]年级$/);
  assert.ok(subjects.includes(subject) && games.includes(game), title);
  assert.ok(['touch', 'host'].includes(control) && [60, 90, 120].includes(seconds), title);
  assert.ok(desc.length >= 24 && desc.length <= 36 && tip.length >= 12 && tip.length <= 80, title);
  const { items, errors } = AcademyBanks.validate(text);
  assert.equal(errors.length, 0, title + ' ' + errors.join('\n'));
  // Zero through ten and exact tens below 101 each have only eleven possible results.
  const minimum = ['ten-steps','whole-tens'].includes(id) ? 11 : 12;
  assert.ok(items.length >= minimum && items.length <= 200, title);
  assert.equal(items.length, text.split('\n').length, title);
  checkUnique(items.map(x => x.q));
  checkUnique(items.map(x => x.a)); // A teacher may switch any activity to pair mode.
  const lines = text.split('\n');
  for (const [i, item] of items.entries()) {
    const { q, a, explain, choices } = item;
    assert.ok(!allPrompts.has(key(q)), '跨活动重复题目 ' + q);
    allPrompts.add(key(q));
    assert.equal(choices.length, 4, q);
    assert.ok(choices.includes(a) && explain.trim(), q);
    checkUnique(choices);
    const [prompt, right, ...rest] = lines[i].split('|');
    assert.deepEqual([q, a, explain], [prompt, right, rest.pop()]);
    assert.deepEqual(Array.from(choices).sort(), [a, ...rest].sort());
    if (subject === '数学') {
      if (['math-tug','math-times','math-share'].includes(id)) verifyCalculation(item, id);
      else checkExtraMath(item, id);
      mathCount++;
    }
    if (id === 'idiom-tug') assert.match(q.replace('□', a), /^[\u4e00-\u9fff]{4}$/);
    if (id === 'poem-pair') assert.equal(q.length, a.length, q);
    if (id === 'past-tense') assert.ok(explain.split('.')[0].split(' ').includes(a), q);
    if (id === 'calendar-words') assert.ok(explain.includes(q) && explain.includes(a), q);
    if (id === 'word-parts') assert.ok(explain.includes(a), q);
    if (id === 'first-numbers') assert.equal(q,
      'zero one two three four five six seven eight nine ten eleven twelve'.split(' ')[+a]);
  }
  total += items.length;
  console.log('✓', title, items.length, '题，配对答案唯一');
}
for (const subject of subjects) {
  const set = Lessons.filter(l => l.subject === subject);
  assert.deepEqual([...new Set(set.map(l => l.game))].sort(), [...games].sort(), subject);
}
const quotas = [[4,2,1,1],[7,3,1,1],[3,2,2,3],[2,2,2,2],[3,1,1,1],[3,1,1,1]];
for (const [i, quota] of quotas.entries()) {
  const grade = '一二三四五六'[i] + '年级';
  const lessons = Lessons.filter(l => l.grade === grade);
  assert.equal(lessons.length, [8,12,10,8,6,6][i], grade);
  assert.deepEqual(subjects.map(s => lessons.filter(l => l.subject === s).length), quota, grade);
  assert.deepEqual([...new Set(lessons.map(l => l.game))].sort(), [...games].sort(), grade);
}
assert.equal(total, 673);
assert.equal(mathCount, 290);
console.log('✓', Lessons.length, '个活动，共', total, '题，其中', mathCount,
  '道数学习题。年级、学科、玩法、算式、格式与配对检查通过。');
