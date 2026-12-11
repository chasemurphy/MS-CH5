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
   Sent by this file:
     d307 refresh request (pulse) — player stuck unregistered; see
          watchRegistration()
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
    'page-av':    ['av-drawer-overlay', 'av-room-drawer', 'av-source-panel', 'av-vol-rail']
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

  /* ---- CH5 workaround: Now Playing rebuilt every second ----
     CH5 (2.17.3 through 2.19.1): the Now Playing view deletes empty-string
     fields from the object it is handed, and that object is also the
     library's "last published" copy. On the next device message
     (ElapsedSec, ~1/s) the library diffs its data — empty fields still
     there — against the trimmed copy, sees a change and republishes, so
     the view rebuilds, album art included, every second. Put the deleted
     fields back once the view has consumed the object so the copy matches
     again. Relies on CH5's internal 'nowPlayingData' signal; drop this
     once Crestron fixes it. */
  var NP_VIEW_DEBOUNCE_MS = 100;  /* ch5-media-player Now Playing debounce */
  var npRestoreTimer = null;

  function guardNowPlayingRepublish() {
    if (!window.CrComLib) return;
    CrComLib.subscribeState('o', 'nowPlayingData', function (d) {
      if (!d || typeof d !== 'object') return;
      var empties = {}, any = false, k;
      for (k in d) {
        if (typeof d[k] === 'string' && d[k].trim() === '') { empties[k] = d[k]; any = true; }
      }
      clearTimeout(npRestoreTimer);
      if (!any) return;
      /* Same delay as the view's debounce, scheduled after it (the view
         subscribed first), so this runs right after the view trims d */
      npRestoreTimer = setTimeout(function () {
        for (var f in empties) if (!(f in d)) d[f] = empties[f];
      }, NP_VIEW_DEBOUNCE_MS);
    });
  }

  /* ---- Registration watchdog: tell SIMPL the player can't register (d307) ----
     The Object Router silently drops a panel's Crpc.Register when it isn't
     ready for that panel: always for a few seconds at startup, before the
     driver is up, and on the TS-1070 after page reloads, for minutes (17 to
     105 Registers, no reply) until the CP4 or panel reboots.
     "Stuck" = the player has its tag (s302) but no Register reply has ever
     come back. CH5's firstRegisterRequest stays true until the first reply
     is processed. Once a reply has come back, instanceName can legitimately
     stay empty while the direct connection is set up, and that must not
     count. Pulses d307 after REFRESH_REQ_FIRST_MS stuck, then every
     REFRESH_REQ_REPEAT_MS. The Object Router has no refresh input, so d307
     has no SIMPL action yet. Never loop it back to d306: a d306 refresh
     tears down the player's session. Reads CH5 internals (myMP,
     firstRegisterRequest). */
  var REFRESH_REQ_JOIN = '307';
  var REFRESH_REQ_FIRST_MS = 6000;
  var REFRESH_REQ_REPEAT_MS = 30000;

  function watchRegistration() {
    var player = el('media-player');
    if (!window.CrComLib || !player) return;
    var stuckSince = 0, lastRequest = 0, requests = 0;

    setInterval(function () {
      var lib = player.musicPlayerLibInstance;
      var mp = lib && lib.myMP;
      var now = Date.now();
      if (!mp || !mp.tag || mp.instanceName || lib.firstRegisterRequest === false) {
        stuckSince = 0;
        return;
      }
      if (!stuckSince) stuckSince = now;
      if (now - stuckSince < REFRESH_REQ_FIRST_MS) return;
      if (lastRequest && now - lastRequest < REFRESH_REQ_REPEAT_MS) return;
      lastRequest = now;
      /* Outgoing joins can't be observed in the page; this count can */
      player.setAttribute('data-refresh-requests', String(++requests));
      CrComLib.publishEvent('b', REFRESH_REQ_JOIN, true);
      setTimeout(function () { CrComLib.publishEvent('b', REFRESH_REQ_JOIN, false); }, 100);
    }, 1000);
  }

  document.addEventListener('DOMContentLoaded', function () {
    guardNowPlayingRepublish();
    watchRegistration();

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
