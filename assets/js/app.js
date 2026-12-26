/* RUN.THIS.PLACE free tools — theme and language toggle (no dependencies) */
(function () {
  function getLang() {
    return document.documentElement.getAttribute('data-lang') || 'en';
  }
  function t(key, fallback) {
    var lang = getLang();
    var dict = (window.RTP_I18N && window.RTP_I18N[lang]) || {};
    return dict[key] !== undefined ? dict[key] : fallback;
  }

  function updateThemeButtons(theme) {
    var isLight = theme === 'light';
    var nextLabel = isLight ? t('theme_to_dark', 'Dark') : t('theme_to_light', 'Light');
    var icon = isLight ? '☾' : '☀';
    var ariaEn = isLight ? 'Switch to dark mode' : 'Switch to light mode';
    var ariaKr = isLight ? '다크 모드로 전환' : '라이트 모드로 전환';
    var lang = getLang();
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      btn.setAttribute('aria-label', lang === 'kr' ? ariaKr : ariaEn);
      var iconEl = btn.querySelector('.theme-toggle-icon');
      var txtEl = btn.querySelector('.theme-toggle-text');
      if (iconEl) iconEl.textContent = icon;
      if (txtEl) txtEl.textContent = nextLabel;
    });
  }

  function applyTheme(theme) {
    var valid = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', valid);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', valid === 'light' ? '#FAFAFA' : '#0A0A0A');
    try { localStorage.setItem('rtp_theme', valid); } catch (e) {}
    updateThemeButtons(valid);
    document.dispatchEvent(new CustomEvent('rtp:themechange', { detail: { theme: valid } }));
  }

  function applyLang(lang) {
    var dict = (window.RTP_I18N && window.RTP_I18N[lang]) || {};
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('lang', lang === 'kr' ? 'ko' : 'en');
    var rootEl = document.documentElement;
    if (rootEl.getAttribute('data-title-en') && rootEl.getAttribute('data-title-kr')) {
      document.title = lang === 'kr' ? rootEl.getAttribute('data-title-kr') : rootEl.getAttribute('data-title-en');
    }
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-html');
      if (dict[key] !== undefined) el.innerHTML = dict[key];
    });
    document.querySelectorAll('[data-aria-en][data-aria-kr]').forEach(function (el) {
      el.setAttribute('aria-label', lang === 'kr' ? el.getAttribute('data-aria-kr') : el.getAttribute('data-aria-en'));
    });
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-set-lang') === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    try { localStorage.setItem('rtp_lang', lang); } catch (e) {}
    updateThemeButtons(document.documentElement.getAttribute('data-theme') || 'light');
    document.dispatchEvent(new CustomEvent('rtp:langchange', { detail: { lang: lang } }));
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
    applyLang(document.documentElement.getAttribute('data-lang') || 'en');
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { applyLang(btn.getAttribute('data-set-lang')); });
    });
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(cur === 'light' ? 'dark' : 'light');
      });
    });
  });

  window.RTP_APPLY_LANG = applyLang;
  window.RTP_APPLY_THEME = applyTheme;
})();
