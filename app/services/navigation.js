/* =========================================================
   Page Navigation
   SIMPL drives all navigation via digital join feedback.
   ========================================================= */
(function () {
  'use strict';

  var pages = {
    home:      { id: 'page-home',      title: 'Home' },
    lighting:  { id: 'page-lighting',  title: 'Lighting' },
    shades:    { id: 'page-shades',    title: 'Shades' },
    climate:   { id: 'page-climate',   title: 'Climate' },
    music:     { id: 'page-music',     title: 'Music' },
    av:        { id: 'page-av',        title: 'AV' }
  };

  var currentPage = 'home';

  /* Pages with a room drawer — the header menu button opens it. Each page's
     service exposes window._<page>ToggleRooms. */
  var ROOM_PAGES = { lighting: 1, shades: 1, climate: 1, music: 1, av: 1 };

  /* ---- Bottom nav track (swipes sideways when systems overflow) ---- */

  /* Fade whichever edge has more items scrolled past it */
  function updateTrackFades() {
    var track = document.getElementById('bnav-track');
    if (!track) return;
    var max = track.scrollWidth - track.clientWidth;
    track.classList.toggle('more-left',  track.scrollLeft > 2);
    track.classList.toggle('more-right', track.scrollLeft < max - 2);
  }

  /* Center the selected system in the track if it's clipped */
  function revealSelected() {
    var track = document.getElementById('bnav-track');
    if (!track) return;
    var item = track.querySelector('.bnav-item.selected');
    if (item) {
      var left  = item.offsetLeft;
      var right = left + item.offsetWidth;
      if (left < track.scrollLeft || right > track.scrollLeft + track.clientWidth) {
        track.scrollLeft = left - (track.clientWidth - item.offsetWidth) / 2;
      }
    }
    updateTrackFades();
  }

  function updateBottomNav(name) {
    var nav = document.getElementById('bottom-nav');
    if (!nav) return;
    /* Hidden on Home, visible on every subsystem page */
    nav.classList.toggle('hidden', name === 'home');
    /* Sync selected state */
    var items = nav.querySelectorAll('.bnav-item');
    for (var i = 0; i < items.length; i++) {
      var page = items[i].getAttribute('data-page');
      items[i].classList.toggle('selected', page === name);
    }
    if (name !== 'home') revealSelected();
  }

  function showPage(name) {
    if (name === currentPage) return;
    if (!pages[name]) return;
    var prev = document.getElementById(pages[currentPage].id);
    var next = document.getElementById(pages[name].id);
    if (!prev || !next) return;

    /* Close lighting drawer / scene panel when leaving that page */
    if (currentPage === 'lighting') {
      ['lighting-room-drawer', 'lighting-drawer-overlay', 'lighting-scene-panel'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('open');
      });
    }

    /* Close shades drawer / scene panel when leaving that page */
    if (currentPage === 'shades') {
      ['shades-room-drawer', 'shades-drawer-overlay', 'shades-scene-panel'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('open');
      });
    }

    /* Close climate drawer when leaving that page */
    if (currentPage === 'climate') {
      ['climate-room-drawer', 'climate-drawer-overlay'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('open');
      });
    }

    /* Close AV drawers when leaving that page */
    if (currentPage === 'av') {
      ['av-room-drawer', 'av-drawer-overlay', 'av-source-panel'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('open');
      });
    }

    /* Close Music drawers when leaving that page */
    if (currentPage === 'music') {
      ['music-room-drawer', 'music-drawer-overlay', 'music-media-panel',
       'music-gvol-rail', 'music-gvol-overlay', 'music-gvol-btn'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.classList.remove('open');
      });
    }

    prev.classList.remove('active');
    next.classList.add('active');
    currentPage = name;

    /* Show AV volume pill only on the AV page (TSW — phone uses the subheader) */
    var avVol = document.getElementById('av-vol-pill');
    if (avVol) avVol.classList.toggle('hidden', name !== 'av');
    /* Show the global volume button only on the Music page */
    var gvolBtn = document.getElementById('music-gvol-btn');
    if (gvolBtn) gvolBtn.classList.toggle('hidden', name !== 'music');

    var roomsBtn = document.getElementById('nav-rooms');
    if (roomsBtn) {
      roomsBtn.classList.toggle('hidden', !ROOM_PAGES[name]);
    }

    var setupBtn = document.getElementById('btn-setup');
    if (setupBtn) {
      setupBtn.classList.toggle('hidden', name !== 'home');
    }

    var titleEl = document.getElementById('header-title');
    if (titleEl) {
      titleEl.classList.remove('hidden');
      titleEl.textContent = pages[name].title;
      /* Let the page repaint the header with its current room name.
         Prevents other pages' serials from clobbering the title. */
      if (name === 'lighting' && window._lightingGetTitle) window._lightingGetTitle();
      if (name === 'shades'   && window._shadesGetTitle)   window._shadesGetTitle();
      if (name === 'climate'  && window._climateGetTitle)  window._climateGetTitle();
      if (name === 'music'    && window._musicGetTitle)    window._musicGetTitle();
      if (name === 'av'       && window._avGetTitle)       window._avGetTitle();
    }

    updateBottomNav(name);

    /* Music starts every visit with an empty zone group (music.js) */
    if (name === 'music' && window._musicOnEnter) window._musicOnEnter();
  }

  /* Dev console helper: nav.go('music') */
  window.nav = { go: showPage };

  document.addEventListener('DOMContentLoaded', function () {
    /* Header menu button → current page's room drawer */
    var roomsBtn = document.getElementById('nav-rooms');
    if (roomsBtn) roomsBtn.addEventListener('click', function () {
      var toggle = window['_' + currentPage + 'ToggleRooms'];
      if (toggle) toggle();
    });

    /* Bottom-nav track: keep the edge fades in sync with scroll + size */
    var track = document.getElementById('bnav-track');
    if (track) track.addEventListener('scroll', updateTrackFades);
    window.addEventListener('resize', updateTrackFades);

    /* Wire bottom-nav items: pulse on click, sync visibility from SIMPL show join */
    var navItems = document.querySelectorAll('#bottom-nav .bnav-item');
    for (var i = 0; i < navItems.length; i++) {
      (function (item) {
        var pulseJoin = item.getAttribute('data-pulse');
        var showJoin  = item.getAttribute('data-show');

        item.addEventListener('click', function () {
          if (!window.CrComLib || !pulseJoin) return;
          CrComLib.publishEvent('b', pulseJoin, true);
          setTimeout(function () {
            CrComLib.publishEvent('b', pulseJoin, false);
          }, 100);
        });

        if (window.CrComLib && showJoin) {
          CrComLib.subscribeState('b', showJoin, function (val) {
            var on = (val === true || val === 'true');
            item.classList.toggle('hidden', !on);
            updateTrackFades();
          });
        }
      })(navItems[i]);
    }

    /* Initial nav state */
    updateBottomNav(currentPage);

    CrComLib.subscribeState('b', '1', function (val) {
      if (val === true || val === 'true') showPage('lighting');
    });

    CrComLib.subscribeState('b', '2', function (val) {
      if (val === true || val === 'true') showPage('climate');
    });

    CrComLib.subscribeState('b', '3', function (val) {
      if (val === true || val === 'true') showPage('shades');
    });

    CrComLib.subscribeState('b', '4', function (val) {
      if (val === true || val === 'true') showPage('av');
    });

    CrComLib.subscribeState('b', '5', function (val) {
      if (val === true || val === 'true') showPage('music');
    });

    CrComLib.subscribeState('b', '200', function (val) {
      if (val === true || val === 'true') showPage('home');
    });
  });
})();
