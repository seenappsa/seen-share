/* Seen share page — static router. No keys, no network calls except optional TMDB images. */
(function () {
  'use strict';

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
      item_lead: 'Shared from Seen — track the movies and shows you watch.',
      land_title: 'Seen',
      land_lead: 'Track the movies and shows you watch, and share them with friends.',
      open: 'Open in Seen',
      store: 'App Store — Coming soon',
      have_app: 'Already have Seen? Tap “Open in Seen”.',
      no_app: 'Don’t have Seen yet? It’s coming soon to the App Store.',
      inapp: 'If nothing happens, open this page in Safari (⋯ → Open in Safari).'
    },
    ar: {
      dir: 'rtl',
      toggle: 'English',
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
      item_lead: 'تمت المشاركة من Seen — تابع الأفلام والمسلسلات التي تشاهدها.',
      land_title: 'Seen',
      land_lead: 'تابع الأفلام والمسلسلات التي تشاهدها وشاركها مع أصدقائك.',
      open: 'افتح في Seen',
      store: 'App Store — قريباً',
      have_app: 'لديك تطبيق Seen؟ اضغط «افتح في Seen».',
      no_app: 'ليس لديك Seen بعد؟ سيتوفر قريباً على App Store.',
      inapp: 'إذا لم يحدث شيء، افتح الصفحة في Safari (⋯ ← فتح في Safari).'
    }
  };

  /** Parse a pathname into a route. Returns null for unknown paths. */
  function parseRoute(pathname) {
    var p = String(pathname || '').split('/').filter(function (s) { return s.length > 0; });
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
    if (p.length === 2 && p[0] === 'u' && RE_USER.test(p[1])) {
      // App route is "user", not "u".
      return { kind: 'user', user: p[1], scheme: 'seenapp://user/' + p[1] };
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

  function render(lang, route, extras) {
    var s = STR[lang];
    var $ = function (id) { return document.getElementById(id); };
    var html = document.documentElement;
    html.lang = lang;
    html.dir = s.dir;

    $('lang-toggle').textContent = s.toggle;
    $('store').textContent = s.store;

    var kindEl = $('kind'), titleEl = $('title'), subEl = $('sub'), leadEl = $('lead');
    var openEl = $('open'), noteEl = $('note'), posterEl = $('poster'), imgEl = $('poster-img');

    subEl.textContent = '';
    subEl.hidden = true;

    if (!route) {
      kindEl.hidden = true;
      titleEl.textContent = s.land_title;
      leadEl.textContent = s.land_lead;
      openEl.hidden = true;
      noteEl.textContent = s.no_app;
      posterEl.hidden = true;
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

    if (route.kind === 'episode') {
      subEl.textContent = s.ep_line.replace('{s}', route.season).replace('{e}', route.episode);
      subEl.hidden = false;
    }

    openEl.textContent = s.open;
    openEl.setAttribute('href', route.scheme);
    openEl.hidden = false;
    noteEl.textContent = s.have_app + ' ' + s.no_app;

    if (extras.poster && route.kind !== 'user') {
      if (imgEl.getAttribute('src') !== extras.poster) {
        imgEl.onerror = function () { imgEl.removeAttribute('src'); posterEl.classList.remove('has-img'); };
        imgEl.setAttribute('src', extras.poster);
      }
      imgEl.alt = title;
      posterEl.classList.add('has-img');
    }
    posterEl.hidden = false;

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
