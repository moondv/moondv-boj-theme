const theme = document.getElementById('theme');
const wide = document.getElementById('wide');
const round = document.getElementById('round');
const retro = document.getElementById('retro');
for (const [value, name] of Object.entries(THEMES)) theme.add(new Option(name, value));
chrome.storage.local.get(DEFAULTS).then((s) => {
  s.theme = themeOf(s.theme); document.documentElement.dataset.arinTheme = s.theme; if (s.avatarData) document.getElementById('preview').src = s.avatarData; theme.value = s.theme; dropdown(theme); wide.checked = s.wide; round.checked = s.round; retro.checked = s.retro; });
theme.addEventListener('change', () => {
  document.documentElement.dataset.arinTheme = theme.value;
  chrome.storage.local.set({ theme: theme.value });
});
wide.addEventListener('change', () => chrome.storage.local.set({ wide: wide.checked }));
round.addEventListener('change', () => chrome.storage.local.set({ round: round.checked }));
retro.addEventListener('change', () => chrome.storage.local.set({ retro: retro.checked }));
document.getElementById('more').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  parent.postMessage({ arinClose: true }, '*');
});

// 백준 페이지 안의 창에 높이와 닫기를 알린다.
document.addEventListener('keydown', (e) => e.key === 'Escape' && parent.postMessage({ arinClose: true }, '*'));
new ResizeObserver(() => parent.postMessage({ arinHeight: document.querySelector('main').offsetHeight }, '*')).observe(document.querySelector('main'));
