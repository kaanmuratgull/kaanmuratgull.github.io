(function () {
  var btn = document.querySelector('.top');
  if (!btn) return;
  function update() { btn.hidden = window.scrollY < 400; }
  window.addEventListener('scroll', update, { passive: true });
  update();
  btn.addEventListener('click', function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
})();

/* News: on phones show one item at a time and move to the next every few seconds. */
(function () {
  var list = document.querySelector('.news');
  var dotsBox = document.querySelector('.news-dots');
  if (!list || !dotsBox) return;
  var items = list.querySelectorAll('.news-item');
  if (items.length < 2) return;
  var phone = window.matchMedia('(max-width: 700px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var index = 0, timer = null, pausedUntil = 0;
  var dots = [];
  items.forEach(function (_, i) {
    var d = document.createElement('button');
    d.type = 'button';
    d.setAttribute('aria-label', 'Show news ' + (i + 1));
    d.addEventListener('click', function () { pause(); go(i); });
    dotsBox.appendChild(d);
    dots.push(d);
  });
  dotsBox.removeAttribute('aria-hidden');
  function mark() { dots.forEach(function (d, i) { d.setAttribute('aria-current', i === index ? 'true' : 'false'); }); }
  function go(i) { index = (i + items.length) % items.length; list.scrollTo({ left: list.clientWidth * index }); mark(); }
  function pause() { pausedUntil = Date.now() + 8000; }
  list.addEventListener('scroll', function () {
    var i = Math.round(list.scrollLeft / Math.max(list.clientWidth, 1));
    if (i !== index) { index = i; mark(); }
  }, { passive: true });
  ['pointerdown', 'touchstart', 'focusin'].forEach(function (e) { list.addEventListener(e, pause, { passive: true }); });
  function start() {
    clearInterval(timer); timer = null;
    if (!phone.matches || reduce.matches) return;
    timer = setInterval(function () {
      if (Date.now() < pausedUntil || document.hidden) return;
      go(index + 1);
    }, 4000);
  }
  mark(); start();
  if (phone.addEventListener) { phone.addEventListener('change', start); reduce.addEventListener('change', start); }
})();
