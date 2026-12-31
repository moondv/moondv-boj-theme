const Arin = {};

Arin.el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
Arin.ask = (msg) => chrome.runtime.sendMessage(msg).then((r) => (r && r.ok ? r.data : null), () => null);
Arin.fetchDoc = async (path) => {
  const res = await fetch(path, { credentials: 'include' });
  if (!res.ok || new URL(res.url, location.href).pathname.startsWith('/login')) throw new Error('불러올 수 없어요');
  return new DOMParser().parseFromString(await res.text(), 'text/html');
};
Arin.me = () => document.querySelector('.loginbar a.username')?.textContent.trim() || '';
Arin.handleOf = (a) => {
  const m = a.getAttribute('href')?.match(/^\/user\/([A-Za-z0-9_]+)$/);
  return m && a.textContent.trim().toLowerCase() === m[1].toLowerCase() ? m[1] : null;
};

// 메뉴를 펼칠 때 글꼴을 그제야 받으면 글자 모양이 바뀌어 보인다. 숨은 메뉴의 글자까지 미리 받아 둔다.
Arin.warmFonts = () => {
  const groups = new Map();
  for (const node of document.querySelectorAll('.header a, .header h3, .loginbar a, .content .nav-pills a, .content .dropdown-menu a')) {
    const c = getComputedStyle(node);
    const key = `${c.fontWeight} 14px ${c.fontFamily}`;
    groups.set(key, (groups.get(key) || '') + node.textContent);
  }
  for (const [font, text] of groups) document.fonts?.load(font, [...new Set(text)].join('')).catch(() => {});
};

// solved.ac 티어: 1~30은 브론즈 5부터 루비 1, 31은 마스터. 0(미등급)은 표시하지 않는다.
Arin.tierLabel = (tier) => {
  if (tier === 31) return { kind: 'master', text: '마스터' };
  if (!(tier >= 1 && tier <= 30)) return null;
  const [kind, name] = [['bronze', '브론즈'], ['silver', '실버'], ['gold', '골드'], ['platinum', '플래티넘'], ['diamond', '다이아'], ['ruby', '루비']][Math.floor((tier - 1) / 5)];
  return { kind, text: `${name} ${5 - ((tier - 1) % 5)}` };
};
Arin.tiers = (scope = document) => {
  const queue = [...scope.querySelectorAll('a[href^="/user/"]')].filter((a) => Arin.handleOf(a) && !a.dataset.arinTier && !a.closest('.header'));
  queue.forEach((a) => (a.dataset.arinTier = '1'));
  const worker = async () => {
    for (let a; (a = queue.shift()); ) {
      const tier = await Arin.ask({ type: 'tier', handle: Arin.handleOf(a) });
      if (tier === null) continue;
      const label = Arin.tierLabel(tier);
      if (label && a.dataset.arinTier !== 'image') a.prepend(Arin.el('span', { className: `arin-tier arin-tier-${label.kind}` }, label.text));
    }
  };
  for (let i = 0; i < 3; i++) worker();
};

// 백준이나 다른 확장이 넣은 티어 그림도 같은 글자로 바꾼다.
Arin.tierImages = () => {
  const swap = (img) => {
    const level = img.getAttribute('src')?.match(/\/tier(?:_small)?\/(\d+)\.svg/)?.[1];
    if (level === undefined || img.dataset.arinDone) return;
    img.dataset.arinDone = '1';
    img.classList.add('arin-gone');
    // 아이디 앞에 이미 글자가 있거나 곧 붙을 자리면 한 번만 보이게 한다.
    const user = img.closest('a[href^="/user/"]') || (img.nextElementSibling?.matches('a[href^="/user/"]') ? img.nextElementSibling : null);
    if (user?.querySelector('.arin-tier')) return;
    const label = Arin.tierLabel(Number(level));
    if (label) img.after(Arin.el('span', { className: `arin-tier arin-tier-${label.kind}` }, label.text));
    if (user) user.dataset.arinTier = 'image';
  };
  const scan = (node) => {
    if (node.nodeType !== 1) return;
    if (node.matches('img')) swap(node);
    node.querySelectorAll('img[src*="/tier"]').forEach(swap);
  };
  scan(document.body);
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true });
};

// 내 프로필 캐릭터
Arin.avatar = (s) => {
  const mine = (s.myId || Arin.me()).toLowerCase();
  if (!mine) return;
  const src = s.avatarData || chrome.runtime.getURL('images/default.png');
  const image = (className) => Arin.el('img', { className: className + ' arin-mine', src, alt: '프로필 사진' });
  document.querySelector('.loginbar a.username')?.prepend(image('arin-avatar-small'));
  const page = location.pathname.match(/^\/user\/([^/]+)/);
  if (page && page[1].toLowerCase() === mine) {
    (document.querySelector('.page-header h1') || document.querySelector('.page-header'))?.prepend(image('arin-avatar'));
  }
};

// 빠른 검색과 명령
Arin.go = (q) => {
  if (/^\d+$/.test(q)) location.href = '/problem/' + q;
  else if (q.startsWith('@')) location.href = '/user/' + encodeURIComponent(q.slice(1));
  else location.href = '/search#q=' + encodeURIComponent(q) + '&c=Problems';
};

Arin.search = () => {
  const input = Arin.el('input', { type: 'text', placeholder: '문제 번호, 제목, @아이디, /time 30', autocomplete: 'off' });
  input.setAttribute('aria-label', '빠른 검색');
  const note = Arin.el('p', { className: 'arin-search-note' });
  note.setAttribute('role', 'status');
  const dialog = Arin.el('dialog', { className: 'arin-search' }, input, note);
  document.body.append(dialog);
  input.addEventListener('input', () => {
    note.textContent = input.value.startsWith('/') ? '/time 30 (분) · /time 1:30 (시간:분) · /time 1시간 30분 · /time stop' : '';
  });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    if (!q.startsWith('/')) return Arin.go(q);
    const command = q.match(/^\/\s*time(?:\s+(.*))?$/i);
    if (!command) return void (note.textContent = '없는 명령이에요. /time 30처럼 입력하세요');
    const arg = (command[1] || '').trim();
    if (/^(stop|off|끝|종료)$/i.test(arg)) {
      chrome.storage.local.remove('timer');
      return dialog.close();
    }
    const ms = Arin.parseTime(arg);
    if (!ms) return void (note.textContent = '시간은 1초부터 24시간까지 쓸 수 있어요. 예: /time 30');
    const id = location.pathname.match(/^\/(?:problem|submit)\/(\d+)/)?.[1];
    chrome.storage.local.set({ timer: { left: ms, end: Date.now() + ms, label: id ? id + '번' : '타이머' } });
    dialog.close();
  });
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Slash' || !(e.ctrlKey || e.altKey) || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (dialog.open) return dialog.close();
    input.value = '';
    note.textContent = '';
    dialog.showModal();
  }, true);
};

// "30", "1:30", "1시간 30분", "1h 30m", "90초"를 밀리초로 바꾼다.
Arin.parseTime = (text) => {
  const t = text.toLowerCase().replace(/\s+/g, '');
  let sec = 0;
  let m;
  if ((m = t.match(/^(\d+(?:\.\d+)?)$/))) sec = m[1] * 60;
  else if ((m = t.match(/^(\d+):([0-5]?\d)$/))) sec = m[1] * 3600 + m[2] * 60;
  else if (t && (m = t.match(/^(?:(\d+)(?:시간|h))?(?:(\d+)(?:분|m))?(?:(\d+)(?:초|s))?$/))) {
    sec = (m[1] || 0) * 3600 + (m[2] || 0) * 60 + Number(m[3] || 0);
  }
  return sec >= 1 && sec <= 86400 ? Math.round(sec * 1000) : 0;
};

// Codeforces 테마 상단바의 검색창과 움직이는 밑줄 (Codeforces 테마일 때만 보인다)
Arin.retroBar = () => {
  const input = Arin.el('input', { type: 'text' });
  input.setAttribute('aria-label', '문제 검색');
  const form = Arin.el('form', { className: 'arin-retro-search' }, input);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (input.value.trim()) Arin.go(input.value.trim());
  });
  const nav = document.querySelector('.header .navbar-nav');
  if (!nav) return;
  nav.after(form);

  // 밑줄은 현재 메뉴에 있다가 마우스나 포커스를 따라간다.
  const lamp = Arin.el('li', { className: 'arin-lamp' });
  lamp.setAttribute('aria-hidden', 'true');
  nav.append(lamp);
  const move = (item) => {
    // 글자 폭에만 밑줄을 긋는다.
    const pad = item ? parseFloat(getComputedStyle(item.firstElementChild).paddingLeft) || 0 : 0;
    lamp.style.width = Math.max(0, item ? item.offsetWidth - pad * 2 : 0) + 'px';
    if (item) {
      lamp.style.left = item.offsetLeft + pad + 'px';
      lamp.style.top = item.offsetTop + item.offsetHeight - 6 + 'px';
    }
  };
  const rest = () => {
    const active = nav.querySelector(':scope > li.active');
    // More로 옮긴 메뉴를 보고 있으면 More에 밑줄을 긋는다.
    move(active && !active.offsetWidth ? nav.querySelector(':scope > li.dropdown:not(.mega-menu-fullwidth)') : active);
  };
  for (const item of nav.querySelectorAll(':scope > li:not(.arin-lamp)')) {
    item.addEventListener('mouseenter', () => move(item));
    item.addEventListener('focusin', () => move(item));
  }
  nav.addEventListener('mouseleave', rest);
  nav.addEventListener('focusout', rest);
  // 모드 전환, 글꼴 로딩, 창 크기 변경으로 메뉴 폭이 바뀌면 다시 맞춘다.
  new ResizeObserver(rest).observe(nav);
};

// 그룹 바로가기: 실제 그룹 페이지에 있는 메뉴 링크를 그대로 모은다.
Arin.groups = () => {
  const link = document.querySelector('.navbar-nav a[href^="/group/list"]');
  if (!link) return;
  const menu = Arin.el('ul', { className: 'arin-groups' });
  const item = link.parentElement;
  item.classList.add('arin-group-item');
  item.append(menu);
  let loaded = false;
  const render = (groups) => {
    menu.replaceChildren(...groups.map((g) => Arin.el('li', {},
      Arin.el('a', { className: 'arin-group-name', href: '/group/' + g.id }, g.name),
      Arin.el('span', {}, ...g.links.map((l) => Arin.el('a', { href: l.href }, l.text))))));
    if (!groups.length) menu.append(Arin.el('li', { className: 'arin-note' }, '가입한 그룹이 없어요'));
  };
  const load = async () => {
    if (loaded || !Arin.me()) return;
    loaded = true;
    const key = 'groups:' + Arin.me();
    const cached = (await chrome.storage.local.get(key))[key];
    if (cached) render(cached.groups);
    else menu.replaceChildren(Arin.el('li', { className: 'arin-note' }, '불러오는 중'));
    if (cached && Date.now() - cached.at < 3600000) return;
    try {
      const list = await Arin.fetchDoc('/group/list');
      const found = new Map();
      list.querySelectorAll('.content table a[href]').forEach((a) => {
        const m = a.getAttribute('href').match(/^\/group\/(\d+)$/);
        if (m) found.set(m[1], a.textContent.trim());
      });
      const groups = [];
      for (const [id, name] of [...found].slice(0, 15)) {
        const page = await Arin.fetchDoc('/group/' + id);
        const links = new Map();
        page.querySelectorAll('.content .nav a[href^="/"]').forEach((a) => {
          const href = a.getAttribute('href');
          if (href !== '/group/' + id && href.includes(id) && !/(admin|leave|join)/.test(href)) links.set(href, a.textContent.trim());
        });
        groups.push({ id, name, links: [...links].map(([href, text]) => ({ href, text })) });
      }
      render(groups);
      await chrome.storage.local.set({ [key]: { groups, at: Date.now() } });
    } catch {
      loaded = false;
      if (!cached) menu.replaceChildren(Arin.el('li', { className: 'arin-note' }, '그룹 목록을 불러올 수 없어요'));
    }
  };
  item.addEventListener('mouseenter', load);
  item.addEventListener('focusin', load);
};
