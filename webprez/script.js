const TOTAL_INFO_SLIDES = 12;

const slides = document.querySelectorAll('.slide');
const scene = document.getElementById('scene');
const bridge = document.getElementById('bridge');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const counter = document.getElementById('counter');
const progressFill = document.getElementById('progress-fill');

let current = 0;
let zoomed = false;
// ===== Настройки камеры =====
const ZOOM = 1.9;        // было 1.6 — приближение
const VIEW_START = 6;    // % ширины сцены: левый край кадра на слайде 1 (больше = мост начинается правее)
const VIEW_END_GAP = 6;  // % отступа от правого края сцены на слайде 12 (больше = мост заканчивается левее)
const CAMERA_Y = 45;   // % высоты: меньше = мост ниже на экране (было 85)
scene.style.transformOrigin = `0 ${CAMERA_Y}%`;
// ===== Мост: точные координаты на холсте 1920×1080 (из withmost.png) =====
const REF_W = 1920, REF_H = 1080;
const BRIDGE_Y = 711;
const SEG_H = 28;
const SEG = [   // x — левый край, w — ширина (в пикселях холста 1920×1080)
  { x: 491,  w: 103 },  // 1
  { x: 594,  w: 69  },  // 2
  { x: 662,  w: 80  },  // 3
  { x: 735,  w: 76  },  // 4
  { x: 809,  w: 80  },  // 5
  { x: 882,  w: 76  },  // 6
  { x: 956,  w: 80  },  // 7
  { x: 1029, w: 76  },  // 8
  { x: 1103, w: 80  },  // 9
  { x: 1176, w: 146 },  // 10
  { x: 1315, w: 76  },  // 11
  { x: 1389, w: 105 },  // 12
];

// Сегменты моста — картинки 1.png … 12.png
for (let i = 1; i <= TOTAL_INFO_SLIDES; i++) {
  const img = document.createElement('img');
  img.src = `src/${i}.png`;
  img.className = 'bridge-segment';
  img.dataset.segment = i;
  img.alt = '';
  bridge.appendChild(img);
}
const segments = document.querySelectorAll('.bridge-segment');

function layoutBridge() {
  const W = scene.offsetWidth, H = scene.offsetHeight;
  const k  = Math.max(W / REF_W, H / REF_H);      // как object-fit: cover у фона
  const ox = (W - REF_W * k) / 2;
  const oy = (H - REF_H * k) / 2;

  segments.forEach((seg, i) => {
    const s = SEG[i];
    seg.style.left   = (ox + s.x * k) + 'px';
    seg.style.top    = (oy + BRIDGE_Y * k) + 'px';
    seg.style.width  = (s.w * k + 0.5) + 'px';    // +0.5px — чтобы не было волосяных швов
    seg.style.height = (SEG_H * k) + 'px';
  });
}

window.addEventListener('resize', layoutBridge);
layoutBridge();

function pad(n) { return String(n).padStart(2, '0'); }

function updateUI() {
  slides.forEach((s, i) => s.classList.toggle('active', i === current));

  counter.textContent = `${pad(current + 1)} / ${pad(slides.length)}`;
  prevBtn.disabled = (current === 0);
  nextBtn.disabled = false;

  const isBuild = current >= 1 && current <= slides.length - 2;
  if (isBuild) {
    scene.style.transform = `scale(${ZOOM}) translateX(${cameraShiftFor(current)}%)`;
    zoomed = true;
  } else {
    scene.style.transform = '';
    zoomed = false;
  }

  const isFinal = current === slides.length - 1;
  document.querySelector('.bg-with').classList.toggle('visible', isFinal);

  // сегменты строятся по порядку; на финале их заменяет withmost.png
  segments.forEach(seg => {
    seg.classList.toggle('visible', current >= Number(seg.dataset.segment) && !isFinal);
  });

  progressFill.style.width = (current / (slides.length - 1)) * 100 + '%';
}


function goTo(index) {
  if (index < 0 || index >= slides.length) return;
  current = index;
  updateUI();
}

function next() {
  if (current === slides.length - 1) {
    segments.forEach(seg => seg.classList.remove('visible'));
    document.querySelector('.bg-with').classList.remove('visible');
    scene.style.transform = '';
    zoomed = false;
    setTimeout(() => goTo(0), 400);
    return;
  }
  goTo(current + 1);
}

function prev() {
  if (current > 0) goTo(current - 1);
}

nextBtn.addEventListener('click', next);
prevBtn.addEventListener('click', prev);

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
    e.preventDefault();
    next();
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault();
    prev();
  }
});

function cameraShiftFor(slideIndex) {
  if (slideIndex === 0 || slideIndex === slides.length - 1) return 0;
  const t = (slideIndex - 1) / (slides.length - 3);   // 0 … 1 для слайдов 1..12
  const maxLeft = 100 - 100 / ZOOM;                   // самое правое положение кадра при таком зуме
  const left = VIEW_START + t * (maxLeft - VIEW_END_GAP - VIEW_START);
  return -left;
}

updateUI();

// ===== Птицы =====
const BIRD_COUNT = 6;

const BIRD_SVG = `
<svg viewBox="0 0 40 20" aria-hidden="true">
  <path class="wing wing-l" d="M20 10 Q12 3 3 7" />
  <path class="wing wing-r" d="M20 10 Q28 3 37 7" />
</svg>`;

function rand(a, b) { return a + Math.random() * (b - a); }

function spawnBird(bird, first) {
  const W = window.innerWidth, H = window.innerHeight;
  const w = rand(18, 36);                          // размер, px
  const fromLeft = Math.random() < 0.5;
  const y = rand(0.10, 0.40) * H;                  // высота полёта
  const drift = rand(-0.10, 0.10) * H;             // набирает или теряет высоту
  const dur = rand(12000, 22000) * (30 / w);       // мелкие — медленнее

  bird.style.width = w + 'px';
  bird.style.height = (w / 2) + 'px';
  bird.style.top = y + 'px';
  bird.style.setProperty('--flap', rand(0.35, 0.6).toFixed(2) + 's');

  const x0 = fromLeft ? -w - 20 : W + 20;
  const x1 = fromLeft ? W + 20 : -w - 20;

  const anim = bird.animate(
    [
      { transform: `translate(${x0}px, 0px)` },
      { transform: `translate(${x1}px, ${drift}px)` }
    ],
    { duration: dur, delay: first ? rand(0, 8000) : rand(500, 6000), easing: 'linear', fill: 'both' }
  );
  anim.onfinish = () => spawnBird(bird, false);
}

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const birdsLayer = document.createElement('div');
  birdsLayer.id = 'birds';
  document.body.appendChild(birdsLayer);

  for (let i = 0; i < BIRD_COUNT; i++) {
    const bird = document.createElement('div');
    bird.className = 'bird';
    bird.innerHTML = `<div class="bird-bob">${BIRD_SVG}</div>`;
    birdsLayer.appendChild(bird);

    // лёгкое покачивание вверх-вниз
    const a = rand(4, 12);
    bird.firstElementChild.animate(
      [
        { transform: `translateY(${-a}px) rotate(-4deg)` },
        { transform: `translateY(${a}px) rotate(4deg)` }
      ],
      { duration: rand(1800, 3200), direction: 'alternate', iterations: Infinity,
        easing: 'ease-in-out', delay: -rand(0, 3000) }
    );

    // у каждой птицы фаза взмахов своя
    bird.querySelectorAll('.wing').forEach(w => w.style.animationDelay = `-${rand(0, 0.5).toFixed(2)}s`);

    spawnBird(bird, true);
  }
}


// ===== График проблем (слайд 1) =====
// Меняйте только числа/названия: порядок столбиков сортируется сам
const PROBLEMS = [
  { name: 'Цена, растущие тарифы',          value: 35 },
  { name: 'Слабая / платная техподдержка',  value: 22 },
  { name: 'Техсбои и нестабильность',        value: 28 },
  { name: 'Ограничения функционала',         value: 30 },
  { name: 'Утечки данных',                   value: 58 },
].sort((a, b) => a.value - b.value);

(function renderProblemChart() {
  const root = document.getElementById('problem-chart');
  if (!root) return;

  const MAX = 60;                                   // верх шкалы, %
  const maxVal = Math.max(...PROBLEMS.map(p => p.value));

  const grid = [60, 40, 20, 0]
    .map(v => `<div class="chart-line"><span>${v}%</span></div>`).join('');

  const bars = PROBLEMS.map((p, i) => `
    <div class="bar-col">
      <div class="bar-area">
        <div class="bar${p.value === maxVal ? ' top' : ''}" style="--v:${p.value / MAX * 100}%; --i:${i}">
          <span class="bar-val">${p.value}%</span>
        </div>
      </div>
      <div class="bar-label">${p.name}</div>
    </div>`).join('');

  root.innerHTML = `<div class="chart-grid">${grid}</div><div class="chart-bars">${bars}</div>`;
})();

// ===== График «Экономика проекта» (слайд 6) =====
(function renderEconChart() {
  const root = document.getElementById('econ-chart');
  if (!root) return;

  const VW = 1000, VH = 284;
  const M = { l: 60, r: 14, t: 8, b: 36 };
  const X0 = 40, X1 = 185, Y0 = 65, Y1 = 142;      // диапазоны осей Q и P
  const PW = VW - M.l - M.r, PH = VH - M.t - M.b;
  const sx = q => M.l + (q - X0) / (X1 - X0) * PW;
  const sy = p => M.t + (Y1 - p) / (Y1 - Y0) * PH;

  const C = { dBase: '#ffffff', sBase: '#c8c8d0', dReg: '#7ee2a8', sSaas: '#ffd479', comb: '#c3a6ff' };

  // Линии: a и b — крайние точки [Q, P]
  const LINES = [
    { name: 'Спрос (база)',                      f: 'Qd = 250 − 1,5P', c: C.dBase, dash: false, a: [55, 130], b: [145, 70],  d: 0.5 },
    { name: 'Предложение (база)',                f: 'Qs = 2,5P − 150', c: C.sBase, dash: false, a: [40, 76],  b: [175, 130], d: 0.65 },
    { name: 'Спрос (регулирование, R=14)',       f: 'Qd = 256 − 1,5P', c: C.dReg,  dash: true,  a: [61, 130], b: [151, 70],  d: 1.3 },
    { name: 'Предложение (дешёвые SaaS, C=45)',  f: 'Qs = 2,5P − 145', c: C.sSaas, dash: true,  a: [40, 74],  b: [180, 130], d: 1.45 },
  ];

  // Точки равновесия; dx/dy — смещение подписи в пикселях от точки
  const POINTS = [
    { q: 100,     p: 100,    c: C.dBase, text: 'База P*=100; Q*=100',                 anchor: 'end',    dx: -58, dy: 2,   d: 1.0 },
    { q: 103.75,  p: 101.5,  c: C.dReg,  text: 'Регул. P*=101,5; Q*=103,75',          anchor: 'middle', dx: 0,   dy: -42, d: 1.8 },
    { q: 101.875, p: 98.75,  c: C.sSaas, text: 'SaaS-предл. P*=98,75; Q*=101,875',    anchor: 'middle', dx: -60, dy: 62,  d: 1.95 },
    { q: 105.625, p: 100.25, c: C.comb,  text: 'Комбинир. P*=100,25; Q*=105,625',     anchor: 'start',  dx: 112, dy: 8,   d: 2.1 },
  ];

  // сетка и подписи осей
  let svg = '';
  for (let p = 70; p <= 130; p += 10) {
    const y = sy(p);
    svg += `<line class="eg" x1="${M.l}" x2="${VW - M.r}" y1="${y}" y2="${y}"/>`;
    svg += `<text class="et" x="${M.l - 8}" y="${y}" text-anchor="end" dominant-baseline="central">${p}</text>`;
  }
  for (let q = 40; q <= 180; q += 20) {
    const x = sx(q);
    svg += `<line class="eg" x1="${x}" x2="${x}" y1="${M.t}" y2="${M.t + PH}"/>`;
    svg += `<text class="et" x="${x}" y="${M.t + PH + 15}" text-anchor="middle">${q}</text>`;
  }
  svg += `<line class="ea" x1="${M.l}" x2="${M.l}" y1="${M.t}" y2="${M.t + PH}"/>`;
  svg += `<line class="ea" x1="${M.l}" x2="${VW - M.r}" y1="${M.t + PH}" y2="${M.t + PH}"/>`;
  svg += `<text class="eat" x="${M.l + PW / 2}" y="${VH - 5}" text-anchor="middle">Q — условный объём (100 = база 2025)</text>`;
  svg += `<text class="eat" transform="translate(13 ${M.t + PH / 2}) rotate(-90)" text-anchor="middle">P — индекс цены (100 = база 2025)</text>`;

  // легенда (в свободной полосе над линиями)
  svg += LINES.map((l, i) => {
    const x = M.l + 12 + (i >= 2 ? 470 : 0);
    const y = 17 + (i % 2) * 17;
    return `<g class="econ-fade" style="--d:0.3s">
      <line x1="${x}" x2="${x + 24}" y1="${y}" y2="${y}" stroke="${l.c}" stroke-width="2.6"${l.dash ? ' stroke-dasharray="6 4"' : ''}/>
      <text class="el" x="${x + 32}" y="${y}" dominant-baseline="central">${l.name}: ${l.f}</text>
    </g>`;
  }).join('');

  // линии
  svg += LINES.map(l =>
    `<line class="econ-fade" style="--d:${l.d}s" x1="${sx(l.a[0])}" y1="${sy(l.a[1])}" x2="${sx(l.b[0])}" y2="${sy(l.b[1])}"
       stroke="${l.c}" stroke-width="2.6" stroke-linecap="round"${l.dash ? ' stroke-dasharray="7 5"' : ''}/>`
  ).join('');

  // подписи + точки
  svg += POINTS.map((pt, i) => `
    <g class="econ-fade econ-lbl" data-i="${i}" style="--d:${pt.d}s">
      <line class="ld" stroke="${pt.c}"/>
      <rect rx="4" stroke="${pt.c}"/>
      <text class="el-lbl"></text>
    </g>
    <circle class="econ-pt" cx="${sx(pt.q)}" cy="${sy(pt.p)}" r="6" fill="${pt.c}" stroke="#111114" stroke-width="1.5" style="--d:${pt.d}s"/>`
  ).join('');

  root.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" role="img" aria-label="График спроса и предложения">${svg}</svg>`;

  // рамки подписей подгоняем под реальную ширину текста
  root.querySelectorAll('.econ-lbl').forEach(g => {
    const pt = POINTS[g.dataset.i];
    const px = sx(pt.q), py = sy(pt.p);
    const t = g.querySelector('text');
    t.textContent = pt.text;
    t.setAttribute('x', px + pt.dx);
    t.setAttribute('y', py + pt.dy);
    t.setAttribute('text-anchor', pt.anchor);
    t.setAttribute('dominant-baseline', 'central');
    const b = t.getBBox();
    const rx = b.x - 6, ry = b.y - 3, rw = b.width + 12, rh = b.height + 6;
    const r = g.querySelector('rect');
    r.setAttribute('x', rx); r.setAttribute('y', ry);
    r.setAttribute('width', rw); r.setAttribute('height', rh);
    const l = g.querySelector('line');
    l.setAttribute('x1', px); l.setAttribute('y1', py);
    l.setAttribute('x2', Math.min(Math.max(px, rx), rx + rw));
    l.setAttribute('y2', Math.min(Math.max(py, ry), ry + rh));
  });
})();