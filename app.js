/* Seen share page — static router. No keys, no API calls; optional TMDB poster via ?p=. */
(function () {
  'use strict';

  /* ---- Configuration ---------------------------------------------------- */
  // App Store numeric id. 6760275483 is the id already referenced by the app
  // (SeenURL.appStore). Set APP_STORE_LIVE = true once Seen is published.
  var APP_STORE_ID = '6760275483';
  var APP_STORE_LIVE = false;
  /* ----------------------------------------------------------------------- */

  var RE_ID = /^[0-9]{1,10}$/;
  var RE_NUM = /^[0-9]{1,4}$/;
  var RE_USER = /^[A-Za-z0-9_.-]{1,40}$/;
  var RE_POSTER = /^\/[A-Za-z0-9_-]+\.(jpg|png)$/;
  var TMDB_IMG = 'https://image.tmdb.org/t/p/w342';
  var MAX_TITLE = 120;

  var STR = {
    en: {
      dir: 'ltr',
      toggle: 'العربية',
      toggleLang: 'ar',
      kind_movie: 'Movie',
      kind_tv: 'TV show',
      kind_episode: 'Episode',
      kind_person: 'Person',
      kind_user: 'Profile',
      def_movie: 'A movie shared with you',
      def_tv: 'A show shared with you',
      def_episode: 'An episode shared with you',
      def_person: 'Someone shared a person with you',
      ep_line: 'Season {s} · Episode {e}',
      user_lead: 'Check out this profile on Seen.',
      item_lead: 'Shared from Seen. Open it in the app to track it, rate it and add it to your lists.',
      land_title: 'Seen',
      land_lead: 'Track the movies and shows you watch, and share them with friends.',
      open: 'Open in Seen',
      store_live: 'Download on the App Store',
      store_soon: 'Coming soon on the App Store',
      have_app: 'Already have Seen? Tap “Open in Seen”.',
      no_app_live: 'Don’t have Seen yet? Download it from the App Store.',
      no_app_soon: 'Don’t have Seen yet? It’s coming soon to the App Store.',
      inapp: 'If nothing happens, open this page in Safari (⋯ → Open in Safari).',
      privacy: 'Privacy',
      support: 'Support',
      tmdb: 'Images from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.'
    },
    ar: {
      dir: 'rtl',
      toggle: 'English',
      toggleLang: 'en',
      kind_movie: 'فيلم',
      kind_tv: 'مسلسل',
      kind_episode: 'حلقة',
      kind_person: 'شخصية',
      kind_user: 'ملف شخصي',
      def_movie: 'فيلم تمت مشاركته معك',
      def_tv: 'مسلسل تمت مشاركته معك',
      def_episode: 'حلقة تمت مشاركتها معك',
      def_person: 'شخصية تمت مشاركتها معك',
      ep_line: 'الموسم {s} · الحلقة {e}',
      user_lead: 'اطّلع على هذا الملف الشخصي في Seen.',
      item_lead: 'تمت المشاركة من Seen. افتحه في التطبيق لتتابعه وتقيّمه وتضيفه لقوائمك.',
      land_title: 'Seen',
      land_lead: 'تابع الأفلام والمسلسلات التي تشاهدها وشاركها مع أصدقائك.',
      open: 'افتح في Seen',
      store_live: 'حمّل من App Store',
      store_soon: 'قريباً على App Store',
      have_app: 'عندك تطبيق Seen؟ اضغط «افتح في Seen».',
      no_app_live: 'ما عندك Seen للحين؟ حمّله من App Store.',
      no_app_soon: 'ما عندك Seen للحين؟ بيتوفر قريباً على App Store.',
      inapp: 'إذا ما صار شيء، افتح الصفحة في Safari (⋯ ← فتح في Safari).',
      privacy: 'الخصوصية',
      support: 'الدعم',
      tmdb: 'الصور من TMDB. هذا المنتج يستخدم TMDB API لكنه غير معتمد أو موثّق من TMDB.'
    }
  };

  function safeDecode(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  /** Parse a pathname into a route. Returns null for unknown paths (generic landing). */
  function parseRoute(pathname) {
    var p = String(pathname || '').split('/').filter(function (s) { return s.length > 0; }).map(safeDecode);
    if (p.length === 2 && p[0] === 'movie' && RE_ID.test(p[1])) {
      return { kind: 'movie', id: p[1], scheme: 'seenapp://movie/' + p[1] };
    }
    if (p[0] === 'tv' && p.length >= 2 && RE_ID.test(p[1])) {
      if (p.length === 2) {
        return { kind: 'tv', id: p[1], scheme: 'seenapp://tv/' + p[1] };
      }
      if (p.length === 6 && p[2] === 'season' && RE_NUM.test(p[3]) &&
          p[4] === 'episode' && RE_NUM.test(p[5])) {
        return {
          kind: 'episode', id: p[1], season: String(+p[3]), episode: String(+p[5]),
          scheme: 'seenapp://tv/' + p[1] + '/season/' + p[3] + '/episode/' + p[5]
        };
      }
      return null;
    }
    if (p.length === 2 && p[0] === 'person' && RE_ID.test(p[1])) {
      return { kind: 'person', id: p[1], scheme: 'seenapp://person/' + p[1] };
    }
    if (p.length === 2 && p[0] === 'u' && RE_USER.test(p[1]) && p[1].replace(/\./g, '').length > 0) {
      // App route is "user", not "u".
      return { kind: 'user', user: p[1], scheme: 'seenapp://user/' + encodeURIComponent(p[1]) };
    }
    return null;
  }

  /** Read optional ?t=<title>&p=<poster path>; invalid values are dropped. */
  function parseExtras(search) {
    var out = { title: null, poster: null };
    var q;
    try { q = new URLSearchParams(search || ''); } catch (e) { return out; }
    var t = q.get('t');
    if (t) {
      t = t.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
      if (t.length > MAX_TITLE) t = t.slice(0, MAX_TITLE) + '…';
      if (t) out.title = t;
    }
    var p = q.get('p');
    if (p && RE_POSTER.test(p)) out.poster = TMDB_IMG + p;
    return out;
  }

  function pickLang() {
    try {
      var saved = window.localStorage.getItem('seen-lang');
      if (saved === 'ar' || saved === 'en') return saved;
    } catch (e) { /* storage blocked */ }
    var langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'en'];
    return /^ar\b/i.test(String(langs[0])) ? 'ar' : 'en';
  }

  function isInAppBrowser(ua) {
    return /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|Twitter|LinkedInApp|GSA\/|MicroMessenger/i.test(ua || '');
  }

  function storeIsLive() {
    return APP_STORE_LIVE && /^[0-9]{6,12}$/.test(APP_STORE_ID);
  }

  function render(lang, route, extras) {
    var s = STR[lang];
    var $ = function (id) { return document.getElementById(id); };
    var html = document.documentElement;
    html.lang = lang;
    html.dir = s.dir;

    var toggle = $('lang-toggle');
    toggle.textContent = s.toggle;
    toggle.lang = s.toggleLang;
    toggle.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');

    $('privacy').textContent = s.privacy;
    $('support').textContent = s.support;
    $('tmdb').textContent = s.tmdb;

    var store = $('store');
    if (storeIsLive()) {
      store.textContent = s.store_live;
      store.setAttribute('href', 'https://apps.apple.com/app/id' + APP_STORE_ID);
      store.removeAttribute('aria-disabled');
      store.classList.add('is-live');
    } else {
      store.textContent = s.store_soon;
      store.removeAttribute('href');
      store.setAttribute('aria-disabled', 'true');
      store.classList.remove('is-live');
    }
    var noApp = storeIsLive() ? s.no_app_live : s.no_app_soon;

    var kindEl = $('kind'), titleEl = $('title'), subEl = $('sub'), leadEl = $('lead');
    var openEl = $('open'), noteEl = $('note'), posterEl = $('poster'), imgEl = $('poster-img');

    subEl.textContent = '';
    subEl.hidden = true;
    posterEl.classList.toggle('is-person', !!route && route.kind === 'person');

    if (!route) {
      kindEl.hidden = true;
      titleEl.textContent = s.land_title;
      leadEl.textContent = s.land_lead;
      openEl.hidden = true;
      noteEl.textContent = noApp;
      posterEl.classList.remove('has-img');
      document.title = 'Seen';
      return;
    }

    kindEl.hidden = false;
    kindEl.textContent = s['kind_' + route.kind];

    var title;
    if (route.kind === 'user') {
      title = '@' + route.user;
      leadEl.textContent = s.user_lead;
    } else {
      title = extras.title || s['def_' + route.kind];
      leadEl.textContent = s.item_lead;
    }
    titleEl.textContent = title;
    titleEl.setAttribute('dir', 'auto');

    if (route.kind === 'episode') {
      subEl.textContent = s.ep_line.replace('{s}', route.season).replace('{e}', route.episode);
      subEl.hidden = false;
    }

    openEl.textContent = s.open;
    openEl.setAttribute('href', route.scheme);
    openEl.hidden = false;
    noteEl.textContent = s.have_app + ' ' + noApp;

    if (extras.poster && route.kind !== 'user') {
      if (imgEl.getAttribute('src') !== extras.poster) {
        imgEl.onerror = function () { imgEl.removeAttribute('src'); posterEl.classList.remove('has-img'); };
        imgEl.onload = function () { posterEl.classList.add('has-img'); };
        imgEl.setAttribute('src', extras.poster);
      } else if (imgEl.complete && imgEl.naturalWidth) {
        posterEl.classList.add('has-img');
      }
      imgEl.alt = title;
    } else {
      imgEl.removeAttribute('src');
      posterEl.classList.remove('has-img');
    }

    document.title = title + ' · Seen';
  }

  function init() {
    var route = parseRoute(window.location.pathname);
    var extras = parseExtras(window.location.search);
    var lang = pickLang();
    var hint = document.getElementById('inapp-hint');

    function draw() {
      render(lang, route, extras);
      if (route && isInAppBrowser(navigator.userAgent)) {
        hint.textContent = STR[lang].inapp;
        hint.hidden = false;
      } else {
        hint.hidden = true;
      }
    }

    document.getElementById('lang-toggle').addEventListener('click', function () {
      lang = lang === 'ar' ? 'en' : 'ar';
      try { window.localStorage.setItem('seen-lang', lang); } catch (e) { /* ignore */ }
      draw();
    });

    draw();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseRoute: parseRoute, parseExtras: parseExtras, isInAppBrowser: isInAppBrowser };
  } else if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})();
