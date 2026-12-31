// 화면이 그려지기 전에 테마를 적용한다.
(() => {
  const root = document.documentElement;
  const apply = (s) => {
    s.theme = themeOf(s.theme);
    root.dataset.arinTheme = s.theme;
    root.classList.toggle('arin-wide', !!s.wide);
    root.classList.toggle('arin-round', !!s.round);
    root.classList.toggle('arin-retro', !!s.retro);
    applyFont(s);
    try { localStorage.setItem('arinLook', JSON.stringify({ theme: s.theme, wide: s.wide, round: s.round, retro: s.retro })); } catch {}
  };
  const quote = (name) => `"${name.replace(/["\;{}<>]/g, '')}"`;
  function applyFont(s) {
    let style = document.getElementById('arin-font');
    if (!style) {
      style = document.createElement('style');
      style.id = 'arin-font';
      root.appendChild(style);
    }
    let css = '';
    if (s.webFont) {
      for (const f of [s.font, s.codeFont].filter(Boolean)) {
        css += `@import url("https://fonts.googleapis.com/css2?family=${encodeURIComponent(f)}&display=swap");`;
      }
    }
    if (s.font) css += `body,h1,h2,h3,h4,h5,h6,p,a,td,th,li,input,button,select,textarea,.btn,.problem-text{font-family:${quote(s.font)},sans-serif!important}`;
    if (s.codeFont) css += `pre,code,.sampledata,.CodeMirror,.CodeMirror pre,.arin-code{font-family:${quote(s.codeFont)},monospace!important}`;
    if (style.textContent !== css) style.textContent = css;
  }
  try {
    const cached = JSON.parse(localStorage.getItem('arinLook'));
    if (cached) {
      root.dataset.arinTheme = themeOf(cached.theme);
      root.classList.toggle('arin-wide', !!cached.wide);
      root.classList.toggle('arin-round', !!cached.round);
      root.classList.toggle('arin-retro', !!cached.retro);
    }
  } catch {}
  chrome.storage.local.get(DEFAULTS).then(apply);
  // 티어나 제목 캐시가 저장될 때는 화면을 다시 칠하지 않는다.
  const LOOK = ['theme', 'wide', 'round', 'retro', 'font', 'codeFont', 'webFont'];
  chrome.storage.onChanged.addListener((changes) => {
    if (LOOK.some((key) => key in changes)) chrome.storage.local.get(DEFAULTS).then(apply);
  });
})();
