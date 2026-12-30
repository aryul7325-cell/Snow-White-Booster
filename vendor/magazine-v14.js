/* ==========================================================================
   kdoctorvietnam.com · v14 7-Page Editorial Magazine Controller (StPageFlip)
   Preserves: StPageFlip realistic paper curl, finger swipe, < > arrows,
   4s auto-turn + pause/resume (▶ 01/07), ≡ drawer jump, keyboard/wheel, ?lang=
   ========================================================================== */
(function () {
  var mag = document.getElementById('mag');
  if (!mag) return;

  var slides = [].slice.call(mag.querySelectorAll(':scope > .mag__slide'));
  var N = slides.length;
  if (!N) return;

  var DUR = 4000;
  var TICK = 200;
  var cur = 0;
  var playing = true;
  var userStopped = false;
  var last = Date.now();
  var hovering = false;
  var wheelAt = 0;
  var flipping = false;
  var pf = null;

  var countEl = document.getElementById('magCount');
  var playBtn = document.getElementById('magPlay');
  var prevBtn = document.getElementById('magPrev');
  var nextBtn = document.getElementById('magNext');
  var menu = document.getElementById('v10menu');
  var chat = document.getElementById('chat');
  var lb = document.getElementById('lb');

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches);
  var fineHover = !!(window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches);
  var D = (window.I18N && window.KLANG && window.I18N[window.KLANG]) || null;
  var LBL_PAUSE = (D && D['mag.pause']) || (playBtn && playBtn.getAttribute('data-pause')) || 'Pause auto page turn';
  var LBL_PLAY = (D && D['mag.play']) || (playBtn && playBtn.getAttribute('data-play')) || 'Resume auto page turn';

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function setPage(i) {
    i = Math.max(0, Math.min(N - 1, i));
    cur = i;
    if (countEl) {
      var b = countEl.querySelectorAll('b');
      if (b.length > 1) b[0].textContent = pad(i + 1);
    }
    document.body.setAttribute('data-page', String(i + 1));
    document.body.classList.toggle('at-cover', i === 0);
    for (var k = 0; k < N; k++) {
      if (k === i) slides[k].setAttribute('aria-current', 'page');
      else slides[k].removeAttribute('aria-current');
    }
  }

  function idxAt() {
    if (pf) {
      try {
        var idx = pf.getCurrentPageIndex();
        if (typeof idx === 'number' && !isNaN(idx)) return Math.max(0, Math.min(N - 1, idx));
      } catch (e) {}
      return cur;
    }
    var w = mag.clientWidth || 1;
    return Math.max(0, Math.min(N - 1, Math.round(mag.scrollLeft / w)));
  }

  /* Initialize StPageFlip in full-viewport single-page mode (all viewports) */
  function initPageFlip() {
    if (!window.St || !window.St.PageFlip) return false;
    var vw = Math.max(320, Math.round(window.innerWidth || document.documentElement.clientWidth || 1440));
    var vh = Math.max(320, Math.round(window.innerHeight || document.documentElement.clientHeight || 900));

    try {
      document.body.classList.add('pf-ready');
      pf = new window.St.PageFlip(mag, {
        width: vw,
        height: vh,
        size: 'fixed',
        minWidth: 320,
        maxWidth: 4000,
        minHeight: 320,
        maxHeight: 3000,
        usePortrait: true,
        autoSize: false,
        showCover: false,
        drawShadow: true,
        maxShadowOpacity: 0.36,
        flippingTime: reduce ? 1 : 620,
        useMouseEvents: false,
        mobileScrollSupport: true,
        disableFlipByClick: false,
        clickEventForward: true,
        startZIndex: 10
      });

      pf.on('flip', function (e) {
        flipping = false;
        if (e && typeof e.data === 'number') setPage(e.data);
      });

      pf.on('changeState', function (e) {
        if (e && e.data === 'read') flipping = false;
      });

      pf.loadFromHTML(slides);
      syncSize(true);
      return true;
    } catch (err) {
      document.body.classList.remove('pf-ready');
      pf = null;
      return false;
    }
  }

  var lastW = 0;
  var lastH = 0;
  function syncSize(force) {
    if (!pf) return;
    var vw = Math.max(320, Math.round(window.innerWidth || document.documentElement.clientWidth || 1440));
    var vh = Math.max(320, Math.round(window.innerHeight || document.documentElement.clientHeight || 900));
    if (!force && vw === lastW && vh === lastH) return;
    lastW = vw;
    lastH = vh;
    try {
      var st = pf.getSettings();
      st.width = vw;
      st.height = vh;
      mag.style.minWidth = vw + 'px';
      mag.style.minHeight = vh + 'px';
      mag.style.width = vw + 'px';
      mag.style.height = vh + 'px';
      pf.update();
    } catch (e) {}
  }

  var resizeT = null;
  window.addEventListener('resize', function () {
    if (resizeT) clearTimeout(resizeT);
    resizeT = setTimeout(function () {
      syncSize(false);
    }, 90);
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      syncSize(true);
    }, 180);
  });

  function go(i, instant) {
    var target = ((i % N) + N) % N;
    if (slides[target]) slides[target].scrollTop = 0;

    if (pf) {
      if (target === cur && !instant) return;
      if (reduce || instant) {
        flipping = false;
        try {
          pf.turnToPage(target);
        } catch (e) {}
        setPage(target);
        return;
      }
      if (flipping) {
        try {
          pf.turnToPage(target);
        } catch (e) {}
        flipping = false;
        setPage(target);
        return;
      }
      flipping = true;
      try {
        if (target === cur + 1) {
          pf.flipNext('bottom');
        } else if (target === cur - 1) {
          pf.flipPrev('bottom');
        } else {
          pf.flip(target, 'bottom');
        }
        setPage(target);
      } catch (e) {
        flipping = false;
        try {
          pf.turnToPage(target);
        } catch (e2) {}
        setPage(target);
      }
      setTimeout(function () {
        flipping = false;
      }, 720);
      return;
    }

    /* Fallback if StPageFlip is unavailable */
    var w = mag.clientWidth || 1;
    var smooth = !(reduce || instant);
    try {
      mag.scrollTo({ left: target * w, top: 0, behavior: smooth ? 'smooth' : 'auto' });
    } catch (e) {
      mag.scrollLeft = target * w;
    }
    setPage(target);
  }

  /* Scroll listener only needed in fallback mode */
  var settleT = null;
  mag.addEventListener('scroll', function () {
    if (pf) return;
    if (settleT) clearTimeout(settleT);
    settleT = setTimeout(function () {
      var i = idxAt();
      if (i !== cur) setPage(i);
    }, 120);
  }, { passive: true });

  function held() {
    if (document.hidden) return true;
    if (flipping) return true;
    if (menu && menu.classList.contains('on')) return true;
    if (chat && chat.classList.contains('on')) return true;
    if (lb && lb.classList.contains('on')) return true;
    if (fineHover && hovering) return true;
    var s = slides[cur];
    if (s && s.scrollTop > 4) return true;
    return false;
  }

  function icon() {
    if (!playBtn) return;
    playBtn.classList.toggle('is-paused', !playing);
    playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    playBtn.setAttribute('aria-label', playing ? LBL_PAUSE : LBL_PLAY);
    playBtn.setAttribute('title', playing ? LBL_PAUSE : LBL_PLAY);
  }

  function stopAuto() {
    if (userStopped && !playing) return;
    userStopped = true;
    playing = false;
    icon();
  }

  function startAuto() {
    userStopped = false;
    playing = true;
    last = Date.now();
    icon();
  }

  setInterval(function () {
    if (!playing || userStopped) {
      last = Date.now();
      return;
    }
    if (held()) {
      last = Date.now();
      return;
    }
    if (Date.now() - last >= DUR) {
      last = Date.now();
      go(cur + 1);
    }
  }, TICK);

  function isField(t) {
    if (!t || !t.tagName) return false;
    var n = t.tagName;
    return n === 'INPUT' || n === 'TEXTAREA' || n === 'SELECT' || !!t.isContentEditable;
  }

  /* Touch swipe (works seamlessly alongside vertical scroll inside each slide) */
  var tX = 0, tY = 0, tT = 0, tTrack = false;
  mag.addEventListener('touchstart', function (e) {
    stopAuto();
    if (!e.touches || e.touches.length !== 1) {
      tTrack = false;
      return;
    }
    tTrack = true;
    tX = e.touches[0].clientX;
    tY = e.touches[0].clientY;
    tT = Date.now();
  }, { passive: true });

  mag.addEventListener('touchmove', function (e) {
    if (!tTrack || !e.touches || e.touches.length !== 1) return;
    var sx = e.touches[0].clientX - tX;
    var sy = e.touches[0].clientY - tY;
    if (Math.abs(sy) > Math.abs(sx) && Math.abs(sy) > 12) tTrack = false;
  }, { passive: true });

  mag.addEventListener('touchend', function (e) {
    if (!tTrack) return;
    tTrack = false;
    var t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    var dx = t.clientX - tX;
    var dy = t.clientY - tY;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.2 && Date.now() - tT < 900) {
      go(cur + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  mag.addEventListener('touchcancel', function () {
    tTrack = false;
  }, { passive: true });

  mag.addEventListener('mousedown', function () {
    stopAuto();
  });

  mag.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;
    stopAuto();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      if (Math.abs(e.deltaX) >= 24) {
        var nowX = Date.now();
        if (nowX - wheelAt >= 700) {
          wheelAt = nowX;
          go(cur + (e.deltaX > 0 ? 1 : -1));
        }
      }
      return;
    }
    var s = slides[cur];
    if (s && s.scrollHeight > s.clientHeight + 2) {
      if (e.deltaY > 0 && s.scrollTop + s.clientHeight < s.scrollHeight - 2) return;
      if (e.deltaY < 0 && s.scrollTop > 2) return;
    }
    if (e.cancelable) e.preventDefault();
    var now = Date.now();
    if (now - wheelAt < 700) return;
    wheelAt = now;
    go(cur + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  mag.addEventListener('mouseenter', function () {
    hovering = true;
  });
  mag.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen' || !e.pointerType) hovering = true;
  });
  mag.addEventListener('mouseleave', function () {
    hovering = false;
  });
  window.addEventListener('load', function () {
    last = Date.now();
    syncSize(true);
  });

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (isField(e.target)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      stopAuto();
      go(cur + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      stopAuto();
      go(cur - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      stopAuto();
      go(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      stopAuto();
      go(N - 1);
    }
  });

  if (playBtn) {
    playBtn.addEventListener('click', function () {
      if (playing) {
        playing = false;
        userStopped = true;
        icon();
      } else {
        startAuto();
      }
    });
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      stopAuto();
      go(cur - 1);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      stopAuto();
      go(cur + 1);
    });
  }

  if (menu) {
    menu.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!t) return;
      var id = t.getAttribute('href').slice(1);
      var el = id ? document.getElementById(id) : null;
      if (!el) return;
      e.preventDefault();
      var sl = el.closest ? el.closest('.mag__slide') : null;
      var i = sl ? slides.indexOf(sl) : -1;
      if (i >= 0) {
        stopAuto();
        go(i, false);
      }
    });
  }

  initPageFlip();

  var h = (location.hash || '').replace(/^#/, '');
  if (h) {
    var he = document.getElementById(h);
    var hsl = he && he.closest ? he.closest('.mag__slide') : null;
    var hi = hsl ? slides.indexOf(hsl) : -1;
    if (hi > 0) {
      go(hi, true);
      stopAuto();
    }
  }

  setPage(idxAt());
  icon();

  window.KMAG = {
    go: go,
    index: idxAt,
    isPlaying: function () { return playing; },
    slides: function () { return N; },
    flipInstance: function () { return pf; }
  };
})();
