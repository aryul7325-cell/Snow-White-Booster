/* ==========================================================================
   kdoctorvietnam.com · v15 7-Page Editorial Magazine Controller
   In-place 0.4s crossfade stage (no curl effect, no 3D, no external library)
   Preserves: finger swipe, < > arrows, mobile dock ‹ ▶ 01/07 ›, 4s auto-turn
   with pause/resume, ≡ drawer jump, keyboard/wheel, 5 language pages.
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

  /* Crossfade stage: all 7 slides are stacked in the same viewport box.
     The .cf-ready class flips the inline scroll-snap layout into the
     absolute-stacked crossfade stage (no-JS keeps the readable fallback). */
  document.body.classList.add('cf-ready');

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function showSlide(i, instant) {
    var cut = !!(instant || reduce);
    if (cut) document.body.classList.add('cf-instant');
    for (var k = 0; k < N; k++) {
      if (k === i) slides[k].classList.add('is-active');
      else slides[k].classList.remove('is-active');
    }
    if (cut) {
      /* make the swap paint in the same frame without animating, then restore transitions */
      void mag.offsetWidth;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          document.body.classList.remove('cf-instant');
        });
      });
    }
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
    return cur;
  }

  /* Go to slide i (mod N). instant = no transition (hash/deep-link jumps). */
  function go(i, instant) {
    var target = ((i % N) + N) % N;
    if (slides[target]) slides[target].scrollTop = 0;

    if (target === cur && !instant) return;

    showSlide(target, instant);
    setPage(target);
  }

  function held() {
    if (document.hidden) return true;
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

  /* initial slide */
  showSlide(0, true);
  setPage(0);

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

  icon();

  window.KMAG = {
    go: go,
    index: idxAt,
    current: function () { return cur; },
    isPlaying: function () { return playing; },
    slides: function () { return N; },
    mode: 'crossfade',
    duration: 400,
    flipInstance: function () { return null; }
  };
})();
