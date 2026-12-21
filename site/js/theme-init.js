/* Applies the saved theme / motion preference before first paint (avoids a light/dark flash). */
(function () {
  try {
    var p = JSON.parse(localStorage.getItem('cbq.progress.v1') || 'null');
    var st = (p && p.settings) || {};
    if (st.theme === 'light' || st.theme === 'dark') document.documentElement.setAttribute('data-theme', st.theme);
    if (st.motion === 'reduce') document.documentElement.classList.add('reduce-motion');
  } catch (e) { /* ignore */ }
})();
