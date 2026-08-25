/* =========================================================
   Music Page — Single-active-zone audio
   ---------------------------------------------------------
   Joins:
     Active zone name      s395
     Active source name    s396
     Zone select+fb (32)   d501–d532
     Zone names (32)       s401–s432
     Zone source names(32) s341–s372    (per-zone active source — drawer subtext)
     Zone-on feedback (32) d581–d612
     Per-zone vol fb (32)  a401–a432    (drawer-only display)
     Source select+fb (80) d401–d480
     Source names (80)     s451–s530
     Source visible (80)   d1701–d1780  (high = show; names still flow in regardless)
     Active vol level      a400
     Vol up / down (hold)  d391 / d392
     Mute (toggle+fb)      d393
     Power off (pulse+fb)  d400
     Now Playing strings   s381 / s382 / s383 / s384  (mapping TBD)
     Artwork URL           s380
     Now Playing visible   d395  (high = show tile, low = hide)
     Transport             d381 Play | d382 Pause | d383 Next | d384 Prev
     Media panel toggle    d301 (carried over from music-v2)

   Global Volume Rail (all on-zones):
     Per-zone level set(32) a451–a482   (ch5-slider sendEventOnChange)
     Per-zone mute (32)     d541–d572   (ch5-button toggle + feedback)
     All zones off          d619
     Master                 no join — panel-side, see initGlobalVolume()
     Open/close             no join — pure JS
   ========================================================= */
(function () {
  'use strict';

  /* ---- Active zone / source name (header) ---- */
  var currentRoomName = '';
  var currentSourceName = '';

  function updateMusicHeader() {
    var page = document.getElementById('page-music');
    if (!page || !page.classList.contains('active')) return;
    var titleEl = document.getElementById('header-title');
    if (titleEl) titleEl.textContent = currentRoomName || 'Music';
  }

  function updateRoomPillLabel() {
    var lbl = document.querySelector('#music-room-pill .music-room-pill-label');
    if (lbl) lbl.textContent = currentRoomName || 'Select Zone';
  }

  window._musicGetTitle = updateMusicHeader;

  /* ---- Drawer ---- */
  function openRoomDrawer() {
    document.getElementById('music-room-drawer').classList.add('open');
    document.getElementById('music-drawer-overlay').classList.add('open');
    closeVolDrawer();
  }
  function closeRoomDrawer() {
    document.getElementById('music-room-drawer').classList.remove('open');
    document.getElementById('music-drawer-overlay').classList.remove('open');
  }

  /* ---- Header volume pill + drawer (phone) ---- */
  function openVolDrawer() {
    var pill = document.getElementById('music-vol-pill');
    var drawer = document.getElementById('music-vol-drawer');
    if (pill) pill.classList.add('open');
    if (drawer) drawer.classList.add('open');
  }
  function closeVolDrawer() {
    var pill = document.getElementById('music-vol-pill');
    var drawer = document.getElementById('music-vol-drawer');
    if (pill) pill.classList.remove('open');
    if (drawer) drawer.classList.remove('open');
  }
  function toggleVolDrawer() {
    var pill = document.getElementById('music-vol-pill');
    if (pill && pill.classList.contains('open')) closeVolDrawer();
    else { closeRoomDrawer(); openVolDrawer(); }
  }

  /* ---- Media panel: fills .music-main; opened by tapping Now Playing ---- */
  function setMediaPanelOpen(open) {
    var panel = document.getElementById('music-media-panel');
    if (!panel) return;
    panel.classList.toggle('open', !!open);
    CrComLib.publishEvent('b', '301', !!open);
  }
  function toggleMediaPanel() {
    var panel = document.getElementById('music-media-panel');
    if (!panel) return;
    setMediaPanelOpen(!panel.classList.contains('open'));
  }

  function styleMediaPlayer() {
    var mp = document.getElementById('media-player-v2');
    if (!mp) return;
    var vars = {
      '--ch5-media-player--background-color': 'var(--surface-primary)',
      '--ch5-media-player--default-icon-color': 'var(--text)',
      '--ch5-media-player--now-playing-icon-color': 'var(--text)',
      '--ch5-media-player--header-icon-color': 'var(--text)',
      '--ch5-media-player--default-mp-back-icon-color': 'var(--text)',
      '--ch5-media-player--my-music-menu-icon-color': 'var(--accent)',
      '--ch5-media-player--active-icon-color': '#ffffff',
      '--ch5-media-player--active-icon-background-color': 'var(--accent)',
      '--ch5-media-player--icon-button-pressed-background-color': 'var(--surface-secondary)',
      '--ch5-media-player--header-icon-background-color': 'var(--surface-secondary)',
      '--ch5-media-player--primary-font-color': 'var(--text)',
      '--ch5-media-player--secondary-font-color': 'var(--text-muted, var(--icon-muted))',
      '--ch5-media-player--default-header-text-color': 'var(--text)',
      '--ch5-media-player--default-track-info-text-color': 'var(--text)',
      '--ch5-media-player--default-provider-text-color': 'var(--text-muted, var(--icon-muted))',
      '--ch5-media-player--default-progressbar-time-color': 'var(--text-muted, var(--icon-muted))',
      '--ch5-media-player--progressbar-background-color': 'var(--surface-secondary)',
      '--ch5-media-player--progressbar-track-color': 'var(--accent)',
      '--ch5-media-player--default-progressbar-color': 'var(--surface-secondary)',
      '--ch5-media-player--loading-indicator-color': 'var(--accent)',
      '--ch5-media-player--player-name-background-color': 'var(--surface-secondary)',
      '--ch5-media-player--border-color': 'var(--border-accent)',
      '--ch5-media-player--default-border-color': 'var(--border-accent)',
      '--ch5-media-player--menu-items-border-color': 'var(--border-accent)',
      '--ch5-media-player--default-menu-items-border-color': 'var(--border-accent)',
      '--ch5-media-player--active-menu-list-item-background-color': 'rgba(var(--accent-rgb), 0.1)',
      '--ch5-media-player--default-album-art-placeholder-color': 'var(--surface-secondary)',
      '--ch5-media-player--popup-font-color': 'var(--text)',
      '--ch5-media-player--popup-border-color': 'var(--border-accent)',
      '--ch5-media-player--popup-overlay-background-color': 'rgba(0, 0, 0, 0.5)',
      '--ch5-media-player--popup-active-button-background-color': 'var(--accent)',
      '--ch5-media-player--popup-active-button-color': '#ffffff',
      '--ch5-media-player--popup-input-border-color': 'var(--border-accent)'
    };
    for (var k in vars) mp.style.setProperty(k, vars[k]);
  }

  /* ---- Pulse buttons (data-click): pointerdown publishes true+false ---- */
  function initPulseButtons() {
    var btns = document.querySelectorAll('#page-music [data-click]');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        var join = btn.getAttribute('data-click');
        btn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          CrComLib.publishEvent('b', join, true);
          CrComLib.publishEvent('b', join, false);
        });
      })(btns[i]);
    }
  }

  /* ---- Transport feedback: Play/Pause use the same join for press + state ---- */
  function initTransportFeedback() {
    var pairs = [
      { join: '381', sel: '#page-music .music-transport-play' },
      { join: '382', sel: '#page-music .music-transport-pause' }
    ];
    pairs.forEach(function (p) {
      var btn = document.querySelector(p.sel);
      if (!btn) return;
      CrComLib.subscribeState('b', p.join, function (val) {
        btn.classList.toggle('selected', val === true || val === 'true');
      });
    });
  }

  /* ---- Hold-high buttons (data-hold) ---- */
  function initHoldButtons() {
    var btns = document.querySelectorAll('#page-music [data-hold]');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        var join = btn.getAttribute('data-hold');
        btn.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          btn.classList.add('pressed');
          CrComLib.publishEvent('b', join, true);
        });
        function release() {
          btn.classList.remove('pressed');
          CrComLib.publishEvent('b', join, false);
        }
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('pointercancel', release);
      })(btns[i]);
    }
  }

  /* ---- Zone drawer rows ---- */
  function initRoomButtons() {
    var rooms = document.querySelectorAll('#music-room-list .drawer-room');
    for (var i = 0; i < rooms.length; i++) {
      (function (room) {
        var selectJoin = room.getAttribute('data-select');
        var labelJoin  = room.getAttribute('data-label');
        var onJoin     = room.getAttribute('data-on');
        var volJoin    = room.getAttribute('data-vol');
        var srcJoin    = room.getAttribute('data-source');

        room.addEventListener('click', function () {
          CrComLib.publishEvent('b', selectJoin, true);
          CrComLib.publishEvent('b', selectJoin, false);
          setTimeout(closeRoomDrawer, 200);
        });

        /* select-join feedback drives the brass left-bar selection */
        CrComLib.subscribeState('b', selectJoin, function (val) {
          room.classList.toggle('selected', val === true || val === 'true');
        });

        /* zone-on feedback drives the brass dot */
        if (onJoin) {
          CrComLib.subscribeState('b', onJoin, function (val) {
            room.classList.toggle('zone-on', val === true || val === 'true');
          });
        }

        /* zone name + visibility (hide rows with empty name) */
        CrComLib.subscribeState('s', labelJoin, function (val) {
          var nameEl = room.querySelector('.drawer-room-name');
          if (nameEl) nameEl.textContent = val || '';
          room.classList.toggle('visible', !!(val && val.trim()));
        });

        /* small per-zone volume readout in the drawer row */
        if (volJoin) {
          CrComLib.subscribeState('n', volJoin, function (val) {
            var n = Number(val) || 0;
            var pct = Math.round(n / 655.35);
            var volEl = room.querySelector('.drawer-room-vol');
            if (volEl) volEl.textContent = pct + '%';
          });
        }

        /* per-zone active source (drawer subtext) */
        if (srcJoin) {
          CrComLib.subscribeState('s', srcJoin, function (val) {
            var srcEl = room.querySelector('.drawer-room-source');
            if (!srcEl) return;
            var text = (val || '').trim();
            srcEl.textContent = text || '— off —';
          });
        }
      })(rooms[i]);
    }
  }

  /* ---- Source buttons ---- */
  function initSourceButtons() {
    var btns = document.querySelectorAll('#music-source-list .music-source-btn');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        var clickJoin = btn.getAttribute('data-click');
        var labelJoin = btn.getAttribute('data-label');
        var showJoin  = btn.getAttribute('data-show');

        btn.addEventListener('click', function () {
          CrComLib.publishEvent('b', clickJoin, true);
          CrComLib.publishEvent('b', clickJoin, false);
        });

        /* selected feedback (same join as click) */
        CrComLib.subscribeState('b', clickJoin, function (val) {
          btn.classList.toggle('selected', val === true || val === 'true');
        });

        /* source name — always populated (used elsewhere for "Current Source" display) */
        CrComLib.subscribeState('s', labelJoin, function (val) {
          var nameEl = btn.querySelector('.music-source-name');
          if (nameEl) nameEl.textContent = val || '';
        });

        /* visibility now driven by dedicated digital join */
        if (showJoin) {
          CrComLib.subscribeState('b', showJoin, function (val) {
            btn.classList.toggle('visible', val === true || val === 'true');
          });
        }
      })(btns[i]);
    }
  }

  /* ---- Active zone / source name ---- */
  function initActiveStrings() {
    CrComLib.subscribeState('s', '395', function (val) {
      currentRoomName = val || '';
      updateMusicHeader();
      updateRoomPillLabel();
    });
    CrComLib.subscribeState('s', '396', function (val) {
      currentSourceName = val || '';
    });
  }

  /* ---- Volume (active zone, a400) ---- */
  function initVolume() {
    var arcCircumference = 2 * Math.PI * 31; /* r=31 in viewBox 0 0 72 72 */
    var arcFg = document.getElementById('music-vol-arc-fg');
    if (arcFg) {
      arcFg.style.strokeDasharray = arcCircumference;
      arcFg.style.strokeDashoffset = arcCircumference;
    }

    CrComLib.subscribeState('n', '400', function (val) {
      var n = Number(val) || 0;
      var pct = Math.round(n / 655.35);
      var pctClamped = Math.max(0, Math.min(100, pct));
      var pctText = pctClamped + '%';

      var arcNum = document.getElementById('music-vol-arc-num');
      if (arcNum) arcNum.textContent = pctClamped;
      if (arcFg) arcFg.style.strokeDashoffset = arcCircumference * (1 - pctClamped / 100);

      var bigNum = document.getElementById('music-vol-big-num');
      if (bigNum) bigNum.textContent = pctClamped;

      var barFill = document.getElementById('music-vol-bar-fill');
      if (barFill) barFill.style.width = pctClamped + '%';

      /* Header pill + phone drawer */
      var pillPct = document.getElementById('music-vol-pill-pct');
      if (pillPct) pillPct.textContent = pctText;
      var drawerPct = document.getElementById('music-vol-drawer-pct');
      if (drawerPct) drawerPct.textContent = pctText;
      var drawerFill = document.getElementById('music-vol-drawer-fill');
      if (drawerFill) drawerFill.style.width = pctClamped + '%';
    });
  }

  /* ---- Mute feedback ---- */
  function initMute() {
    CrComLib.subscribeState('b', '393', function (val) {
      var on = val === true || val === 'true';
      var muteBtn = document.getElementById('music-mute-btn');
      if (muteBtn) muteBtn.classList.toggle('muted', on);
      var arc = document.querySelector('#page-music .music-vol-arc');
      if (arc) arc.classList.toggle('muted', on);
      var pill = document.getElementById('music-vol-pill');
      if (pill) pill.classList.toggle('muted', on);
      var drawerMute = document.getElementById('music-vol-drawer-mute');
      if (drawerMute) drawerMute.classList.toggle('muted', on);
    });
  }

  /* ---- Power off feedback ---- */
  function initPower() {
    CrComLib.subscribeState('b', '400', function (val) {
      var on = (val === true || val === 'true');
      var btns = document.querySelectorAll('#page-music .music-power-btn');
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('off', on);
    });
  }

  /* ---- Now Playing marquee scroll for overflowing lines ---- */
  function updateNpScroll(inner) {
    if (!inner) return;
    var outer = inner.parentElement; /* .music-np-text */
    if (!outer) return;
    var overflow = inner.scrollWidth - outer.clientWidth;
    if (overflow > 4) {
      var pxPerSec = 50;
      var travelSec = overflow / pxPerSec;
      var dur = Math.max(6, travelSec * 2 + 4); /* travel + ~2s pause each end */
      outer.style.setProperty('--np-scroll-d', overflow + 'px');
      outer.style.setProperty('--np-scroll-dur', dur + 's');
      outer.classList.add('scrolling');
    } else {
      outer.classList.remove('scrolling');
      outer.style.removeProperty('--np-scroll-d');
      outer.style.removeProperty('--np-scroll-dur');
    }
  }
  function refreshAllNpScroll() {
    var inners = document.querySelectorAll('#page-music .music-np-text-inner');
    for (var i = 0; i < inners.length; i++) updateNpScroll(inners[i]);
  }

  /* ---- Now Playing strings + artwork ---- */
  function initNowPlaying() {
    [381, 382, 383, 384].forEach(function (j) {
      CrComLib.subscribeState('s', String(j), function (val) {
        var el = document.getElementById('music-np-' + j);
        if (!el) return;
        el.textContent = val || '';
        requestAnimationFrame(function () { updateNpScroll(el); });
      });
    });
    CrComLib.subscribeState('s', '380', function (val) {
      var img = document.getElementById('music-art');
      if (!img) return;
      var url = (val || '').trim();
      if (url) {
        img.src = url;
        img.hidden = false;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
      }
    });
    /* d395 high = show Now Playing tile + transport row; low = hide them */
    CrComLib.subscribeState('b', '395', function (val) {
      var on = val === true || val === 'true';
      var card = document.querySelector('#page-music .music-now-playing');
      var transport = document.querySelector('#page-music .music-transport-row');
      if (card) card.classList.toggle('hidden', !on);
      if (transport) transport.classList.toggle('hidden', !on);
      if (on) requestAnimationFrame(refreshAllNpScroll);
    });

    /* Re-evaluate marquee overflow on layout/size changes */
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function (entries) {
        entries.forEach(function (e) {
          var inner = e.target.querySelector('.music-np-text-inner');
          if (inner) updateNpScroll(inner);
        });
      });
      var outers = document.querySelectorAll('#page-music .music-np-text');
      for (var i = 0; i < outers.length; i++) ro.observe(outers[i]);
    }
    window.addEventListener('resize', refreshAllNpScroll);
  }

  /* =======================================================
     Global Volume Rail
     -------------------------------------------------------
     Lists every zone SIMPL reports on. Per-zone sliders are
     plain ch5-sliders (a401 in, a451 out) — CH5 owns those.

     The master is the only custom part. It owns no join: it
     averages the on-zone levels for display, and on drag it
     applies one delta to every zone so the balance between
     rooms survives.

     The trick is gvolDrag.snap — the levels captured at grab.
     Targets are computed from that snapshot every frame and
     clamped only on the way out, so a zone pinned at 0 or 100
     still remembers where it was and drops back into place
     when you drag the other way. Clamping the stored value
     instead would flatten the house permanently.
     ======================================================= */
  var gvolZones = [];   /* [{ el, onJoin, setJoin, level, on }] */
  var gvolDrag  = null; /* { zones, snap, base, last } while the master moves */

  var GVOL_SEND_MS = 100;  /* master throttle — 32 analogs a frame would flood */
  var GVOL_IDLE_MS = 8000; /* auto-close the rail after this long untouched */

  var gvolIdleTimer = null;

  function gvolClamp(n) { return Math.max(0, Math.min(100, n)); }
  function gvolToAnalog(pct) { return Math.round(gvolClamp(pct) * 655.35); }
  function gvolToPct(analog) { return gvolClamp(Math.round((Number(analog) || 0) / 655.35)); }

  /* Idle auto-close. Any touch inside the rail restarts the clock; a master
     gesture in flight defers it rather than closing under the finger. */
  function gvolClearIdle() {
    if (gvolIdleTimer) { clearTimeout(gvolIdleTimer); gvolIdleTimer = null; }
  }

  function gvolKickIdle() {
    var rail = document.getElementById('music-gvol-rail');
    if (!rail || !rail.classList.contains('open')) return;
    gvolClearIdle();
    gvolIdleTimer = setTimeout(function () {
      gvolIdleTimer = null;
      if (gvolDrag) { gvolKickIdle(); return; } /* still dragging — wait it out */
      setGvolOpen(false);
    }, GVOL_IDLE_MS);
  }

  function setGvolOpen(open) {
    var rail    = document.getElementById('music-gvol-rail');
    var overlay = document.getElementById('music-gvol-overlay');
    var btn     = document.getElementById('music-gvol-btn');
    if (!rail) return;
    if (open) { closeRoomDrawer(); closeVolDrawer(); }
    rail.classList.toggle('open', !!open);
    if (overlay) overlay.classList.toggle('open', !!open);
    if (btn) btn.classList.toggle('open', !!open);
    if (open) gvolKickIdle(); else gvolClearIdle();
  }
  function toggleGvol() {
    var rail = document.getElementById('music-gvol-rail');
    setGvolOpen(!(rail && rail.classList.contains('open')));
  }

  function gvolOnZones() {
    var out = [];
    for (var i = 0; i < gvolZones.length; i++) if (gvolZones[i].on) out.push(gvolZones[i]);
    return out;
  }

  function gvolPaintMaster(pct) {
    var slider = document.getElementById('music-gvol-master-slider');
    var label  = document.getElementById('music-gvol-master-pct');
    if (slider) slider.style.setProperty('--gvol-p', pct + '%');
    if (label) label.textContent = pct + '%';
  }

  /* Count + empty state */
  function gvolRefreshHead() {
    var n = gvolOnZones().length;
    var count = document.getElementById('music-gvol-count');
    if (count) {
      count.textContent = n === 0 ? 'No zones on'
        : (n + (n === 1 ? ' zone on' : ' zones on'));
    }
    var empty = document.getElementById('music-gvol-empty');
    if (empty) empty.classList.toggle('show', n === 0);
    var master = document.getElementById('music-gvol-master');
    if (master) master.classList.toggle('disabled', n === 0);
  }

  /* Master re-seats on the average of the on-zones — but never mid-gesture,
     or the incoming a401–a432 echo would fight the thumb. */
  function gvolRefreshMaster() {
    if (gvolDrag) return;
    var zones = gvolOnZones();
    var sum = 0;
    for (var i = 0; i < zones.length; i++) sum += zones[i].level;
    var avg = zones.length ? Math.round(sum / zones.length) : 0;
    var slider = document.getElementById('music-gvol-master-slider');
    if (slider) slider.value = avg;
    gvolPaintMaster(avg);
  }

  function gvolBeginDrag() {
    var zones = gvolOnZones();
    if (!zones.length) return false;
    var snap = [], sum = 0;
    for (var i = 0; i < zones.length; i++) {
      snap.push(zones[i].level);
      sum += zones[i].level;
    }
    gvolDrag = {
      zones: zones,
      snap: snap,
      base: Math.round(sum / zones.length),
      last: 0
    };
    return true;
  }

  function gvolApplyDelta(masterPct, force) {
    if (!gvolDrag) return;
    var now = Date.now();
    if (!force && now - gvolDrag.last < GVOL_SEND_MS) return;
    gvolDrag.last = now;

    var delta = masterPct - gvolDrag.base;
    for (var i = 0; i < gvolDrag.zones.length; i++) {
      /* snap[i] is the untouched original — the virtual value lives here */
      CrComLib.publishEvent('n', gvolDrag.zones[i].setJoin,
        gvolToAnalog(gvolDrag.snap[i] + delta));
    }
  }

  function gvolEndDrag(masterPct) {
    if (!gvolDrag) return;
    gvolApplyDelta(masterPct, true);
    gvolDrag = null;
    gvolRefreshMaster();
  }

  function initGlobalVolume() {
    var rows = document.querySelectorAll('#music-gvol-list .gvol-row');
    for (var i = 0; i < rows.length; i++) {
      (function (row) {
        var zone = {
          el: row,
          onJoin: row.getAttribute('data-on'),
          setJoin: row.getAttribute('data-set'),
          level: 0,
          on: false
        };
        gvolZones.push(zone);

        /* zone-on decides whether the row exists at all */
        CrComLib.subscribeState('b', zone.onJoin, function (val) {
          zone.on = (val === true || val === 'true');
          row.classList.toggle('on', zone.on);
          gvolRefreshHead();
          gvolRefreshMaster();
        });

        CrComLib.subscribeState('s', row.getAttribute('data-label'), function (val) {
          var el = row.querySelector('.gvol-row-name');
          if (el) el.textContent = val || '';
        });

        CrComLib.subscribeState('s', row.getAttribute('data-source'), function (val) {
          var el = row.querySelector('.gvol-row-src');
          if (el) el.textContent = (val || '').trim();
        });

        /* level readout — the ch5-slider positions itself off the same join */
        CrComLib.subscribeState('n', row.getAttribute('data-vol'), function (val) {
          zone.level = gvolToPct(val);
          var el = row.querySelector('.gvol-row-pct');
          if (el) el.textContent = zone.level + '%';
          gvolRefreshMaster();
        });
      })(rows[i]);
    }

    var slider = document.getElementById('music-gvol-master-slider');
    if (slider) {
      slider.addEventListener('pointerdown', function () { gvolBeginDrag(); gvolKickIdle(); });
      slider.addEventListener('input', function () {
        var pct = Number(slider.value) || 0;
        gvolPaintMaster(pct);
        if (!gvolDrag && !gvolBeginDrag()) return; /* keyboard / no zones on */
        gvolApplyDelta(pct, false);
        gvolKickIdle();
      });
      /* change fires on release; pointerup covers a drag that ends off-thumb */
      slider.addEventListener('change', function () { gvolEndDrag(Number(slider.value) || 0); });
      slider.addEventListener('pointerup', function () { gvolEndDrag(Number(slider.value) || 0); });
      slider.addEventListener('pointercancel', function () { gvolEndDrag(Number(slider.value) || 0); });
    }

    var rail = document.getElementById('music-gvol-rail');
    if (rail) {
      /* capture: 'scroll' does not bubble, and slider drags start deep in
         the ch5-slider's own DOM */
      ['pointerdown', 'pointerup', 'input', 'change', 'scroll'].forEach(function (evt) {
        rail.addEventListener(evt, gvolKickIdle, true);
      });
    }

    gvolRefreshHead();
    gvolRefreshMaster();
  }

  /* ---- Init ---- */
  document.addEventListener('DOMContentLoaded', function () {
    var page = document.getElementById('page-music');
    if (!page) return;

    var roomToggle  = document.getElementById('music-room-toggle');
    var roomPill    = document.getElementById('music-room-pill');
    var mediaToggle = document.getElementById('music-media-toggle');
    var mediaClose  = document.getElementById('music-media-close');
    var nowPlaying  = page.querySelector('.music-now-playing');
    var overlay     = document.getElementById('music-drawer-overlay');
    var volPill     = document.getElementById('music-vol-pill');
    var gvolBtn     = document.getElementById('music-gvol-btn');
    var gvolClose   = document.getElementById('music-gvol-close');
    var gvolOverlay = document.getElementById('music-gvol-overlay');

    if (roomToggle)  roomToggle.addEventListener('click', openRoomDrawer);
    if (roomPill)    roomPill.addEventListener('click', openRoomDrawer);
    if (mediaToggle) mediaToggle.addEventListener('click', toggleMediaPanel);
    if (mediaClose)  mediaClose.addEventListener('click', function () { setMediaPanelOpen(false); });
    if (nowPlaying)  nowPlaying.addEventListener('click', function () { setMediaPanelOpen(true); });
    if (overlay)     overlay.addEventListener('click', function () { closeRoomDrawer(); closeVolDrawer(); });
    if (volPill)     volPill.addEventListener('click', function (e) { e.preventDefault(); toggleVolDrawer(); });
    if (gvolBtn)     gvolBtn.addEventListener('click', function (e) { e.preventDefault(); toggleGvol(); });
    if (gvolClose)   gvolClose.addEventListener('click', function () { setGvolOpen(false); });
    if (gvolOverlay) gvolOverlay.addEventListener('click', function () { setGvolOpen(false); });

    styleMediaPlayer();

    initPulseButtons();
    initHoldButtons();
    initRoomButtons();
    initSourceButtons();
    initActiveStrings();
    initVolume();
    initMute();
    initPower();
    initNowPlaying();
    initTransportFeedback();
    initGlobalVolume();
  });
})();
