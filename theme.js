(() => {
  const key = 'oyun-kutusu-theme';
  const device = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = 'system';
  try {
    const saved = localStorage.getItem(key);
    if (['system', 'light', 'dark'].includes(saved)) preference = saved;
  } catch {}
  function apply() {
    const theme = preference === 'system' ? (device.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#15171c' : '#f5f6f8';
    const icon = document.getElementById('themeIcon');
    if (icon) icon.textContent = theme === 'dark' ? '☾' : '☀';
  }
  apply();
  const onThemeChange = () => { if (preference === 'system') apply(); };
  if (device.addEventListener) device.addEventListener('change', onThemeChange);
  else device.addListener(onThemeChange);
  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('themeSelect');
    select.value = preference;
    select.addEventListener('change', () => {
      preference = select.value;
      try { localStorage.setItem(key, preference); } catch {}
      apply();
    });
  });
})();
