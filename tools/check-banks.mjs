// Run from any directory with node /path/to/ClassroomArcade/tools/check-banks.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Repeatable shuffles without changing Math.random in the caller's process.
let seed = 20261225;
const math = Object.create(Math);
math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const browser = { window: {}, Math: math };
runInNewContext(readFileSync(new URL('../src/banks.js', import.meta.url), 'utf8'), browser);
const { sets, make, validate } = browser.window.AcademyBanks;
const sizes = { math: 2642, poem: 40, english: 40, science: 40, idiom: 40 };
assert.deepEqual(Array.from(sets, s => s.id), Object.keys(sizes));
for (const id of ['missing', '__proto__', 'toString']) assert.equal(make(id).length, 0);

const key = s => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const record = ({ q, a, choices, explain }) => [q, a, ...choices.filter(c => c !== a).sort(), explain].join('|');
function checkMath({ q, a, choices }) {
  const parts = /^(\d+) ([＋−×÷]) (\d+) = \?$/.exec(q);
  assert.ok(parts, q);
  const x = Number(parts[1]), y = Number(parts[3]);
  const answer = { '＋': x + y, '−': x - y, '×': x * y, '÷': x / y }[parts[2]];
  assert.equal(String(answer), a, q);
  assert.ok(choices.every(c => Number.isInteger(+c) && +c > 0 && +c <= 100), q);
}

for (const { id, name, subject, note } of sets) {
  assert.ok(name && subject && note);
  for (const bad of [0, -1, NaN, Infinity, 'bad']) assert.equal(make(id, bad).length, 0);
  assert.equal(make(id, 3.9).length, 3);
  const round = make(id);
  assert.equal(round.length, 24);
  assert.equal(new Set(round.map(item => key(item.q))).size, 24);
  assert.notEqual(round.map(r => r.q).join('|'), make(id).map(r => r.q).join('|'));
  if (id === 'math') {
    for (let i = 0; i < round.length; i += 4)
      assert.equal(new Set(round.slice(i, i + 4).map(r => r.q.split(' ')[1])).size, 4);
  }
  const all = make(id, sizes[id] + 1);
  assert.equal(all.length, sizes[id]);
  const prompts = new Set(), answers = new Map(), positions = new Set();
  for (const item of all) {
    const { q, a, choices, explain } = item;
    for (const value of [q, a, explain, ...choices]) assert.ok(typeof value === 'string' && value.trim(), q);
    assert.equal(choices.length, 4, q);
    assert.equal(new Set(choices.map(key)).size, 4, q);
    assert.ok(choices.includes(a), q);
    positions.add(choices.indexOf(a));
    assert.ok(!prompts.has(key(q)), '重复题干 ' + q);
    prompts.add(key(q));
    if (id === 'math') checkMath(item);
    else {
      assert.ok(!answers.has(key(a)), '配对答案重复 ' + a + '（' + answers.get(key(a)) + ' / ' + q + '）');
      answers.set(key(a), q);
    }
  }
  assert.equal(positions.size, 4);
  for (let i = 0; i < all.length; i += 200) {
    const rows = Array.from(all.slice(i, i + 200), record);
    const { items, errors } = validate(rows.join('\n'));
    assert.equal(errors.length, 0, errors.join('\n'));
    assert.deepEqual(Array.from(items, record), rows);
  }
  console.log('✓', name, all.length, id === 'math' ? '题，四则验算通过' : '题，配对答案唯一');
}

function reject(text, reason = /./) {
  const { errors, items } = validate(text);
  assert.equal(items.length, 0);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /^第 1 行/);
  assert.match(errors[0], reason);
}
for (const blank of [null, undefined, 1, '', ' \t\uFEFF\u200B\r\n']) reject(blank);
for (const bad of ['题|甲|乙|丙', '题|甲|乙|丙|丁|解析|多余']) reject(bad, /分隔/);
for (let i = 0; i < 5; i++) {
  const row = ['题', '甲', '乙', '丙', '丁'];
  row[i] = ' \u200B ';
  reject(row.join('|'), /为空/);
}
for (const dup of ['A|B|B|D', 'A|B|C|Ａ', '1|2|3| １ ', 'a b|a  b|c|d']) reject('题|' + dup, /重复/);
const boundary = ['题'.repeat(24), '🌱'.repeat(10), '乙', '丙', '丁', '解'.repeat(64)];
assert.equal(validate(boundary.join('｜')).errors.length, 0);
for (const [i, limit] of [[0, 24], [1, 10], [4, 10], [5, 64]]) {
  const over = [...boundary];
  over[i] = '字'.repeat(limit + 1);
  reject(over.join('|'), new RegExp(String(limit)));
}
const mixed = validate('\uFEFF 题 1 ｜ 甲 |乙｜丙|丁｜ 说明 \r\n\r\n题  １|a|b|c|d\r错误\n题2|a|b|c|d\n题3|a|b|c|d|');
assert.deepEqual(Array.from(mixed.items, t => [t.q, t.a, t.explain]), [
  ['题 1', '甲', '说明'], ['题2', 'a', ''], ['题3', 'a', '']
]);
assert.equal(mixed.errors.length, 2);
assert.match(mixed.errors[0], /^第 3 行.*第 1 行/);
assert.match(mixed.errors[1], /^第 4 行/);
const rows = Array.from({ length: 200 }, (_, i) => '题' + i + '|a|b|c|d').join('\n');
assert.equal(validate(rows + '\n\n').errors.length, 0);
const overflow = validate(rows + '\n\n多出一题|a|b|c|d');
assert.equal(overflow.items.length, 200);
assert.equal(overflow.errors.length, 1);
assert.match(overflow.errors[0], /^第 202 行.*200/);
console.log('✓ 自建题库的格式、去重、长度、行号、容量及全部题目往返校验通过');
