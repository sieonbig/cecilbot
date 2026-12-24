// 결과 예시 슬라이드, 명령어 필(일반/관리자), 휠 피커
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var behavior = reduce ? 'auto' : 'smooth';
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- 슬라이드 ---------- */
  var slider = document.querySelector('.slider');
  if (slider) (function () {
    var track = slider.querySelector('.slides');
    var slides = track.querySelectorAll('.slide');
    var dots = slider.querySelectorAll('.dot');
    var prev = slider.querySelector('.arrow.prev');
    var next = slider.querySelector('.arrow.next');
    var current = -1, ticking = false;

    function leftFor(i) {
      var s = slides[i];
      return s.offsetLeft + s.offsetWidth / 2 - track.clientWidth / 2;
    }
    function setActive(i) {
      if (i === current) return;
      current = i;
      each(slides, function (s, k) { s.classList.toggle('is-active', k === i); });
      each(dots, function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      var f = document.activeElement;
      prev.disabled = i === 0;
      next.disabled = i === slides.length - 1;
      if (f === prev && prev.disabled) next.focus();
      if (f === next && next.disabled) prev.focus();
    }
    function go(i, how) {
      i = clamp(i, 0, slides.length - 1);
      track.scrollTo({ left: leftFor(i), behavior: how || behavior });
      setActive(i);
    }
    function nearest() {
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0, bestD = Infinity;
      each(slides, function (s, k) {
        var d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid);
        if (d < bestD) { bestD = d; best = k; }
      });
      return best;
    }
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; setActive(nearest()); });
    }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
    });
    each(slides, function (s, k) {
      s.addEventListener('click', function () { if (k !== current) go(k); });
    });
    each(dots, function (d, k) { d.addEventListener('click', function () { go(k); }); });
    prev.addEventListener('click', function () { go(current - 1); });
    next.addEventListener('click', function () { go(current + 1); });
    window.addEventListener('resize', function () { go(current < 0 ? 0 : current, 'auto'); });
    setActive(0);
    go(0, 'auto');
  })();

  /* ---------- 휠 피커 ---------- */
  function Wheel(panel) {
    var list = panel.querySelector('.wheel-list');
    var items = list.querySelectorAll('[role=option]');
    var detail = panel.querySelector('.cmd-detail');
    var nameEl = detail.querySelector('.cmd-name');
    var descEl = detail.querySelector('.cmd-desc');
    var moreEl = detail.querySelector('.cmd-more');
    var needEl = detail.querySelector('.need-list');
    var sel = -1, target = null, ticking = false;

    function ih() { return items[0].offsetHeight || 1; }
    function render(i) {
      var it = items[i];
      nameEl.textContent = it.querySelector('.c').textContent;
      descEl.textContent = it.querySelector('.d').textContent;
      moreEl.textContent = it.querySelector('.m').textContent;
      needEl.innerHTML = it.querySelector('.u').innerHTML;   // 필수·선택 줄을 그대로 옮긴다
      if (!reduce) {
        detail.classList.remove('swap');
        void detail.offsetWidth;
        detail.classList.add('swap');
      }
    }
    function mark(i) {
      if (i === sel) return;
      sel = i;
      each(items, function (it, k) { it.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      list.setAttribute('aria-activedescendant', items[i].id);
      render(i);
    }
    function paint() {
      ticking = false;
      var h = ih(), st = list.scrollTop;
      each(items, function (it, k) {
        var d = (k * h - st) / h, a = Math.min(Math.abs(d), 2);
        it.style.opacity = String(1 - a * 0.14);
        if (!reduce) it.style.transform = 'rotateX(' + (-d * 18).toFixed(2) + 'deg) scale(' + (1 - a * 0.05).toFixed(3) + ')';
      });
      var i = clamp(Math.round(st / h), 0, items.length - 1);
      if (target !== null) { if (i !== target) return; target = null; }
      mark(i);
    }
    function choose(i) {
      i = clamp(i, 0, items.length - 1);
      target = i;
      list.scrollTo({ top: i * ih(), behavior: behavior });
      mark(i);
    }
    list.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(paint); }
    }, { passive: true });
    // 마우스 휠 한 칸 = 명령어 한 칸. 트랙패드처럼 잘게 오는 값은 모아서 한 칸으로 센다.
    var acc = 0, lastWheel = 0, lastStep = -1000;
    list.addEventListener('wheel', function (e) {
      if (e.ctrlKey || !e.deltaY) return;
      var dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 300 : e.deltaY;
      var now = e.timeStamp, dir = dy > 0 ? 1 : -1, base = target !== null ? target : sel;
      if (now - lastWheel > 200 || dy * acc < 0) acc = 0;
      lastWheel = now;
      if (base + dir < 0 || base + dir > items.length - 1) {   // 끝에서는 페이지가 이어서 움직인다
        acc = 0;
        if (now - lastStep < 350) e.preventDefault();
        return;
      }
      e.preventDefault();
      if (Math.abs(dy) < 50) {
        acc += dy;
        if (Math.abs(acc) < 100) return;
      } else if (now - lastStep < 80) return;
      acc = 0;
      lastStep = now;
      choose(base + dir);
    }, { passive: false });
    each(items, function (it, k) { it.addEventListener('click', function () { choose(k); list.focus({ preventScroll: true }); }); });
    list.addEventListener('keydown', function (e) {
      var base = target !== null ? target : sel;
      var keys = { ArrowDown: base + 1, ArrowUp: base - 1, PageDown: base + 3, PageUp: base - 3, Home: 0, End: items.length - 1 };
      if (e.key in keys) { e.preventDefault(); choose(keys[e.key]); }
    });
    this.refresh = function () { paint(); };
    list.scrollTop = 0;
    mark(0);
    paint();
  }

  /* ---------- 일반/관리자 필 ---------- */
  var pill = document.querySelector('.pill');
  if (pill) (function () {
    var tabs = pill.querySelectorAll('[role=tab]');
    var thumb = pill.querySelector('.pill-thumb');
    var active = tabs[0];

    function moveThumb(instant) {
      if (instant) thumb.style.transition = 'none';
      thumb.style.width = active.offsetWidth + 'px';
      thumb.style.transform = 'translateX(' + active.offsetLeft + 'px)';
      if (instant) { void thumb.offsetWidth; thumb.style.transition = ''; }
    }
    function panelOf(t) { return document.getElementById(t.getAttribute('aria-controls')); }
    function select(tab, focus, instant) {
      active = tab;
      each(tabs, function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panelOf(t).hidden = !on;
      });
      moveThumb(instant);
      if (focus) tab.focus();
      var p = panelOf(tab);
      if (p._wheel) p._wheel.refresh(); else p._wheel = new Wheel(p);
    }
    each(tabs, function (t) { t.addEventListener('click', function () { select(t); }); });
    pill.addEventListener('keydown', function (e) {
      var i = Array.prototype.indexOf.call(tabs, document.activeElement);
      if (i < 0) return;
      var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      select(tabs[(n + tabs.length) % tabs.length], true);
    });
    select(tabs[0], false, true);
    window.addEventListener('resize', function () { moveThumb(true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveThumb(true); });
  })();
})();
