// Render from the selected activity only. Keep the question text out of the artwork.
async function createPoster(x, qr, code, label) {
  'use strict';
  const title = Activities.title(x), lesson = Activities.lesson(x);
  const subject = lesson ? lesson.grade + lesson.subject : Activities.builtins.get(x.bank)?.subject || '自编题库';
  const space = x.game === 'rocket', pair = x.game === 'pair';
  const navy = '#103466', blue = '#1261ce', yellow = '#ffe445', cream = '#fffdf1';
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1440;
  const c = canvas.getContext('2d');
  c.lineJoin = 'round'; c.lineCap = 'round'; c.textAlign = 'center';
  c.imageSmoothingQuality = 'high';
  const image = url => new Promise((resolve, reject) => {
    const pic = new Image();
    pic.onload = () => resolve(pic); pic.onerror = reject; pic.src = url;
  });

  // Keep each QR module an integer number of pixels. The SVG includes its own quiet zone.
  const units = qr && Number(qr.match(/viewBox="0 0 (\d+) /)?.[1]);
  const size = units ? units * Math.floor(400 / units) : 400;
  const src = qr && 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    qr.replace('<svg ', '<svg width="' + size + '" height="' + size + '" '));
  const [bg, players, scan] = await Promise.all([
    image(space ? media.space : media.stadium),
    image(space ? media.rockets : pair ? media.cheers : media.players),
    src && image(src),
    document.fonts?.load('96px Sport').catch(() => {})
  ]);

  function path(fill, stroke, width) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function box(left, top, w, h, radius, ...style) {
    c.beginPath();
    if (c.roundRect) c.roundRect(left, top, w, h, radius);
    else c.rect(left, top, w, h);
    path(...style);
  }
  function shape(points, ...style) {
    c.beginPath(); for (const p of points) c.lineTo(...p); c.closePath(); path(...style);
  }
  function star(cx, cy, r, fill, stroke, line = 4, n = 5, angle = 0) {
    const points = [];
    for (let i = 0; i < n * 2; i++) {
      const a = i * Math.PI / n + angle;
      const radius = i % 2 ? r * (n === 4 ? .3 : .53) : r;
      points.push([cx + Math.sin(a) * radius, cy - Math.cos(a) * radius]);
    }
    shape(points, fill, stroke, line);
  }
  function type(px, sport = true) {
    c.font = (sport ? '' : 'bold ') + px + 'px ' + (sport ? 'Sport,' : '') + '"PingFang SC","Microsoft YaHei",sans-serif';
  }
  function text(str, cx, cy, px, fill, limit, stroke, weight = 0, sport = true) {
    type(px, sport);
    const m = c.measureText(/^[a-zA-Z?!]$/.test(str) ? 'M' : str);
    const y = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.strokeText(str, cx, y, limit); }
    c.fillStyle = fill; c.fillText(str, cx, y, limit);
  }
  function gradient(y, height, start, end) {
    const g = c.createLinearGradient(0, y, 0, y + height);
    g.addColorStop(0, start); g.addColorStop(1, end); return g;
  }

  // A portrait crop keeps the original proportions of the school and the skyline.
  const wide = 1440 * bg.width / bg.height;
  c.drawImage(bg, (1080 - wide) / 2, 0, wide, 1440);
  if (!space) {
    for (const side of [0, 1]) {
      c.save(); if (side) { c.translate(1080, 0); c.scale(-1, 1); }
      c.beginPath(); c.moveTo(-20, 133); c.quadraticCurveTo(140, 103, 280, -20);
      path(null, '#fffada', 7);
      ['#ff5b48', '#ffd330', '#11c794', '#ff88ac'].forEach((color, i) => {
        c.save(); c.translate(21 + i * 68, 122 - i * 19 - 4 * i * i); c.rotate(-.26 - i * .14);
        shape([[-34, 0], [34, 0], [0, 84]], color); c.restore();
      });
      c.restore();
    }
  }
  for (const [xx, y, r, rot, fill] of [[62, 415, 25, -.4, yellow], [1023, 387, 30, .22, '#fff'],
    [923, 108, 16, .2, yellow], [136, 312, 17, .2, '#fff'], [544, 523, 19, .2, '#fff'],
    [461, 598, 12, -.3, yellow], [625, 560, 15, .15, yellow], [979, 895, 22, -.3, '#fff']])
    star(xx, y, r, fill, null, 0, 4, rot);

  // Masthead and arched sticker lettering.
  star(327, 89, 42, yellow, 'white', 11);
  star(327, 89, 42, yellow, navy, 5);
  for (const eye of [320, 334]) box(eye - 2, 85, 5, 11, 2, navy);
  text('元气课堂', 468, 89, 58, 'white', 202, navy, 12);
  box(592, 58, 200, 61, 31, '#fffdf7', navy, 4);
  text(subject, 692, 88, 34, navy, 171, null, 0, false);

  const cells = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter('zh', {granularity:'grapheme'}).segment(title), v => v.segment)
    : Array.from(title);
  const half = Math.ceil(cells.length / 2);
  type(100);
  const widthOf = cells => cells.reduce((sum, ch) => sum + c.measureText(ch).width + 7, 0);
  let lines = [cells];
  if (widthOf(cells) > 785) {
    // Prefer a word boundary and balance mixed Chinese/English titles by printed width.
    const breaks = cells.slice(1).map((_, i) => i + 1)
      .filter(i => !/[a-zA-Z0-9]/.test(cells[i - 1]) || !/[a-zA-Z0-9]/.test(cells[i]));
    const balance = i => Math.abs(widthOf(cells.slice(0, i)) - widthOf(cells.slice(i)));
    const split = breaks.sort((a, b) => balance(a) - balance(b))[0] || half;
    lines = [cells.slice(0, split), cells.slice(split)].map(chars => chars.filter((s, i) =>
      (i !== 0 && i !== chars.length - 1) || s.trim()));
  }
  lines.forEach((line, row) => {
    type(100);
    const widths = line.map(ch => c.measureText(ch).width + 7);
    const total = widths.reduce((a, b) => a + b, 0);
    const size = Math.min(lines.length > 1 ? 102 : 202, 88500 / total);
    const center = lines.length > 1 ? 259 + (row ? 61 : -61) : 256;
    // Draw the entire outline before painting the letters so adjacent strokes join cleanly.
    for (const [dy, edge, width] of [[.074, 'white', .235], [0, 'white', .235],
      [.06, navy, .16], [0, navy, .16], [0, null, 0]]) {
      let cursor = -total / 2;
      line.forEach((ch, i) => {
        const offset = (cursor + widths[i] / 2) * size / 100;
        const ratio = offset / 450;
        const face = (lines.length === 1 ? i >= Math.floor(line.length / 2) : row) ? yellow : 'white';
        c.save();
        c.translate(540 + offset, center + size * dy + (lines.length === 1 ? 20 : 5) * ratio * ratio);
        c.rotate(ratio * (lines.length === 1 ? .14 : .03));
        text(ch, 0, 0, size, edge || face, size * 1.4, edge || face, size * (width || .018));
        c.restore();
        cursor += widths[i];
      });
    }
  });

  for (const flip of [0, 1]) {
    c.save(); if (flip) { c.translate(1080, 0); c.scale(-1, 1); }
    shape([[264, 419], [157, 419], [183, 455], [157, 488], [264, 488]], '#174aa7', navy, 5);
    shape([[222, 468], [264, 488], [264, 460]], navy);
    c.restore();
  }
  box(215, 390, 650, 83, 18, navy);
  box(215, 390, 650, 77, 18, gradient(390, 77, '#299eff', '#135fd6'), navy, 6);
  text(label, 540, 428, 43, 'white', 597, '#1151af', 3);

  // Use the same sprite-sheet coordinates as the live game.
  if (!space) for (const cx of [258, 822]) {
    c.beginPath(); c.ellipse(cx, 905, 188, 23, 0, 0, Math.PI * 2);
    path('#33561942');
  }
  if (space) {
    for (const i of [0, 1]) {
      c.drawImage(players, i ? 836 : 8, 110, 812, 756, 28 + 540 * i, 483 + 8 * i, 484, 451);
    }
  } else if (pair) {
    for (const i of [0, 1]) {
      c.drawImage(players, i * 887, 0, 887, 887, 25 + i * 588, 486 + 10 * i, 442, 442);
      c.save(); c.translate(503 + i * 74, 705); c.rotate(i ? .19 : -.19);
      box(-51, -69, 102, 138, 17, 'white', navy, 6);
      box(-43, -61, 86, 122, 10, i ? '#2387f5' : '#ff5b41');
      star(0, 0, 36, yellow);
      c.restore();
    }
  } else {
    const s = .535, grip = 760;
    c.drawImage(players, 725, 557, 111, 45, 438, grip - 12, 204, 24);
    for (const i of [0, 1]) {
      c.drawImage(players, 836 * i, 0, 836, 941, 29 + i * 575, grip - 579 * s, 836 * s, 941 * s);
    }
    shape([[530, 760], [501, 838], [533, 827], [547, 849], [552, 760]], '#ee3037', '#9c2422', 4);
    shape([[540, 760], [567, 826], [576, 803], [595, 810], [553, 760]], '#ff5046', '#9c2422', 4);
    box(517, 735, 46, 52, 9, '#ff5140', '#9c2422', 4);
    star(540, 761, 19, '#fff699');
  }

  // Printed ticket. A QR-only activity never shows an invented activity code.
  box(44, 962, 992, 432, 58, navy);
  box(44, 948, 992, 432, 58, cream, navy, 8);
  if (scan) {
    c.save(); c.setLineDash([11, 15]); c.beginPath(); c.moveTo(483, 987); c.lineTo(483, 1341);
    path(null, '#b1cade', 4); c.restore();
    box(65, 964, 400, 400, 36, '#fff');
    c.imageSmoothingEnabled = false;
    c.drawImage(scan, 265 - Math.floor(size / 2), 1164 - Math.floor(size / 2), size, size);
    c.imageSmoothingEnabled = true;
  }
  if (code) {
    const cx = scan ? 757 : 540, scale = scan ? .76 : 1;
    text(scan ? '扫码打开活动' : '课堂活动码', cx, scan ? 1040 : 1027, scan ? 65 : 64, navy, scan ? 460 : 675);
    if (scan) text('或在元气课堂输入活动码', cx, 1126, 30, blue, 475, null, 0, false);
    for (const [i, digit] of Array.from(code).entries()) {
      c.save(); c.translate(cx + (i - 2) * 124 * scale, scan ? 1249 : 1171); c.scale(scale, scale);
      box(-54, -76, 108, 150, 20, navy);
      box(-54, -81, 108, 149, 20, gradient(-81, 149, '#fff192', '#ffcf18'), navy, 5);
      text(digit, 0, -6, 102, navy, 92, null, 0, false); c.restore();
    }
    if (!scan) text('元气课堂 → 活动广场 → 输入活动码', cx, 1310, 39, blue, 868, null, 0, false);
  } else {
    text('扫码打开活动', 756, 1072, 68, navy, 464);
    text('长按识别二维码', 756, 1180, 40, blue, 458, null, 0, false);
    text('也可以用手机相机扫一扫', 756, 1251, 31, '#3b5b7e', 451, null, 0, false);
  }
  const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!png) throw Error('海报生成失败');
  Activities.download(png, '元气课堂-' + title + '-海报.png', 'image/png');
}
