/* =========================================================
   Media Player Host — one <ch5-media-player> for Music + TV
   ---------------------------------------------------------
   Crestron allows one ch5-media-player per project, and it must never
   leave the DOM: disconnecting it drops its join subscriptions and
   resets its direct-connect state, so re-attaching forces a full
   re-registration with the device (and strands the direct socket).

   So the player lives in #media-player-host (first child of
   #page-container) and is laid over whichever empty slot is showing:
     Music  #music-media-slot  page active + #music-media-panel.open
     TV     #av-sub-media      page active + subpage .active (d90)
   Otherwise it is hidden in place — visibility, never display:none, so
   it keeps its width and doesn't flip to its portrait layout and back.

   Each .page is its own stacking context, so a drawer or rail inside a
   page can't stack above the host. While one is open over the slot the
   host drops behind the pages (.behind) and the page goes see-through
   at the slot (.mp-behind on the page), so the overlay draws on top
   exactly as it did when the player lived inside the page.

   Joins (on the element in index.html — SIMPL wiring unchanged):
     s300 player name | s301 CRPC | s302 message
     d305 device offline | d306 refresh
   ========================================================= */
(function () {
  'use strict';

  var SLOTS = [
    { page: 'page-music', gate: 'music-media-panel', gateClass: 'open',   slot: 'music-media-slot' },
    { page: 'page-av',    gate: 'av-sub-media',      gateClass: 'active', slot: 'av-sub-media' }
  ];

  /* Elements that paint above the slot while .open. Ones that are also
     .open-but-hidden at a breakpoint (display:none) are skipped below. */
  var COVERS = {
    'page-music': ['music-drawer-overlay', 'music-room-drawer', 'music-gvol-overlay', 'music-gvol-rail'],
    'page-av':    ['av-drawer-overlay', 'av-room-drawer', 'av-source-panel', 'av-vol-drawer', 'av-vol-rail']
  };
  /* Persistent sidebars beside the slot on TSW — they only cover on phone */
  var DOCKED_ON_TSW = ['music-room-drawer', 'av-room-drawer', 'av-source-panel'];

  /* Stay behind until a closing overlay finishes sliding/fading out
     (longest is .drawer-overlay at 0.3s) so the player doesn't pop over it */
  var UNCOVER_MS = 320;

  var host = null;
  var container = null;
  var tsw = null;
  var uncoverTimer = null;

  function el(id) { return document.getElementById(id); }

  function activeSlot() {
    for (var i = 0; i < SLOTS.length; i++) {
      var s = SLOTS[i];
      var page = el(s.page);
      var gate = el(s.gate);
      if (page && gate && page.classList.contains('active') && gate.classList.contains(s.gateClass)) return s;
    }
    return null;
  }

  function isCovered(pageId) {
    var ids = COVERS[pageId] || [];
    for (var i = 0; i < ids.length; i++) {
      var o = el(ids[i]);
      if (!o || !o.classList.contains('open')) continue;
      if (tsw.matches && DOCKED_ON_TSW.indexOf(ids[i]) !== -1) continue;
      if (getComputedStyle(o).display === 'none') continue;
      return true;
    }
    return false;
  }

  /* Slot's layout box relative to #page-container. offsetLeft/Top ignore
     transforms, so this is where the slot sits once the page's slide-in
     settles, not where it is mid-transition. */
  function placeOver(slot) {
    if (!slot || !slot.offsetWidth || !slot.offsetHeight) return;
    var x = 0, y = 0, n = slot;
    while (n && n !== container) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent;
      if (n && n !== container) { x += n.clientLeft; y += n.clientTop; }
    }
    if (n !== container) return;
    host.style.left   = x + 'px';
    host.style.top    = y + 'px';
    host.style.width  = slot.offsetWidth + 'px';
    host.style.height = slot.offsetHeight + 'px';
  }

  function setBehind(active, on) {
    host.classList.toggle('behind', on);
    for (var i = 0; i < SLOTS.length; i++) {
      var page = el(SLOTS[i].page);
      if (page) page.classList.toggle('mp-behind', on && SLOTS[i] === active);
    }
  }

  function sync() {
    var s = activeSlot();
    /* Until first shown, pre-size to the Music slot (laid out even while
       the page and panel are hidden) so the player's first layout is at a
       real width rather than its 360px minimum */
    if (s) placeOver(el(s.slot));
    else if (!host.style.width) placeOver(el(SLOTS[0].slot));
    host.classList.toggle('showing', !!s);

    var covered = !!s && isCovered(s.page);
    clearTimeout(uncoverTimer);
    uncoverTimer = null;
    if (covered) {
      setBehind(s, true);
    } else if (host.classList.contains('behind')) {
      uncoverTimer = setTimeout(function () {
        uncoverTimer = null;
        setBehind(null, false);
      }, UNCOVER_MS);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    host = el('media-player-host');
    container = el('page-container');
    if (!host || !container) return;
    tsw = window.matchMedia('(min-width: 900px)');

    /* Everything that decides show/hide/cover is a class toggle on one of
       these, so watch just them — not the subtree, where CH5 buttons
       churn classes on every press and feedback change. */
    var watch = [];
    SLOTS.forEach(function (s) { watch.push(s.page, s.gate); });
    Object.keys(COVERS).forEach(function (p) { watch = watch.concat(COVERS[p]); });
    var mo = new MutationObserver(sync);
    watch.forEach(function (id) {
      var n = el(id);
      if (n) mo.observe(n, { attributes: true, attributeFilter: ['class'] });
    });

    /* Slot geometry: rotation, TSW sidebars, breakpoint flips */
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(sync);
      SLOTS.forEach(function (s) {
        var n = el(s.slot);
        if (n) ro.observe(n);
      });
    }
    window.addEventListener('resize', sync);
    if (tsw.addEventListener) tsw.addEventListener('change', sync);
    else if (tsw.addListener) tsw.addListener(sync);

    sync();
  });
})();
