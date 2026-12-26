(function () {
  var root = document.documentElement;
  var params = null;
  try { params = new URLSearchParams(window.location.search); } catch (e) {}
  try {
    var qLang = params && params.get('lang');
    var savedLang = localStorage.getItem('rtp_lang');
    var lang = (qLang === 'kr' || qLang === 'en') ? qLang : (savedLang === 'kr' || savedLang === 'en' ? savedLang : 'en');
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang === 'kr' ? 'ko' : 'en');
  } catch (e) {
    root.setAttribute('data-lang', 'en');
    root.setAttribute('lang', 'en');
  }
  try {
    var qTheme = params && params.get('theme');
    var savedTheme = localStorage.getItem('rtp_theme');
    var theme = (qTheme === 'light' || qTheme === 'dark') ? qTheme : (savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'light');
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#FAFAFA' : '#0A0A0A');
  } catch (e) {
    root.setAttribute('data-theme', 'light');
  }
})();
