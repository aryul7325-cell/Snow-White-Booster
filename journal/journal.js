/* Dr. Shin · Journal — three-language switcher (KO / EN / VI)
   All three language bodies stay in the HTML so search engines read every version;
   the active one is chosen from ?lang=, then the visitor's saved preference, then the browser. */
(function () {
  var root = document.documentElement;
  var KEY = 'kdrv_journal_lang';
  var panes = [].slice.call(document.querySelectorAll('[data-pane]'));
  if (!panes.length) return;

  function norm(v) {
    if (!v) return null;
    v = String(v).toLowerCase();
    if (v.indexOf('vi') === 0) return 'vi';
    if (v.indexOf('ko') === 0) return 'ko';
    if (v.indexOf('en') === 0) return 'en';
    return null;
  }
  function fromQuery() {
    try { return norm(new URLSearchParams(location.search).get('lang')); } catch (e) { return null; }
  }
  function stored() {
    try { return norm(localStorage.getItem(KEY)) || norm(localStorage.getItem('kdrv_lang')); } catch (e) { return null; }
  }

  var lang = fromQuery() || stored() || norm(navigator.language) || 'en';
  var LANGS = ['ko', 'en', 'vi'];
  if (LANGS.indexOf(lang) < 0) lang = 'en';

  root.classList.remove('nojs');
  root.classList.add('js');

  function metaDesc() {
    var tag = document.querySelector('meta[name="description"]');
    return tag;
  }

  function apply(l, keepUrl) {
    lang = l;
    root.setAttribute('lang', l === 'ko' ? 'ko' : l === 'vi' ? 'vi' : 'en');
    root.setAttribute('data-lang', l);

    panes.forEach(function (p) {
      p.classList.toggle('on', p.getAttribute('data-pane') === l);
    });

    [].forEach.call(document.querySelectorAll('[data-lang-set]'), function (b) {
      var on = b.getAttribute('data-lang-set') === l;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });

    var on = document.querySelector('[data-pane="' + l + '"]');
    if (on) {
      if (on.getAttribute('data-title')) document.title = on.getAttribute('data-title');
      var d = metaDesc();
      if (d && on.getAttribute('data-desc')) d.setAttribute('content', on.getAttribute('data-desc'));
      var ot = document.querySelector('meta[property="og:title"]');
      if (ot && on.getAttribute('data-title')) ot.setAttribute('content', on.getAttribute('data-title'));
      var od = document.querySelector('meta[property="og:description"]');
      if (od && on.getAttribute('data-desc')) od.setAttribute('content', on.getAttribute('data-desc'));
    }

    [].forEach.call(document.querySelectorAll('[data-langlink]'), function (a) {
      var base = a.getAttribute('data-langlink');
      var sep = base.indexOf('?') >= 0 ? '&' : '?';
      a.setAttribute('href', base + sep + 'lang=' + l);
    });

    try { localStorage.setItem(KEY, l); } catch (e) {}

    if (!keepUrl) {
      try {
        var u = new URL(location.href);
        if (u.searchParams.get('lang') !== l) {
          u.searchParams.set('lang', l);
          history.replaceState(null, '', u.pathname + '?' + u.searchParams.toString() + u.hash);
        }
      } catch (e) {}
    }
  }

  [].forEach.call(document.querySelectorAll('[data-lang-set]'), function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var l = b.getAttribute('data-lang-set');
      if (l === lang) return;
      apply(l);
      var y = window.scrollY;
      if (y > 260) window.scrollTo({ top: 0, behavior: 'auto' });
    });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var i = LANGS.indexOf(lang) + (e.key === 'ArrowRight' ? 1 : -1);
        if (i < 0) i = LANGS.length - 1;
        if (i >= LANGS.length) i = 0;
        var next = document.querySelector('[data-lang-set="' + LANGS[i] + '"]');
        if (next) next.click();
      }
    });
  });

  apply(lang, !!fromQuery());
})();
