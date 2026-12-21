(function () {
  var el = document.getElementById('mol-viewer');
  if (!el || !window.$3Dmol) return;
  var box = el.parentNode;
  var viewer = $3Dmol.createViewer(el, { backgroundColor: 'white', antialias: true });
  el._viewer = viewer;

  var chains = {
    A: { color: '#2F5D46', name: 'TrkC receptor', offset: 31 },
    B: { color: '#8DB89A', name: 'TrkC receptor', offset: 31 },
    C: { color: '#B5553C', name: 'NT-3', offset: 138 },
    D: { color: '#D98A6C', name: 'NT-3', offset: 138 }
  };
  // Residue numbers in the model start at 1. Offsets convert them to UniProt numbering
  // (TrkC Q16288: signal peptide 1-31 removed; NT-3 P20783: pre-pro region 1-138 removed).
  var aa = {
    ALA: 'Alanine', ARG: 'Arginine', ASN: 'Asparagine', ASP: 'Aspartate', CYS: 'Cysteine',
    GLN: 'Glutamine', GLU: 'Glutamate', GLY: 'Glycine', HIS: 'Histidine', ILE: 'Isoleucine',
    LEU: 'Leucine', LYS: 'Lysine', MET: 'Methionine', PHE: 'Phenylalanine', PRO: 'Proline',
    SER: 'Serine', THR: 'Threonine', TRP: 'Tryptophan', TYR: 'Tyrosine', VAL: 'Valine'
  };
  var labelStyle = {
    fontColor: '#FFFFFF', backgroundColor: '#1F3D2B', backgroundOpacity: 0.92,
    borderRadius: 6, padding: 4, fontSize: 13, font: 'DM Sans, Arial, sans-serif',
    inFront: true, alignment: 'bottomCenter'
  };

  var spinning = false;
  var playBtn = box.querySelector('[data-mol="play"]');
  function setSpin(on) {
    spinning = on;
    viewer.spin(on ? 'y' : false, 0.4);
    if (playBtn) {
      playBtn.textContent = on ? '❚❚' : '▶';
      playBtn.setAttribute('aria-label', on ? 'Pause rotation' : 'Play rotation');
      playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  var picked = {}; // key -> { label }
  var order = []; // keys in click order; at most 2 residues are labelled
  var hoverLabel = null;
  var hoverMuted = false; // after a click, hide the chain label until the mouse moves away from the click point
  var clickX = 0, clickY = 0;
  el.addEventListener('pointerdown', function (e) { clickX = e.clientX; clickY = e.clientY; });
  // A click on empty white space (no amino acid under it) removes all residue labels.
  var atomClicked = false;
  el.addEventListener('pointerup', function (e) {
    if (Math.abs(e.clientX - clickX) + Math.abs(e.clientY - clickY) > 5) return;
    atomClicked = false;
    setTimeout(function () { if (!atomClicked && order.length) clearPicked(); }, 60);
  });
  el.addEventListener('pointermove', function (e) {
    if (hoverMuted && Math.abs(e.clientX - clickX) + Math.abs(e.clientY - clickY) > 12) hoverMuted = false;
  });

  function baseStyle() {
    Object.keys(chains).forEach(function (c) {
      viewer.setStyle({ chain: c }, { cartoon: { color: chains[c].color } });
    });
    Object.keys(picked).forEach(function (k) {
      var p = k.split(':');
      viewer.addStyle({ chain: p[0], resi: +p[1] }, { stick: { colorscheme: 'Jmol', radius: 0.22 } });
    });
  }

  function clearPicked() {
    Object.keys(picked).forEach(function (k) { viewer.removeLabel(picked[k].label); });
    picked = {};
    order = [];
    baseStyle();
    viewer.render();
  }

  function residueText(atom) {
    var ch = chains[atom.chain] || { name: 'Chain', offset: 0 };
    var n = aa[atom.resn] || atom.resn;
    var code = atom.resn.charAt(0) + atom.resn.slice(1).toLowerCase();
    return n + ' (' + code + ' ' + (atom.resi + ch.offset) + ') · ' + ch.name + ', chain ' + atom.chain;
  }

  fetch(el.getAttribute('data-model')).then(function (r) { return r.text(); }).then(function (pdb) {
    viewer.addModel(pdb, 'pdb');
    baseStyle();
    viewer.zoomTo();

    // Hover: show which chain is under the mouse.
    viewer.setHoverable({}, true, function (atom) {
      if (!atom || !chains[atom.chain] || hoverMuted) return;
      if (hoverLabel) viewer.removeLabel(hoverLabel);
      hoverLabel = viewer.addLabel(chains[atom.chain].name + ' · chain ' + atom.chain,
        Object.assign({ position: { x: atom.x, y: atom.y, z: atom.z } }, labelStyle));
      viewer.render();
    }, function () {
      if (hoverLabel) { viewer.removeLabel(hoverLabel); hoverLabel = null; viewer.render(); }
    });
    viewer.setHoverDuration(60);

    // Click: show the side chain of that residue and name it. Click again to hide.
    viewer.setClickable({}, true, function (atom) {
      if (!atom || !chains[atom.chain]) return;
      atomClicked = true;
      if (hoverLabel) { viewer.removeLabel(hoverLabel); hoverLabel = null; }
      hoverMuted = true;
      var key = atom.chain + ':' + atom.resi;
      if (picked[key]) {
        viewer.removeLabel(picked[key].label);
        delete picked[key];
        order = order.filter(function (k) { return k !== key; });
      } else {
        if (order.length >= 2) {
          var old = order.shift();
          viewer.removeLabel(picked[old].label);
          delete picked[old];
        }
        order.push(key);
        var ca = viewer.selectedAtoms({ chain: atom.chain, resi: atom.resi, atom: 'CA' })[0] || atom;
        picked[key] = {
          label: viewer.addLabel(residueText(atom), Object.assign({
            position: { x: ca.x, y: ca.y, z: ca.z }, backgroundColor: '#B5553C'
          }, { fontColor: '#FFFFFF', backgroundOpacity: 0.95, borderRadius: 6, padding: 4, fontSize: 13,
            font: 'DM Sans, Arial, sans-serif', inFront: true, alignment: 'bottomCenter' }))
        };
      }
      baseStyle();
      viewer.render();
    });

    viewer.render();
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setSpin(!reduce);
    el.addEventListener('pointerdown', function () { if (spinning) setSpin(false); });
  });

  // Normal scrolling should move the page, not zoom the model. Zoom only with Ctrl/Cmd.
  box.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) e.stopPropagation();
  }, true);

  box.querySelectorAll('[data-mol]').forEach(function (b) {
    b.addEventListener('click', function () {
      var a = b.getAttribute('data-mol');
      if (a === 'play') { setSpin(!spinning); return; }
      if (a === 'in') viewer.zoom(1.25, 250);
      else if (a === 'out') viewer.zoom(0.8, 250);
      else { clearPicked(); viewer.zoomTo(); viewer.render(); }
    });
  });
  window.addEventListener('resize', function () { viewer.resize(); });
})();
