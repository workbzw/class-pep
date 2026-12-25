// Candy forest. Each actor is drawn in a 200 × 200 local space around the centre.
// Paths are shared between the little map portraits and the animated battle stage.
(() => {
  'use strict';
  const tau = 2 * Math.PI,
    sin = Math.sin,
    cos = Math.cos;
  const paths = new Map();
  function path(d) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }
  function brush(c) {
    function group(x, y, turn, fn, sx = 1, sy = 1) {
      c.save();
      c.translate(x, y);
      if (turn) c.rotate(turn);
      if (sx !== 1 || sy !== 1) c.scale(sx, sy);
      fn();
      c.restore();
    }
    function shade(y, h, ...colors) {
      const g = c.createLinearGradient(0, y, 0, y + h);
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
      return g;
    }
    function paint(p, fill, stroke, w) {
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (stroke && w) {
        c.strokeStyle = stroke;
        c.lineWidth = w;
        c.stroke(p);
      }
    }
    const draw = (d, f, s, w = 2.4) => paint(path(d), f, s, w);
    const line = (d, s, w = 2.4) => draw(d, null, s, w);
    function oval(x, y, a, b, f, s, w = 2.4, turn = 0) {
      c.beginPath();
      c.ellipse(x, y, a, b, turn, 0, tau);
      if (f) {
        c.fillStyle = f;
        c.fill();
      }
      if (s) {
        c.strokeStyle = s;
        c.lineWidth = w;
        c.stroke();
      }
    }
    function star(x, y, r, f, turn = 0, stroke, w = 1) {
      group(
        x,
        y,
        turn,
        () => draw('M0 -10 L3 -3.7 10 -2.2 5 2.4 6.1 9 0 5.8 -6.1 9 -5 2.4 -10 -2.2 -3 -3.7Z', f, stroke, w),
        r * 0.1,
        r * 0.1
      );
    }
    const glint = (x, y, s, f = '#fff', turn = 0) =>
      group(x, y, turn, () => draw('M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12', f), s / 12, s / 12);
    return { group, shade, draw, line, oval, star, glint };
  }

  function actor(c, kind, x, y, size, t = 0, rage = false, pose = {}) {
    if (!(size > 0)) return;
    const { group, shade, draw, line, oval, star, glint } = brush(c);
    const hero = kind === 4 || kind === 5,
      panda = kind === 5,
      pet = kind >= 6;
    const ink = ['#124453', '#592535', '#372050', '#6c2e24', '#511f20', '#231f37', '#275a38', '#81341e'][kind];
    const edge = '#fff8e6',
      white = '#fff',
      gold = '#ffd32b';
    const navy = panda ? '#192b83' : '#941938';
    const hot = panda ? '#0879fd' : '#ff452e';
    const jersey = shade(14, 49, panda ? '#3aa6ff' : '#ff6745', hot, panda ? '#163bcb' : '#b70a36');
    const fur = panda ? '#393142' : '#ff8b20',
      dark = panda ? '#1d182d' : '#cf450b';
    const gloss = panda ? '#5e5364' : '#ffc44b';
    const ivory = shade(-20, 40, '#fffef4', '#fff6e6', '#edd8ca');
    const breath = sin(3.2 * t),
      swish = sin(4.9 * t),
      swing = pose.cast || 0;
    const blinking = t > 0 && (t + kind * 0.37) % 3.85 < 0.08;
    const wink = pose.hurt || blinking;
    const mirror = (fn) => {
      for (const d of [-1, 1]) group(0, 0, 0, () => fn(d), d, 1);
    };
    const outline = (p, fill, w = 2.55) => draw(p, fill, ink, w);

    function blush(x, y, s = 1) {
      group(
        x,
        y,
        -0.18,
        () => {
          oval(0, 0, 8, 4.3, 'rgba(255,116,126,.63)');
          line('M-4 1L-2 -1M0 1L2 -1', '#fa6b72', 1.1);
        },
        s,
        s
      );
    }
    function eye(x, y, s, d, color, look = 0) {
      group(
        x,
        y,
        0,
        () => {
          if (wink) {
            line(d > 0 ? 'M-10 0L9 -5M-10 0L8 6' : 'M10 0L-9 -5M10 0L-8 6', ink, 3.8);
            return;
          }
          const iris = shade(-11, 23, '#1a1728', color, '#ffcd5b');
          oval(0, 0, 12, 13.5, '#fff', ink, 1.8);
          oval(look, 0.1, 9.2, 12.6, iris, '#281529', 1.2);
          oval(look, -3, 6.8, 8, '#231325');
          oval(look, 8, 5.2, 2.6, '#fff6ba66');
          oval(look + 2.8, -6.1, 3.6, 3.6, white);
          oval(look - 3.2, 4.7, 1.75, 1.75, white);
          line('M-11 -5Q-1 -20 11 -5', ink, 2.3);
        },
        s,
        s
      );
    }
    function mouth(x, y, s, teeth = false) {
      group(
        x,
        y,
        0,
        () => {
          const d = 'M-14 -3Q0 1 14 -3Q11 14 0 14Q-11 14 -14 -3Z';
          draw(d, '#691432');
          c.save();
          c.clip(path(d));
          oval(-1, 14, 12, 10, '#ff7a87');
          oval(-4, 8, 4, 1.7, '#ffadb5');
          if (teeth) mirror(() => draw('M6 -3L9 4L13 -4Z', white));
          c.restore();
          line(d, ink, 1.9);
        },
        s,
        s
      );
    }
    function leaf(x, y, r, s, d = 1) {
      group(
        x,
        y,
        r,
        () => {
          outline('M0 0C-7 -20 10 -31 38 -28C33 -3 18 8 0 0Z', shade(-30, 31, '#e4ff45', '#a8e639', '#28b65a'));
          draw('M0 0Q3 -21 33 -24Q9 -13 0 0Z', '#edff8c');
          line('M0 0Q10 -14 25 -19', '#328d3b', 2);
        },
        s * d,
        s
      );
    }
    function boots() {
      const leather = shade(48, 41, panda ? '#72c9ff' : '#ff9552', hot, navy);
      mirror((d) =>
        group(
          0,
          0,
          0,
          () => {
            outline('M0 49L22 48Q31 54 38 76L19 83L0 63Z', fur);
            outline('M-5 41L18 38L35 57L14 68L3 57L-6 55Z', jersey);
            line('M31 54L13 63', white, 3.7);
            outline('M18 74L38 67L42 74L20 82Z', ivory, 1.8);
            outline('M20 78Q31 69 42 73Q53 74 55 87Q47 95 19 89Q14 85 20 78Z', leather);
            outline('M18 86Q33 89 55 85L55 91Q41 95 19 92Z', ivory, 1.9);
            line('M30 76L37 78M33 80L40 82', white, 2.6);
            oval(46, 78, 4.3, 1.7, '#fff8da99', null, 0, 0.32);
          },
          d > 0 ? 1 : 0.95,
          1
        )
      );
    }
    function fist(x, y, turn, s = 1) {
      group(
        x,
        y,
        turn,
        () => {
          outline(
            'M-10 -6Q-13 -14 -5 -14Q1 -14 3 -10Q12 -11 13 -6Q18 -3 14 3Q15 9 9 10Q5 15 -3 11Q-18 9 -10 -6Z',
            shade(-13, 26, gloss, fur, dark)
          );
          line('M3 -10Q-6 -11 -5 -5Q-3 -2 4 -4M13 -5L9 -5M14 2L10 2', ink, 1.5);
          oval(-4, -10, 3.9, 1.7, '#fff3cd77');
        },
        s,
        s
      );
    }
    function heroBody() {
      if (!panda)
        group(-16, 49, 0.08 * swish, () => {
          outline(
            'M1 12C-27 25 -69 21 -72 -16Q-75 -34 -80 -41Q-60 -38 -50 -29Q-26 -22 -31 1 0 0Z',
            shade(-39, 58, '#ffd555', '#ff9418', '#d94609')
          );
          draw('M-78 -39Q-57 -36 -44 -23L-48 -16L-51 -20L-56 -9L-61 -14L-69 -7Q-72 -29 -78 -39Z', ivory);
          line('M-67 -2Q-60 11 -45 13', '#ffb228', 3.1);
        });
      else oval(-32, 50, 13, 12, ivory, ink, 2);
      boots();
      outline('M-26 14L19 12Q29 23 29 46Q13 55 -24 47Q-29 31 -26 14Z', jersey);
      draw('M4 27Q13 29 22 26L22 46Q16 50 4 49Z', '#fffaea');
      line('M-22 44Q0 50 27 43', navy, 7);
      line('M-22 43Q-8 46 24 42', gold, 3.4);
      star(12, 38, 7, '#ffcf24', 0.05, '#733217', 1.8);
      // Guarding paw and casting paw pivot independently of the head.
      group(18, 23, -0.18 - 0.1 * breath - 0.43 * swing, () => {
        outline('M5 -9Q16 -11 29 -3L43 -3L46 12L26 15L3 9Z', shade(-8, 23, gloss, fur, dark));
        outline('M-2 -11Q11 -14 22 -8L18 14L1 11Z', jersey, 2);
        line('M17 -8L14 13', white, 3.6);
        outline('M31 -4L41 -5L45 14L32 15Z', jersey, 2);
        line('M38 -3L41 13', gold, 3.4);
        fist(52, 4, -0.26, 1.18);
      });
      group(-18, 23, 0.12 * swish + 0.16 * swing, () => {
        outline('M6 -9Q-12 -15 -16 4L-18 15L-5 22L10 12Z', jersey);
        line('M-15 4L-1 7', white, 3.9);
        outline('M-16 10Q-19 26 -1 29L12 28L10 12Z', fur, 2.1);
        line('M-10 13L-13 23', gold, 4);
        fist(3, 16, -0.52, 1.1);
      });
    }
    function heroHead() {
      const head =
        'M-47 -7C-46 -43 -22 -63 3 -62Q19 -75 24 -71L22 -62L35 -65L31 -58Q54 -51 57 -11Q71 3 59 13Q68 13 61 17C40 42 -18 41 -50 22L-44 19L-57 14L-51 10L-62 1Z';
      const chin =
        'M-55 2Q-40 -5 -24 2L-27 -4L-15 5Q-6 12 5 6Q20 -3 27 1Q36 3 44 -2L53 -9L53 -5L60 -6L56 0Q66 1 61 10L56 14L60 16C39 39 -10 41 -46 21L-39 18L-52 13L-46 10Z';
      group(2, -23 + 1.45 * breath, 0.024 * breath + 0.055 - 0.07 * swing, () => {
        // Headband ties, behind the ears.
        group(-42, -14, 0.12 * swish, () => {
          outline('M4 2Q-15 -21 -42 -19L-37 -10L-42 -2Q-20 -8 4 7Z', hot, 2.1);
          outline('M4 2Q-17 -6 -49 15L-38 15L-36 25Q-15 8 4 7Z', hot, 2.1);
          line('M-3 2Q-13 -5 -28 -7M-6 5L-27 13', navy, 2);
        });
        mirror((d) =>
          group(d > 0 ? 32 : 33, -47, -0.24 + 0.03 * swish, () => {
            if (panda) {
              oval(4, -4, 21, 20, shade(-22, 39, '#695d68', fur, dark), ink);
              oval(4, 0, 12, 12, '#221d2c');
              oval(9, -16, 8, 2.4, '#ccbec465', null, 0, 0.3);
            } else {
              outline('M-24 -1Q-9 -23 18 -32Q28 -19 19 20Z', shade(-29, 48, gloss, fur, dark));
              outline('M-8 -4Q-1 -17 14 -23Q18 -14 15 9Z', shade(-24, 35, '#e07f64', '#fff8d6'), 1.8);
              draw('M0 -5L4 -14L8 -9L14 -15L12 -7L17 -9L15 9Z', edge);
            }
          })
        );
        outline(head, panda ? ivory : shade(-65, 99, '#ffcf43', '#ff8811', '#f5630b'));
        c.save();
        c.clip(path(head));
        draw(chin, ivory);
        draw('M-58 10Q-6 46 66 7L61 45L-52 41Z', '#782d3e24');
        if (panda) {
          oval(-11, -4, 21, 15, '#332c3b', null, 0, -0.62);
          oval(42, -7, 16, 15, '#332c3b', null, 0, 0.59);
          draw('M-32 -40Q-43 -23 -49 -2L-50 -48Z', '#fff');
        }
        outline(
          'M-53 -23C-30 -47 23 -52 58 -35L57 -20C27 -35 -23 -30 -53 -6Z',
          shade(-46, 34, panda ? '#4ec5ff' : '#ff7862', hot, navy),
          2.4
        );
        line('M-41 -26Q-6 -48 49 -34', '#fffabb77', 2.8);
        draw('M-6 -54L16 -67L11 -60L23 -60L18 -55L32 -54L23 -42Z', panda ? white : '#ffbd39');
        c.restore();
        line(head, ink);
        eye(-8, -3, 1.1, -1, '#913d19', 2.5);
        eye(40, -5, 0.91, 1, '#913d19', 1.9);
        if (!wink) {
          line('M-24 -20Q-17 -22 3 -12M31 -13Q39 -15 48 -25', panda ? '#1c1729' : '#562217', 4.6);
        }
        blush(-25, 12);
        blush(50, 7, 0.79);
        outline('M13 4Q14 0 22 0Q31 1 27 5Q22 11 13 4Z', '#3e1d25', 1.4);
        oval(22, 2, 3.8, 1, '#ffcbc3');
        mouth(19, 12, 0.87);
      });
    }

    function face(cx, cy, s, eyes = 0.9) {
      const happy = pet || pose.purified;
      group(
        cx,
        cy,
        0,
        () => {
          mirror((d) => {
            if (happy) {
              if (wink) line('M13 -4Q20 -12 27 -4', ink, 3.7);
              else {
                oval(19, -6, 6.8, 10, shade(-15, 19, '#181429', ink, '#a76531'), ink, 1.4);
                oval(17, -10, 2.6, 2.6, white);
                oval(21, -1, 1.2, 1.2, white);
              }
            } else {
              eye(21, 0, eyes, d, kind === 0 ? '#007b77' : kind === 2 ? '#a71271' : '#983924', -d * 1.8);
              if (!wink) line('M9 -6Q18 -8 32 -18', ink, 4.35);
            }
            blush(32, 10, happy ? 1.15 : 0.96);
          });
          mouth(0, 8, happy ? 0.77 : 0.82, !happy);
        },
        s,
        s
      );
    }
    function slime() {
      const parent = kind === 0;
      const gum = shade(
        -40,
        107,
        ...(parent ? ['#cfff81', '#4cf2ba', '#09cdab', '#0ea3ba'] : ['#edff99', '#b2f749', '#5ddf62', '#39b692'])
      );
      group(0, -40, 0.1 * swish, () => {
        leaf(-1, 11, 0.02, 1.23);
        leaf(0, 12, 0.24 + 0.05 * breath, 1.4, -1);
        oval(0, 11, 7, 10, '#528338', ink, 2.2);
        oval(0, 13, 28, 6, '#24725535');
        oval(-8, 7, 9, 9, '#ff6c51', ink, 2);
        oval(-11, 3, 3, 2.4, white);
      });
      mirror((d) =>
        group(60, 27 + d * breath * 4, 0.44 * swish, () => {
          oval(6, 0, 13, 16, shade(-16, 34, '#9bffbb', '#20cdbc'), ink);
          oval(9, -8, 5, 2.8, white);
          line('M5 14L10 10', '#278992', 1.45);
        })
      );
      const drop =
        'M0 -40C30 -40 48 -24 56 4Q60 18 70 32C84 52 58 63 38 63Q18 69 0 67Q-18 69 -38 63C-58 63 -84 52 -70 32Q-60 18 -56 4C-48 -24 -30 -40 0 -40Z';
      outline(drop, gum, 3.2);
      c.save();
      c.clip(path(drop));
      oval(-5, 55, 44, 17, '#ffffbc80');
      draw('M-75 24Q-65 57 -34 50Q-23 54 -14 48Q11 58 30 50Q61 54 73 33L78 80L-90 85Z', '#1b6ba03d');
      line('M-48 1Q-36 -34 -8 -34', '#efffdab3', 5);
      oval(-32, -18, 12, 5.8, white, null, 0, -0.61);
      oval(-18, -26, 3, 2.2, white);
      oval(48, 19, 5, 12, '#e4ffe495', null, 0, -0.27);
      oval(50, 36, 2.4, 3, '#e4ffe495');
      c.restore();
      face(0, 13, 1.13);
      if (pet) {
        group(26, -30, -0.44, () => {
          for (let i = 0; i < 5; i++) group(0, 0, (i * tau) / 5, () => oval(0, -9, 5.5, 8, edge, '#d9a531', 1.1));
          oval(0, 0, 6, 6, gold, '#c97913', 1.3);
        });
      }
    }
    function mushroom() {
      mirror((d) => {
        oval(24, 59, 17, 12, shade(49, 23, '#e87b42', '#9c3227'), ink, 2.6, 0.15);
        group(48, 30 + sin(5 * t + d) * 4, 0.2 * d, () => {
          draw('M-14 -2L9 -9L12 9L-11 8Z', ivory, ink);
          oval(8, 0, 13, 13, shade(-14, 27, '#ff9a65', '#f82d17', '#96334f'), ink);
          oval(8, -5, 7, 3, '#ffb487', null, 0, 0.3);
          line('M-2 0L4 2L5 7', ink, 1.8);
        });
      });
      outline('M-36 -21C-29 17 -54 64 0 63Q49 65 42 31L33 -19Z', shade(-10, 76, '#efa852', '#fff5b5', '#fffed5', '#ef9f4c'));
      group(0, -13 + sin(3.2 * t) * 1.3, 0.038 * swish, () => {
        draw('M-48 -38Q-37 -74 -13 -58Q-31 -48 -48 -38Z', '#78d945', ink);
        leaf(-24, -34, 0.3 + swish * 0.08, 0.88, -1);
        outline(
          'M-77 10C-79 -8 -49 -62 -6 -62Q42 -62 71 -10C88 18 69 28 54 23Q5 14 -45 25C-64 27 -77 26 -77 10Z',
          shade(-62, 86, '#ffbd6b', '#ff5145', '#ec1b34', '#a30f46'),
          3
        );
        mirror((d) => {
          oval(50, -17, 12, 20, ivory, null, 0, -0.72);
          oval(51, -19, 9, 13, white, null, 0, -0.72);
          oval(30, 1, 6, 7, '#fff4de');
          oval(69, 6, 4, 7, '#ffbf85', null, 0, -0.36);
        });
        oval(0, -34, 20, 16, ivory);
        oval(0, -37, 18, 13, white);
        line('M-45 -38Q-27 -62 3 -56', '#ffffbea3', 5.1);
        oval(-31, -44, 10, 4, white, null, 0, -0.58);
        outline(
          'M-77 10C-78 33 -51 23 -38 21Q-4 13 48 22Q69 31 77 12Q46 -9 -3 0Q-55 -3 -77 10Z',
          shade(0, 30, '#b74224', '#ffad51', '#ffdd8f'),
          2.1
        );
        mirror(() => line('M63 7L52 19M44 4L36 16M24 3L22 15', '#ae4725', 2));
      });
      face(0, 30, 0.94);
    }
    function bat() {
      mirror((d) => {
        // Scalloped membranes, independently beating wing tips.
        group(
          32,
          14,
          -0.54 + 0.36 * sin(t * 7),
          () => {
            outline('M-8 -3Q7 -33 47 -27Q41 -11 64 -1C52 -2 40 7 40 22Q21 7 4 24Z', shade(-29, 57, '#a773f6', '#7239c7', '#461a75'));
            draw('M1 9Q10 -19 41 -19Q33 -6 52 0Q40 2 37 13Q20 3 1 13Z', shade(-20, 35, '#ffb2cb', '#f863c7', '#973aca'), ink, 1.5);
            line('M38 -20Q18 -8 12 8M39 -18L36 6', '#7d216e', 1.8);
          },
          0.88,
          0.93
        );
        oval(17, 58 + d * sin(t * 4.2) * 2, 9, 9, '#4b257d', ink, 2);
      });
      oval(0, 37, 29, 26, shade(12, 52, '#642395', '#b163ed'), ink);
      oval(0, 45, 17, 13, '#e0b7ff');
      mirror(() => outline('M-5 -28Q-3 -49 48 -66Q56 -37 41 -7Z', shade(-68, 61, '#c68dff', '#8248d1', '#531584')));
      mirror(() => draw('M17 -26Q28 -46 43 -56Q48 -38 34 -14Z', '#f584bf', ink, 1.8));
      outline(
        'M-42 0Q-43 -31 -4 -36L18 -48L15 -39L28 -42L22 -33Q52 -25 46 8Q50 39 0 39Q-53 36 -42 0Z',
        shade(-39, 83, '#d796ff', '#a75df2', '#7534b9')
      );
      draw('M-38 13Q-22 19 -2 5Q18 16 40 11Q34 37 0 36Q-37 33 -38 13Z', '#e4c7ff');
      mirror((d) => {
        oval(29, 37, d > 0 ? 7 : 9, 12, '#643cb6', ink, 1.9, 0.8);
        oval(26, -22, 9, 4, '#ebcaff97', null, 0, 0.46);
      });
      face(0, 4, 0.99);
      star(0, 42, 9, gold, 0.11, ink, 2.3);
      // Glossy, buoyant bubbles.
      for (const [dx, dy, r] of [
        [-73, -40, 12],
        [66, -48, 7],
        [55, 48, 10],
        [-62, 36, 4]
      ]) {
        const yy = dy + 4 * sin(dx + 3 * t);
        oval(dx, yy, r, r, shade(yy - r, 2 * r, '#fff7fdc9', '#87deff77', '#af74f5db'), '#fff9fe', 1.2);
        oval(dx - 0.32 * r, yy - 0.46 * r, 0.31 * r, 0.19 * r, white, null, 0, -0.48);
      }
    }
    function pudding() {
      const icing = rage ? '#a53585' : '#bf4618';
      if (!pet)
        mirror((d) =>
          group(35, 0, 0, () => {
            outline('M-27 18Q8 -4 26 -3L45 46Q47 59 52 68Q15 80 -21 62Z', shade(6, 68, '#ee2862', '#b81a4f', '#801438'));
            line('M48 65Q30 71 8 67', '#ffd251', 5);
            line('M34 65L24 40M44 64L29 32', '#5b152b8a', 3);
            group(42, 8 + sin(3.6 * t + d) * 4, 0.15 * d, () => {
              outline(
                'M-14 -11Q-3 -20 7 -15Q19 -10 15 6Q12 20 -9 15Q-19 11 -14 -11Z',
                shade(-16, 32, '#fff9b0', '#ffb225', '#e87520')
              );
              line('M-11 -8Q-5 -13 0 -13', '#fff', 3);
              line('M5 2L13 -1M4 9L12 7', ink, 1.75);
            });
          })
        );
      const shell = 'M-50 -19Q-46 -38 -23 -39L28 -39Q45 -36 50 -17L69 42Q80 76 0 76Q-79 76 -70 43Z';
      outline(
        shell,
        shade(-40, 120, ...(rage ? ['#ff6e53', '#ffae26', '#ff6430', '#ef2541'] : ['#ffd741', '#fff582', '#ffcf36', '#ff8f19'])),
        3
      );
      c.save();
      c.clip(path(shell));
      draw('M-82 32Q-47 60 -15 59Q57 66 77 17L87 80L-83 80Z', rage ? '#ce2047' : '#ed771d');
      draw('M-56 5Q-54 -9 -40 -16L-45 35Q-63 60 -65 44Z', '#ffffcf9e');
      line('M-58 28L-53 9', '#fffdec', 4.9);
      line('M59 32L54 15', '#fff2a9ac', 5);
      line('M-47 57Q-25 70 24 65', '#ffcc4a', 3);
      c.restore();
      outline(
        'M-49 -24C-44 -52 43 -55 49 -21L53 -7Q51 4 45 -3L41 -11Q36 -15 29 -11Q20 -7 13 -10L12 -3Q5 10 -2 -5L-5 -10Q-17 -14 -28 -9Q-36 -2 -37 -12L-38 -17Q-46 -11 -45 1Q-58 14 -54 -7Z',
        shade(-42, 50, '#ffb02a', icing, rage ? '#7e1648' : '#9c3111'),
        2.2
      );
      oval(-1, -28, 39, 10, '#fff4a838');
      oval(-24, -29, 12, 3, '#fff2aa', null, 0, -0.2);
      oval(29, -29, 6, 2, '#fff0ba', null, 0, 0.14);
      group(1, -37 + sin(3 * t) * 1.3, 0.035 * swish, () => {
        if (!pet) {
          const gilt = shade(-45, 52, '#fff794', '#ffb111', '#ffdf3a', '#dd7408');
          mirror(() => outline('M16 -6L39 -31L35 -2L26 6Z', gilt, 2.3));
          outline('M-35 -26L-15 -14L0 -39L15 -14L35 -27L28 0Q0 9 -28 0Z', gilt);
          line('M-30 -19L-15 -9L0 -32L16 -9L30 -18', '#fff599', 2.3);
          mirror(() => {
            oval(36, -29, 4.2, 4.7, '#ffe957', ink, 1.6);
            oval(22, -6, 4, 3, '#18e2f1', ink, 1.3);
          });
          oval(0, -40, 5.5, 5.5, '#ffe957', ink, 1.8);
          glint(32, -31, 8, edge);
        }
        // A cherry clasp on the crown becomes the topping of the little pudding.
        group(
          0,
          pet ? 0 : -1,
          0,
          () => {
            line('M1 -17Q3 -33 18 -40', '#683424', 4.5);
            leaf(7, -28, 0.49, 0.65);
            oval(-1, -14, 18, 17, shade(-32, 36, '#ff936d', '#fe2842', rage ? '#77056f' : '#ae0642'), ink, 2.4);
            oval(-7, -22, 6, 3.5, '#fff7dd', null, 0, -0.38);
          },
          pet ? 1 : 0.68,
          pet ? 1 : 0.68
        );
      });
      face(0, 24, pet ? 1.07 : 1.23);
      if (rage) mirror(() => line('M15 13Q35 5 43 -5L43 1L50 -4', '#5f1236', 4.6));
      if (!pet) {
        line('M-67 49Q0 77 67 49', ink, 6);
        line('M-67 49Q0 77 67 49', gold, 3.5);
        star(0, 63, 16, '#ffdf29', 0.02, ink, 1.8);
        star(0, 62, 8, rage ? '#cb22f3' : '#ff5d27');
      }
    }
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.translate(x, y);
    c.scale(((panda ? -1 : 1) * size) / 200, size / 200);
    if (hero) {
      group(
        0,
        1,
        0,
        () => {
          heroBody();
          heroHead();
        },
        0.96,
        0.97
      );
    } else {
      const bob = kind === 2 ? 5 * sin(4 * t) : 1.2 * breath;
      group(
        0,
        kind === 2 ? bob : kind === 3 ? -1 - bob : 5 - bob,
        kind === 2 ? 0.036 * breath : 0,
        () => {
          if (kind === 0 || kind === 6) slime();
          else if (kind === 1) mushroom();
          else if (kind === 2) bat();
          else pudding();
        },
        1,
        1 + 0.016 * breath
      );
    }
    c.restore();
  }
  function drawQuestActor(ctx, kind, x, y, size, t = 0, rage = false) {
    // The fox's ears extend above its fighting stance. Centre them in portrait tiles.
    const centreY = kind === 4 ? y + size * 0.035 : y;
    actor(ctx, kind, x, centreY, size, t, rage);
  }

  function QuestScene(container, { enemy = 0, calm = false } = {}) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' });
    container.append(canvas);
    const c = canvas.getContext('2d');
    const { group, shade, draw, oval, star, glint } = brush(c);
    const picture = new Image();
    let w = 0,
      h = 0,
      scale = 1,
      hero = 0,
      monster = 0,
      floor = 0,
      gap = 0;
    let time = 0,
      elapsed = 0,
      previous = 0,
      frame = 0,
      event = null;
    let rage = false,
      won = false,
      paused = false,
      disposed = false;
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const pink = '#ff541a',
      blue = '#058dff',
      sun = '#ffce1d';
    const colors = [pink, blue, sun, '#17f9ad', '#f572e7', '#fff9c3'];
    const directions = [1, -1];
    const onSide = (i) => event && (event.side === 2 || event.side === i);
    const active = (type) => event?.type === type;
    const heroX = (i) => w * 0.5 - directions[i] * gap;

    function glow(x, y, r, col, alpha = 0.7) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, col + '00');
      const old = c.globalAlpha;
      c.globalAlpha *= alpha;
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
      c.globalAlpha = old;
    }

    function forest() {
      if (picture.complete && picture.naturalWidth) {
        const img = picture;
        const ratio = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * ratio,
          dh = img.naturalHeight * ratio;
        c.drawImage(img, (w - dw) * 0.5, (h - dh) * 0.72, dw, dh);
      } else {
        c.fillStyle = shade(0, h, '#78dbfc', '#e3ffee', '#7dda74', '#d7f778');
        c.fillRect(0, 0, w, h);
        oval(w * 0.5, h, w * 0.83, h * 0.38, shade(h * 0.6, h * 0.4, '#ecfb8f', '#6cda60'));
        for (const d of directions)
          group(
            d === 1 ? 0 : w,
            h * 0.6,
            0,
            () => {
              oval(0, 0, h * 0.28, h * 0.16, '#60c479');
              oval(h * 0.15, 0, h * 0.22, h * 0.13, '#85df78');
              oval(h * 0.1, h * 0.11, h * 0.25, h * 0.11, '#6fd06c');
            },
            d,
            1
          );
      }
      if (calm) return;
      for (let i = 0; i < 22; i++) {
        const x = ((i * 0.387 + time * 0.013) % 1) * w;
        const y = (0.18 + ((i * 0.664) % 0.69) + 0.045 * sin(1.4 * time + i * 12)) * h;
        const r = (0.005 + 0.009 * (0.5 + 0.5 * sin(time * 2 + 7 * i))) * hero;
        if (i % 3 === 1) glint(x, y, r * 1.9, '#fffecc', sin(i + time) * 0.42);
        else oval(x, y, r, r, '#ffffccb8');
      }
    }

    // Rings and contact shadows are independent of the actors' bounces and jumps.
    function pad(x, y, size, col, jump, boss = false) {
      const s = size / 200;
      group(
        x,
        y,
        0,
        () => {
          oval(0, 2, 91, 13, col + '40');
          oval(0, 0, 86, 11, '#ffffff36', '#ffffffb0', 1.7);
          oval(0, 0, 80, 9, null, col, 1.8);
          if (!calm)
            for (let k = 0; k < 3; k++) {
              const a = time * 1.8 + (k * tau) / 3;
              glint(86 * cos(a), 11 * sin(a), 5.5, '#fff');
            }
          const radius = (boss ? 65 : 61) * (1 - 0.42 * clamp((jump / size) * 3));
          oval(0, 0, radius, 9, '#2741154a');
          oval(0, 0, radius * 0.75, 6, '#26392b50');
        },
        s,
        s
      );
    }

    function heroes() {
      for (let i = 0; i < 2; i++) {
        const t = calm ? 0 : time + i * 2.1;
        const dir = directions[i];
        const baseX = heroX(i);
        let cast = 0,
          jump = 0,
          lean = 0;
        if (!calm) {
          jump = hero * 0.015 * (1 + sin(t * 3.2));
          if (event?.strike && onSide(i)) {
            const p = elapsed / event.impact;
            cast = sin(Math.PI * clamp(p * 1.08));
            lean = 0.07 * sin(Math.PI * 2 * clamp(p * 0.68));
            jump += hero * 0.115 * sin(Math.PI * clamp(p * 0.76));
          }
          if (won) jump += hero * 0.146 * Math.abs(sin(elapsed * 6));
        }
        const x = baseX + dir * (cast * 0.13 + lean) * hero;
        const y = floor - hero * 0.443 - jump;
        pad(baseX, floor, hero, colors[i], jump);
        group(x, y, dir * (lean * 0.6 + 0.09 * cast), () => {
          actor(c, 4 + i, 0, 0, hero, t, false, { cast });
        });
        if (onSide(i) && (active('guard') || active('heal'))) {
          group(
            x,
            y,
            0,
            () => {
              c.globalAlpha *= 1 - clamp((elapsed - 0.48) * 3);
              if (active('guard')) {
                oval(0, 0, 91, 101, '#96ffff55', '#008ff9', 4);
                oval(0, -1, 89, 99, null, '#dfffff', 3);
                draw('M-74 -39Q-54 -86 -17 -88Q-50 -81 -74 -39', '#fff');
              }
              for (let k = 0; k < 5; k++) {
                const a = (k * tau) / 5;
                const dx = cos(a) * 84,
                  dy = sin(a) * 54 - elapsed * 66;
                if (active('heal'))
                  group(dx, dy, 0, () => {
                    draw('M-4 -13H4V-4H13V4H4V13H-4V4H-13V-4H-4Z', '#5bff96', '#fff', 2);
                  });
                else glint(dx, dy, 12);
              }
            },
            hero / 200,
            hero / 200
          );
        }
      }
    }

    function opponent() {
      const flash = event?.strike ? clamp(1 - (elapsed - event.impact) / 0.29) * Number(elapsed >= event.impact) : 0;
      const purified = won && (calm || elapsed >= 0.31);
      const size = monster * (purified ? 0.7 : 1);
      let x = w * 0.5;
      let y = floor - (enemy === 3 ? 0.38 : enemy === 2 ? 0.45 : enemy === 1 ? 0.39 : 0.366) * size;
      if (!calm) {
        if (enemy === 2) y -= sin(time * 3) * size * 0.017;
        y -= size * 0.093 * sin(Math.PI * flash);
        x += size * 0.04 * flash * sin(elapsed * 100);
      }
      const col = purified ? '#5ae758' : rage ? '#ff521b' : '#a157ff';
      const base = floor - size * 0.022;
      pad(w * 0.5, base, size, col, flash * size * 0.23, true);
      glow(x, y, size * 0.68, purified ? '#fff175' : rage ? '#ffad23' : '#fff6c1', 0.74);
      if (rage && !won && !calm) {
        for (let i = 0; i < 16; i++) {
          const p = (i * 0.257 + time * 1.15) % 1;
          const dx = cos(i * 7.62) * size * 0.43 + sin(p * 9) * size * 0.03;
          const dy = -p * size * (0.42 + 0.46 * (i % 3 !== 1));
          const r = (1 - p) * size * 0.074;
          glow(x + dx, base + dy, r * 2.2, '#ff4a0a');
          glint(x + dx, base + dy, r, '#fff18e', dx * 0.003);
        }
      }
      let squish = 1;
      if (!calm) {
        if (won) squish = purified ? 1 + 0.2 * sin((elapsed - 0.31) * 16) * clamp(1 - (elapsed - 0.31) * 2) : 1 - elapsed;
        else if (active('rage')) squish = 1 + 0.12 * sin(elapsed * 15) * clamp(1 - elapsed * 1.6);
        else if (active('miss')) squish = 1 + 0.075 * sin(elapsed * 27) * clamp(1 - elapsed * 1.3);
        else squish = 1 - 0.185 * flash;
      }
      group(
        x,
        y,
        0,
        () => {
          const kind = purified ? [6, 1, 2, 7][enemy] : enemy;
          actor(c, kind, 0, 0, size, calm ? 0 : time, rage && !won, { purified, hurt: flash > 0 && !calm });
        },
        1 / squish,
        squish
      );
      return y;
    }

    // Trail coordinates run from the caster's hand to the moving target.
    function bolt(i, p, cy) {
      const dir = directions[i],
        fire = i === 0;
      const big = active('ultimate');
      const col = colors[i],
        core = fire ? '#ffdf37' : '#6bffff';
      const r = hero * (big ? 0.23 : active('crit') ? 0.19 : 0.134) * (0.45 + 0.55 * clamp(p * 3.5));
      const x0 = heroX(i) + dir * hero * 0.39,
        y0 = floor - hero * 0.46;
      const tx = w * 0.5 - dir * monster * 0.115;
      const point = (u) => [x0 + (tx - x0) * u, y0 + (cy - y0) * u - r * sin(u * Math.PI)];
      const [x, y] = point(p);
      const [tailX, tailY] = point(Math.max(0, p - 0.7));
      const distance = Math.hypot(tailY - y, tailX - x);
      const angle = Math.atan2(y - tailY, (x - tailX) * dir);
      group(
        x,
        y,
        dir * angle,
        () => {
          glow(0, 0, r * 2.4, col);
          for (let k = 0; k < 3; k++) {
            c.beginPath();
            c.moveTo(0, -r * (0.73 - 0.19 * k));
            c.quadraticCurveTo(-distance * 0.35, 0, -distance - r * 0.32, 0);
            c.quadraticCurveTo(-distance * 0.35, 0, 0, r * (0.73 - 0.19 * k));
            c.fillStyle = [col, core, '#fffbe1'][k];
            c.fill();
          }
          for (let k = 0; k < 7; k++) {
            const f = (time * 3 + k * 0.21) % 1,
              dy = sin(k * 10.12) * r * (f * 0.82 + 0.76);
            if (fire) {
              oval(-f * distance, dy, (1 - f) * r * 0.54, (1 - f) * r * 0.2, k % 2 ? core : col);
            } else {
              c.beginPath();
              c.moveTo(-f * distance, dy);
              c.lineTo(-f * distance + r * 0.6, dy * 0.48);
              c.lineTo(-f * distance + r * 0.4, dy * 0.86);
              c.lineTo(-f * distance + r * 0.8, dy * 0.55);
              c.strokeStyle = k % 2 ? core : '#fff';
              c.lineWidth = r * 0.084;
              c.stroke();
            }
          }
          for (const d of directions)
            group(
              0,
              0,
              0,
              () => {
                if (fire) {
                  draw('M-6 8Q-13 6 -21 12L-18 8L-31 10Q-25 3 -14 3Q-17 1 -22 1Q-16 -3 -9 -1Z', col);
                  draw('M-6 7Q-12 4 -16 8L-15 6L-22 7Q-16 3 -8 2Z', core);
                } else {
                  const arc = 'M4 8L-4 14L-6 10L-15 12L-13 7L-26 9L-17 6';
                  draw(arc, null, col, 2.4);
                  draw(arc, null, '#ddffff', 1);
                }
              },
              Math.min(r * 0.1, distance * 0.025),
              r * 0.1 * d * (1 + 0.09 * sin(49 * time + d))
            );
          oval(0, 0, r, r, col);
          oval(0, 0, r * 0.83, r * 0.83, core);
          oval(r * 0.09, -r * 0.06, r * 0.64, r * 0.64, '#fffdeb');
          if (big || active('crit')) star(0, 0, r * 0.58, sun, time * 6, '#f07e09', r * 0.053);
          else
            group(
              0,
              0,
              -angle,
              () => {
                if (fire) {
                  draw('M-3 -10Q6 -6 4 0L7 -3Q11 8 0 10Q-10 9 -7 -4L-5 0Q0 -4 -3 -10', col);
                  draw('M0 -3Q9 8 0 10Q-6 9 0 -3', core);
                } else draw('M4 -11L-8 1H-1L-4 11L8 -2H1Z', blue);
              },
              r / 15,
              r / 15
            );
        },
        dir,
        1
      );
    }

    function burst(cx, cy, p, col, big) {
      const size = monster * (big ? 0.93 : 0.62);
      const r = size * (1 - Math.pow(1 - p, 3));
      c.save();
      c.globalAlpha *= 1 - p * p;
      glow(cx, cy, size * 0.85, col, 1 - p);
      glow(cx, cy, size * 0.65, '#ffffff', clamp(1 - 3 * p));
      if ((big || active('crit')) && p < 0.5) {
        const rays = big ? 16 : 9;
        c.save();
        c.globalAlpha *= 1 - 2 * p;
        for (let i = 0; i < rays; i++) {
          const k = i % 2 === 0;
          group(
            cx,
            cy,
            0.2 + (i * tau) / rays,
            () => {
              draw('M0 0L1 -8L19 1L1 7Z', k ? sun : '#fffeb0');
              draw('M0 0L1 -3L12 1L1 4Z', '#fff');
            },
            r * (k ? 0.041 : 0.029),
            size * 0.0023
          );
        }
        c.restore();
      }
      oval(cx, cy, r, r * 0.8, null, col, size * 0.049 * (1 - p));
      oval(cx, cy, r, r * 0.8, null, '#fff9cb', size * 0.02 * (1 - p));
      const count = big ? 28 : 14;
      for (let i = 0; i < count; i++) {
        const a = (i * tau) / count;
        const distance = r * (0.67 + (0.44 * (sin(i * 71) + 1)) / 2);
        const x = cx + distance * cos(a),
          y = cy + distance * sin(a) * 0.69;
        if (i % 3 === 0) {
          star(x, y, size * (0.063 - 0.03 * p), colors[i % 5], i + p * 5, '#fff', size * 0.008);
        } else {
          const width = (1 - p) * size * 0.045;
          oval(x, y, width, width * 0.19, i % 2 ? '#fff' : '#ffea63', null, 0, a);
        }
      }
      c.restore();
    }

    function shard(x, y) {
      const p = calm ? 1 : clamp((elapsed - 0.31) / 0.3);
      if (!p) return;
      const rise = 1 - Math.pow(1 - p, 3);
      const s = monster * 0.005 * rise;
      group(
        x,
        y - monster * 0.39 * rise,
        -0.55 * (1 - p),
        () => {
          glow(0, 0, 43, '#fffbc5', 0.95);
          draw('M0 -24L16 -4L0 24L-16 -4Z', '#0ccbf5', '#fffde0', 4);
          draw('M0 -24L16 -4H7Z', '#a9fffb');
          draw('M0 -24L-7 -4H7Z', '#e4ffff');
          draw('M-16 -4H-7L0 24Z', '#177af8');
          draw('M16 -4H7L0 24Z', '#7029c2');
          draw('M-7 -4H7L0 24Z', '#3d8bff');
          draw('M0 -24L16 -4L0 24L-16 -4Z', null, '#1956b2', 1.7);
          glint(10, -10, 9 + sin(time * 8) * 2);
          glint(-20, 5, 6);
        },
        s,
        s
      );
    }

    function effects(cy) {
      if (won && enemy !== 3) shard(w * 0.5, cy);
      if (!event) return;
      const { strike, impact, damage } = event;
      const big = active('ultimate');
      const x = w * 0.5;
      if (!calm) {
        if (strike && elapsed < impact) {
          for (let i = 0; i < 2; i++) if (onSide(i)) bolt(i, (elapsed / impact) ** 1.27, cy);
        }
        if (strike || active('rage') || active('win')) {
          const start = won ? 0.22 : impact;
          const p = (elapsed - start) / (big || won ? 0.63 : 0.42);
          if (p >= 0 && p < 1) burst(x, cy, p, won || big ? sun : rage && !strike ? pink : colors[event.side], big || won);
        }
        if (won) {
          glow(x, cy, monster * 0.76, '#fff888', clamp(1 - Math.abs(elapsed - 0.31) * 3.4));
          for (let i = 0; i < 66; i++) {
            const f = elapsed * 1.3 + (i % 11) * 0.076;
            const y = (f - 1) * h;
            const dx = sin(i * 8.3 + f * 4) * monster * 0.068;
            group(w * ((i * 0.618) % 1) + dx, y, f * 6 + i, () => {
              c.fillStyle = colors[i % 6];
              c.fillRect(0, 0, hero * 0.056, hero * 0.025 * cos(f * 10));
            });
          }
        }
      }
      if (damage > 0 && (calm || elapsed >= impact)) {
        const p = calm ? 0.36 : clamp((elapsed - impact) / (0.57 + (big ? 0.06 : 0)));
        const y = Math.max(h * 0.294, cy - monster * (0.11 + 0.19 * Math.sqrt(p)));
        group(x, y, -0.065, () => {
          c.globalAlpha = clamp((1 - p) * 4);
          const size = Math.max(26, monster * (0.17 + (big ? 0.05 : 0) + 0.069 * Math.max(0, 1 - p * 3)));
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = 'italic 1000 ' + size + 'px Arial, sans-serif';
          c.strokeStyle = '#502033';
          c.lineWidth = size * 0.145;
          c.strokeText('-' + damage, 0, size * 0.077);
          c.strokeText('-' + damage, 0, 0);
          c.fillStyle = shade(-size * 0.38, size * 0.77, '#fff', '#fff18c', '#ffac00');
          c.fillText('-' + damage, 0, 0);
        });
      }
    }

    function paint() {
      if (!w || !h || disposed) return;
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      forest();
      if (!calm && (active('ultimate') || active('rage'))) {
        c.fillStyle = 'rgba(20,12,58,' + 0.39 * sin(Math.PI * clamp(elapsed / 0.84)) + ')';
        c.fillRect(0, 0, w, h);
      }
      const cy = opponent();
      heroes();
      effects(cy);
    }
    function request() {
      if (!disposed && !paused && !frame && (!calm || event)) frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      frame = 0;
      if (paused || disposed) return;
      const dt = previous ? (now - previous) * 0.001 : 0;
      if (dt === 0 || dt >= (calm ? 0.075 : event ? 0.014 : 0.031)) {
        previous = now;
        if (!calm) time += Math.min(dt, 0.08);
        if (event) {
          elapsed += dt;
          if (elapsed >= event.duration) event = null;
        }
        paint();
      }
      request();
    }
    function resize() {
      w = container.clientWidth;
      h = container.clientHeight;
      if (!w || !h) return;
      scale = Math.min(window.devicePixelRatio || 1, 2, 2800 / w);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      hero = Math.min(h * 0.609, w * 0.286);
      monster = Math.min(h * (enemy === 3 ? 0.819 : 0.782), w * 0.396);
      gap = Math.min(w * 0.314, h * 1.19);
      floor = Math.min(0.87 * h, 0.556 * h + monster * 0.45);
      paint();
      request();
    }
    function pause(value) {
      paused = !!value;
      if (paused) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        previous = 0;
        request();
      }
    }
    function setCalm(value) {
      calm = !!value;
      paint();
      request();
    }
    function action(type, side = 2, damage = 0) {
      if (disposed) return;
      if (type === 'rage') rage = true;
      if (type === 'win') won = true;
      const big = type === 'ultimate';
      const strike = ['hit', 'crit', 'combo', 'ultimate'].includes(type);
      const impact = strike ? (big ? 0.43 : 0.24) : 0;
      event = { type, side, damage, strike, impact, duration: won || big || type === 'rage' ? 1.08 : 0.82 };
      elapsed = 0;
      previous = performance.now();
      paint();
      request();
    }
    function destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      picture.onload = null;
      canvas.remove();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    if (typeof media !== 'undefined' && media.forest) {
      picture.onload = paint;
      picture.src = new URL(media.forest, document.baseURI).href;
    }
    resize();
    return { action, pause, setCalm, destroy };
  }

  Object.assign(window, { QuestScene, drawQuestActor });
})();
