// 스크롤하면 카드가 부드럽게 떠오름 (한 번만). 움직임 줄이기 설정이면 바로 보여 줌.
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(el) { el.classList.add('in'); }
  if (reduce) { items.forEach(show); return; }
  var ticking = false;
  function check() {
    ticking = false;
    var limit = window.innerHeight * 0.92;
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    items = items.filter(function (el) {
      if (atBottom || el.getBoundingClientRect().top < limit) { show(el); return false; }
      return true;
    });
    if (!items.length) {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(check); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  check();
})();
