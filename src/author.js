(function () {
  'use strict';

  const profile = document.querySelector('.profile-icon');
  const icon = profile.querySelector('img');
  const stage = document.getElementById('author-animation');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!stage.showModal || !ctx?.roundRect) return;

  function whenLoaded(image, size, callback) {
    function enable() {
      if (image.naturalWidth === size && image.naturalHeight === size) callback();
    }
    if (image.complete) enable();
    else image.addEventListener('load', enable, { once: true });
  }

  function ease(t) {
    const u = Math.min(1, Math.max(0, t));
    return u * u * (3 - 2 * u);
  }

  // 原画の3体を一緒に切り抜き、上端で見切れている緑の頭を補う。
  const outline = new Path2D(
    'M169 0H258V14H238L245 44L291 45V100H255V129H264L270 146L350 150V245L287 258V267L314 352L304 349V365L275 376V367' +
      'L261 371V380L230 390V380L215 385L188 377L183 397L150 391L156 368L142 361V289L129 292L56 275V164L174 153V103H131V43H192V12H169Z',
  );

  function drawTatt(x, y, size, amount) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 400, size / 400);
    ctx.translate(-200, -400);
    if (amount < 1) {
      ctx.globalAlpha = 1 - amount;
      ctx.drawImage(icon, 0, 0);
    }
    ctx.globalAlpha = amount;
    ctx.fillStyle = '#00bb00';
    ctx.fillRect(169, -21, 89, 22);
    ctx.fillStyle = '#058700';
    ctx.fillRect(169, -21, 22, 22);
    ctx.fillStyle = '#004800';
    ctx.fillRect(202, -12, 4, 10);
    ctx.fillRect(241, -11, 4, 10);
    ctx.clip(outline);
    ctx.globalAlpha = 1;
    ctx.drawImage(icon, 0, 0);
    ctx.restore();
  }

  function sparkle(x, y, r, t) {
    const a = Math.sin(ease(t) * Math.PI);
    if (a < 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r * a, r * a);
    ctx.fillStyle = '#f1a200';
    ctx.beginPath();
    ctx.moveTo(0, -1);
    for (let i = 0; i < 4; i++) {
      ctx.quadraticCurveTo(0, 0, 1, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill();
    ctx.restore();
  }

  function play(event, image, scene) {
    if (stage.open) return;
    const rect = image.getBoundingClientRect();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced = motion.matches;
    const controller = new AbortController();
    const { signal } = controller;
    stage.classList.toggle('from-pointer', event.detail > 0);
    stage.setAttribute('aria-label', scene.label);
    stage.showModal();
    const { clientWidth: width, clientHeight: height } = canvas;
    const density = Math.min(window.devicePixelRatio, 3, 2560 / Math.max(width, height));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const scale = Math.min(width / scene.width, height / scene.height, scene.zoom);
    const left = (width - scene.width * scale) / 2;
    const top = (height - scene.height * scale) / 2;
    const origin = {
      image,
      x: (rect.left + rect.width / 2 - left) / scale,
      bottom: (rect.bottom - top) / scale,
      size: rect.width / scale,
    };
    const start = performance.now();
    image.style.visibility = 'hidden';
    stage.addEventListener('click', stop, { signal });
    stage.addEventListener('cancel', stop, { signal });
    stage.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Tab') stop();
      },
      { signal },
    );
    motion.addEventListener('change', stop, { signal });
    document.addEventListener('visibilitychange', stop, { signal });
    // キーボードでのフォーカス移動に伴う、再生前の遅延したscrollイベントは無視する。
    const startScrollX = window.scrollX;
    const startScrollY = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        if (window.scrollX !== startScrollX || window.scrollY !== startScrollY) stop();
      },
      { signal },
    );
    for (const type of ['pagehide', 'resize', 'orientationchange']) window.addEventListener(type, stop, { signal });
    let frame;
    tick(start);

    function tick(now) {
      const elapsed = Math.max(0, (now - start) / 1000);
      if (elapsed >= scene.duration) return stop();
      const t = reduced ? scene.still : elapsed;
      const amount = ease(Math.min(t, scene.duration - t) / 0.38);
      stage.style.backgroundColor = 'rgba(255,255,255,' + amount + ')';
      ctx.save();
      ctx.scale(density, density);
      ctx.clearRect(0, 0, width + 1, height + 1);
      ctx.translate(left, top);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      scene.draw(t, amount, origin);
      ctx.restore();
      frame = reduced ? setTimeout(stop, 1800) : requestAnimationFrame(tick);
    }

    function stop() {
      if (reduced) clearTimeout(frame);
      else cancelAnimationFrame(frame);
      controller.abort();
      image.style.removeProperty('visibility');
      stage.close();
      canvas.width = 0;
    }
  }

  const authorScene = {
    width: 716,
    height: 474,
    zoom: 1.26,
    duration: 6.92,
    still: 5.73,
    label: stage.getAttribute('aria-label'),
    draw: drawAuthor,
  };

  function drawAuthor(t, amount, origin) {
    ctx.save();
    ctx.globalAlpha = amount;
    draw(t, amount);
    ctx.restore();
    if (amount < 1) {
      // 開始時と終了時は作者欄のアイコンの位置と大きさに合わせる。
      const end = t > authorScene.duration / 2;
      const cx = mix(origin.x, 358, amount);
      const bottom = mix(origin.bottom, end ? 249 : 313, amount);
      const size = mix(origin.size, end ? 168 : 100, amount);
      if (end) drawTatt(cx, bottom, size, amount);
      else {
        ctx.globalAlpha = 1 - amount;
        ctx.drawImage(icon, cx - size / 2, bottom - size, size, size);
      }
    }
  }

  const mix = (a, b, u) => a + (b - a) * u;
  const step = (t, from, to) => ease((t - from) / (to - from));
  const ink = '#132e4a';
  const colors = ['#ce3f50', '#295aaa', '#087969'];
  const jumpStart = 4.75;

  function box(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function oval(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function paint(d, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  }

  // しりとりの3語を絵で区切る。カードがペアになる前に絵だけ退場する。
  function octopus(t) {
    const coral = '#f75d56';
    ctx.rotate(Math.sin(6 * t) * 0.07);
    for (let i = 0; i < 8; i++) {
      const x = i - 3.5;
      oval(11 * x, 20 + 11 * Math.cos(x * 0.55) + 3 * Math.sin(8 * t + i * 1.6), 8, 9, i % 2 ? '#e84849' : coral);
    }
    oval(0, -5, 36, 36, coral);
    oval(-14, -28, 7, 3, '#ffb7a2');
    for (const dir of [-1, 1]) {
      oval(dir * 15, -5, 3.4, 5.1, ink);
      oval(dir * 24, 4, 5, 2.7, '#ff9d8a');
    }
    oval(0, 9, 10, 8, '#ffb195');
    oval(0, 9, 5, 4, '#9b3648');
  }

  function topToy(t) {
    ctx.translate(0, 41);
    ctx.rotate(0.14 * Math.sin(8 * t) + 0.12);
    ctx.translate(0, -41);
    box(-4, 22, 8, 19, 4, ink);
    paint('M-43 -9 Q-38 19 0 33 Q38 19 43 -9Z', '#19458f');
    paint('M-41 -4 Q-40 4 -33 10 Q0 24 33 10 Q40 4 41 -4Z', '#ffd047');
    oval(0, -9, 43, 17, '#397ae1');
    oval(0, -9, 32, 12, '#f8fcff');
    oval(0, -9, 24, 9, '#ffbf33');
    ctx.save();
    ctx.translate(0, -9);
    ctx.scale(1, 0.38);
    ctx.rotate(t * 12);
    paint('M-24 0L0 -5L24 0L0 5Z', '#ef644a');
    ctx.restore();
    box(-5, -42, 10, 37, 4, ink);
    oval(0, -41, 5, 2, '#6e92c8');
  }

  function mat() {
    paint('M-50 10L-7 -26L54 -12L54 -5L12 34L-50 18Z', '#086958');
    paint('M-50 10L-7 -26L54 -12L12 27Z', '#43c2a3');
    paint('M-45 6L-43 4L19 21L17 23Z M-38 0L-36 -2L26 15L24 17Z', '#d7fff1');
    paint('M-9 -25L40 -12L34 -6L-15 -18Z', '#239e8c');
    ctx.rotate(0.245);
    box(-19, -38, 64, 33, 8, '#17a58d');
    box(-15, -34, 55, 6, 3, '#59d7b7');
    oval(44, -21, 13, 16.5, '#086958');
    oval(44, -21, 10, 13, '#81ecd0');
    oval(44, -21, 6, 9, '#08786b');
    oval(44, -21, 3, 5, '#44c8aa');
  }

  const pictures = [octopus, topToy, mat];
  function illustrate(t) {
    pictures.forEach((illustration, i) => {
      const u = step(t, 0.66 + i * 0.18, 1.03 + i * 0.18) * (1 - step(t, 2.24 + i * 0.04, 2.52 + i * 0.04));
      if (!u) return;
      ctx.save();
      ctx.globalAlpha *= u;
      ctx.translate([118, 316, 556][i], 157 + (t < 2 ? -27 : 27) * (u - 1));
      ctx.scale(u, u);
      oval(0, 52, 34, 5, '#173a6420');
      ctx.translate(0, i === 1 ? 11 : 3 * Math.sin(5 * t + i));
      illustration(t);
      ctx.restore();
    });
  }

  // 紙の厚みと細い二重枠を残し、ペアに選ばれた札をツールのアイコンと同じ黄色にする。
  function card(letter, group, x, y, scale, tilt, face, gold) {
    if (scale < 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale * Math.abs(face), scale);
    const rim = gold ? '#c48716' : colors[group];
    box(-39, -47, 78, 111, 11, '#15386018');
    box(-39, -51, 78, 110, 11, face < 0 ? '#214479' : rim);
    box(-39, -55, 78, 111, 11, face < 0 ? '#244e91' : rim);
    box(-36.5, -52.5, 73, 106, 9, face < 0 ? '#4174bf' : gold ? '#ffdf58' : '#fffefa');
    if (face < 0) {
      box(-32, -48, 64, 97, 6, '#a3c6fc');
      box(-30, -46, 60, 93, 5, '#3368ae');
      paint('M0 -19L16 0L0 19L-16 0Z', '#ffdf58');
    } else {
      const color = gold ? ink : rim;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(25 * side, 40 * side);
        paint('M0 -5L4 0L0 5L-4 0Z', color);
        ctx.restore();
      }
      ctx.fillStyle = color;
      ctx.font = 'bold 54px "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", sans-serif';
      ctx.fillText(letter, 0, -1);
    }
    ctx.restore();
  }

  // 2枚が浮き、中央でぴったり重なったところで星に変わる。
  function pair(t, letter, x, y, size, halfGap) {
    if (t < 0 || t > 1.17) return;
    const lift = step(t, 0, 0.29);
    const hit = step(t, 0.42, 0.71);
    const gap = mix(halfGap, 57 * size, lift) * (1 - hit);
    const cy = y - (96 * lift + 34 * hit) * size;
    const s = size * (1 + 0.15 * lift) * (1 - step(t, 0.73, 0.89));
    for (const dir of [-1, 1]) {
      card(letter, 0, x + dir * gap, cy, s, dir * 0.12 * lift * (1 - hit), 1, true);
    }
    const spread = step(t, 0.69, 1.15);
    if (spread > 0 && spread < 1) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.14;
        const r = (40 + 65 * spread) * size;
        sparkle(x + r * Math.cos(a), y - 130 * size + r * Math.sin(a), i % 2 ? 9 : 16, (t - 0.69) / 0.48);
      }
    }
  }

  function mascot(t) {
    const u = Math.min(1, (t - jumpStart) / 0.57);
    const bounce = Math.max(0, 1 - ((t - 5.42) / 0.1) ** 2);
    const y = 249 + 146 * (1 - u) - 410 * u * (1 - u) - 5 * bounce;
    drawTatt(358, y, 168 * step(u, 0, 0.33), 1);
    sparkle(249, 134, 22, (t - 5.12) / 1.02);
    sparkle(469, 166, 26, (t - 5.26) / 0.98);
    sparkle(227, 190, 10, (t - 5.35) / 0.82);
    sparkle(445, 94, 11, (t - 5.08) / 0.85);
  }

  const words = ['たこ', 'こま', 'まっと'];
  const letters = words.join('');
  const seven = [76, 160, 274, 358, 472, 556, 640];
  const five = [144, 251, 358, 465, 572];
  const three = [217, 358, 499];
  const first = 2.45;
  const second = 3.66;
  function draw(t, amount) {
    illustrate(t);
    const close1 = step(t, first + 0.8, first + 1.18);
    const close2 = step(t, second + 0.8, second + 1.23);
    const y = mix(299, 337, close2);
    const size = 1 + 0.24 * close1 + 0.39 * close2;
    if (t > jumpStart && amount === 1) mascot(t);
    for (let i = 0; i < letters.length; i++) {
      const letter = letters[i];
      if ((letter === 'こ' && t >= first) || (letter === 'ま' && t >= second)) continue;
      const group = i < 2 ? 0 : i < 4 ? 1 : 2;
      const u = step(t, 0.14 + i * 0.039, 0.71 + i * 0.039);
      const flip = step(t, 0.43 + group * 0.18, 0.83 + group * 0.18);
      const x5 = mix(seven[i], five[Math.max(0, i - 2)], close1);
      const x = mix(x5, three[Math.max(0, i - 4)], close2);
      card(
        letter,
        group,
        mix(358, x, u),
        y - 34 * (1 - u) - 62 * 4 * u * (1 - u),
        size * step(t, 0.14, 0.38),
        (i - 3) * 0.093 * (1 - u),
        -Math.cos(flip * Math.PI),
        close2 > 0.55,
      );
    }
    pair(t - first, 'こ', 217, 299, 1, 57);
    pair(t - second, 'ま', 304.5, 299, 1.24, 53.5);
  }

  // アイコンの黄色い「バ」の札。拡大しても文字と輪郭がぼやけないようパスで描く。
  const ba = new Path2D(
    'M-14 -21H-9Q-9 8 -28 26L-31 22Q-14 6 -14 -21 M7 -21H12Q14 6 27 21L23 25Q9 8 7 -21 M12 -23L15 -24L20 -16L17 -14Z M21 -25L24 -26L29 -18L26 -16Z',
  );
  function drawHeader(t, amount, origin) {
    const size = mix(origin.size, 228, amount);
    ctx.translate(mix(origin.x, 195, amount), mix(origin.bottom - origin.size / 2, 150, amount));
    ctx.scale(size / 152, size / 152);
    const open = step(t, 0.32, 0.85);
    const align = step(t, 0.54, 0.87) * (1 - step(t, 2.8, 3.12));
    const join = step(t, 1.08, 1.46);
    const vanish = step(t, 1.56, 1.76);
    const back = step(t, 2.92, 3.38);
    const spread = step(t, 1.49, 2.2);
    for (const dir of [-1, 1]) {
      let x = mix(18.5, 61, open) * (1 - join);
      let y = 37 * (1 - align);
      let tilt = 0.11 * open * (1 - join);
      let zoom = (1 + 0.12 * open + 0.14 * join) * (1 - vanish);
      let flip = 1;
      if (t > 1.87) {
        // 画面の左右から一枚ずつ裏向きで戻り、表を向いてから元の位置に収まる。
        const delay = dir > 0 ? 0.1 : 0;
        const enter = step(t - delay, 1.87, 2.65);
        x = mix(173, 61, enter) - 42.5 * back;
        y -= 21 * Math.sin(enter * Math.PI);
        tilt = 0.11 * (1 - back) - 0.44 * (1 - enter);
        zoom = (1.12 - 0.12 * back) * step(enter, 0, 0.24);
        flip = -Math.cos(Math.PI * step(enter, 0.62, 1));
      }
      if (!zoom) continue;
      ctx.save();
      ctx.translate(dir * x, dir * y - 7 * Math.sin(Math.PI * join));
      ctx.rotate(dir * tilt);
      ctx.scale(zoom * Math.abs(flip), zoom);
      const lift = open * (1 - back);
      if (lift) {
        box(-42.5, -35 + 10 * lift, 85, 70, 14, '#15386018');
        box(-42.5, -35 + 4 * lift, 85, 70, 14, '#ba8218');
      }
      box(-42.5, -35, 85, 70, 14, '#000');
      if (flip < 0) {
        box(-37.5, -30, 75, 60, 9, '#4174bf');
        box(-33, -26, 66, 52, 6, '#a3c6fc');
        box(-31, -24, 62, 48, 5, '#3368ae');
        paint('M0 -16L14 0L0 16L-14 0Z', '#ffdf58');
      } else {
        box(-37.5, -30, 75, 60, 9, '#fff200');
        ctx.fillStyle = '#000';
        ctx.fill(ba);
      }
      ctx.restore();
    }
    if (amount < 1) {
      ctx.globalAlpha = 1 - ease(amount / 0.75);
      ctx.drawImage(origin.image, -76, -76, 152, 152);
    }
    if (spread > 0 && spread < 1) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.18;
        const r = 37 + 49 * spread;
        sparkle(r * Math.cos(a), r * Math.sin(a), i % 2 ? 8 : 14, spread);
      }
    }
  }

  const headerScene = {
    width: 390,
    height: 300,
    zoom: 1.6,
    duration: 3.8,
    still: 0.96,
    label: '2枚の「バ」の札が重なって消え、左右から戻ってきます',
    draw: drawHeader,
  };

  whenLoaded(icon, 400, () => {
    profile.disabled = false;
    profile.addEventListener('click', (event) => play(event, icon, authorScene));
  });

  const headerIcon = document.querySelector('.page-header img');
  whenLoaded(headerIcon, 152, () => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'header-icon';
    button.setAttribute('aria-label', '「バ」のペアのアニメーションを再生');
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', (event) => play(event, headerIcon, headerScene));
    headerIcon.replaceWith(button);
    button.append(headerIcon);
  });
})();
