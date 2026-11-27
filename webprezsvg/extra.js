// ============================================================
//  EXTRA — счётчик чисел (слайд 4: 11,98%).
//  Не зависит от script.js: сам следит за сменой активного слайда.
//  Любой элемент с data-count="число" и data-decimals="знаков"
//  будет «набегать» от нуля при появлении слайда.
// ============================================================
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fmt = (v, d) => v.toFixed(d).replace('.', ',');

  function run(el) {
    const to = parseFloat(el.dataset.count);
    const d = parseInt(el.dataset.decimals || '0', 10);
    const dur = 1400;

    const token = (el._tk = (el._tk || 0) + 1);   // отменяет прошлый запуск
    if (reduce) { el.textContent = fmt(to, d); return; }

    const t0 = performance.now() + 500;           // ждём, пока карточка выедет
    el.textContent = fmt(0, d);

    (function tick(now) {
      if (el._tk !== token) return;
      const t = Math.min(Math.max((now - t0) / dur, 0), 1);
      const e = 1 - Math.pow(1 - t, 3);           // ease-out
      el.textContent = fmt(to * e, d);
      if (t < 1) requestAnimationFrame(tick);
    })(t0);
  }

  document.querySelectorAll('.slide').forEach(slide => {
    const els = slide.querySelectorAll('[data-count]');
    if (!els.length) return;

    let was = slide.classList.contains('active');
    new MutationObserver(() => {
      const now = slide.classList.contains('active');
      if (now && !was) els.forEach(run);
      was = now;
    }).observe(slide, { attributes: true, attributeFilter: ['class'] });
  });
})();


// ============================================================
//  Масштаб интерфейса для больших экранов (см. extra.css)
//  До 1920×1080 (в CSS-пикселях) коэффициент = 1, ничего не меняется.
//  Выше — слайды увеличиваются пропорционально экрану.
// ============================================================
(function () {
  const BASE_W = 1920, BASE_H = 1080;   // размер, до которого масштаб не нужен
  const MAX_SCALE = 4;
  const root = document.documentElement;

  function fit() {
    let s = 1;
    if (window.innerWidth >= 900) {     // телефоны не трогаем
      s = Math.min(window.innerWidth / BASE_W, window.innerHeight / BASE_H);
      s = Math.min(Math.max(s, 1), MAX_SCALE);
    }
    root.style.setProperty('--ui-s', s.toFixed(4));
  }

  fit();
  window.addEventListener('resize', fit);
})();
