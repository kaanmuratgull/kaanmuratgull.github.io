(function () {
  var el = document.getElementById('mol-viewer');
  if (!el || !window.$3Dmol) return;
  var box = el.parentNode;
  var viewer = $3Dmol.createViewer(el, { backgroundColor: 'white', antialias: true });
  var colors = { A: '#2F5D46', B: '#8DB89A', C: '#B5553C', D: '#D98A6C' };
  fetch(el.getAttribute('data-model')).then(function (r) { return r.text(); }).then(function (pdb) {
    viewer.addModel(pdb, 'pdb');
    Object.keys(colors).forEach(function (c) {
      viewer.setStyle({ chain: c }, { cartoon: { color: colors[c] } });
    });
    viewer.zoomTo();
    viewer.render();
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) viewer.spin('y', 0.4);
    var stop = function () { viewer.spin(false); };
    el.addEventListener('pointerdown', stop, { once: true });
    el.addEventListener('touchstart', stop, { once: true, passive: true });
  });
  // Normal scrolling should move the page, not zoom the model. Zoom only with Ctrl/Cmd.
  box.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) e.stopPropagation();
  }, true);
  box.querySelectorAll('[data-mol]').forEach(function (b) {
    b.addEventListener('click', function () {
      var a = b.getAttribute('data-mol');
      viewer.spin(false);
      if (a === 'in') viewer.zoom(1.25, 250);
      else if (a === 'out') viewer.zoom(0.8, 250);
      else { viewer.zoomTo(); viewer.render(); }
    });
  });
  window.addEventListener('resize', function () { viewer.resize(); });
})();
