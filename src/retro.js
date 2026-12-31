// Codeforces 테마 화면: 두 번째 메뉴, 둥근 상자, 오른쪽 상자들, 프로필
const TIERS = [['bronze', '브론즈'], ['silver', '실버'], ['gold', '골드'], ['platinum', '플래티넘'], ['diamond', '다이아'], ['ruby', '루비']];

Arin.cached = async (key, ms, load) => {
  const hit = (await chrome.storage.local.get(key))[key];
  if (hit && Date.now() - hit.at < ms) return hit.data;
  const data = await load();
  await chrome.storage.local.set({ [key]: { data, at: Date.now() } });
  return data;
};
Arin.mine = (s) => s.myId || Arin.me();
Arin.photoOf = (s) => s.avatarData || chrome.runtime.getURL('images/default.png');
// "a | b | c"
Arin.bar = (...nodes) => nodes.filter(Boolean).flatMap((n, i) => (i ? [' | ', n] : [n]));

const box = (title, ...body) => Arin.el('section', { className: 'arin-box' }, Arin.el('h3', {}, '→ ' + title), ...body);
const link = (href, text, className = '') => Arin.el('a', { href, className }, text);
const userLink = (id, color) => {
  const a = Arin.el('a', { href: '/user/' + id }, Arin.el('span', { className: color }, id));
  a.dataset.arinTier = '1';
  return a;
};

Arin.nextContest = () => Arin.cached('side:contest', 600000, async () => {
  const doc = await Arin.fetchDoc('/contest/official/list');
  const list = [...doc.querySelectorAll('td[data-timestamp-start]')].map((td) => {
    const a = td.closest('tr').querySelector('a[href^="/contest/"]');
    return { start: Number(td.dataset.timestampStart), end: Number(td.dataset.timestamp), href: a?.getAttribute('href'), name: a?.textContent.trim() };
  });
  return list.filter((c) => c.href && c.end * 1000 > Date.now()).sort((a, b) => a.start - b.start).slice(0, 5);
});
Arin.topUsers = () => Arin.cached('side:rank', 3600000, async () => {
  const doc = await Arin.fetchDoc('/ranklist');
  return [...doc.querySelectorAll('#ranklist tbody tr')].slice(0, 10).map((tr) => {
    const a = tr.querySelector('a[href^="/user/"]');
    return { rank: tr.cells[0].textContent.trim(), id: a.textContent.trim(), color: a.querySelector('span')?.className || '', solved: tr.cells[3].textContent.trim() };
  });
});

Arin.sidebar = (s) => {
  const side = Arin.el('aside', { className: 'arin-side' });
  const contest = Arin.el('div', { className: 'arin-center' }, 'Loading');
  side.append(box('Pay attention', contest));
  Arin.nextContest().then((list) => {
    const c = list.find((x) => x.end * 1000 > Date.now());
    if (!c) return contest.replaceChildren('No upcoming contests');
    const wait = c.start * 1000 - Date.now();
    const hours = Math.floor(wait / 3600000);
    const when = wait <= 0 ? 'Running' : hours >= 48 ? `${Math.floor(hours / 24)} days` : hours >= 1 ? `${hours} hours` : `${Math.ceil(wait / 60000)} minutes`;
    contest.replaceChildren(Arin.el('b', {}, wait > 0 ? 'Before contest' : 'Current contest'), link(c.href, c.name), Arin.el('span', { className: 'arin-dim' }, when));
  }, () => contest.replaceChildren('Could not load'));

  const me = Arin.me();
  if (me) {
    const settings = document.querySelector('.loginbar a[href^="/modify"], .loginbar a[href^="/setting"]')?.getAttribute('href');
    const items = [['/user/' + me, 'Profile'], settings && [settings, 'Settings'], ['/status?user_id=' + me, 'Submissions'], ['/group/list', 'Groups'], ['/board/list/all', 'Board']].filter(Boolean);
    side.append(box(me, Arin.el('div', { className: 'arin-me' },
      Arin.el('ul', {}, ...items.map(([href, text]) => Arin.el('li', {}, link(href, text)))),
      s.avatar ? Arin.el('div', {}, Arin.el('img', { className: 'arin-photo arin-mine', src: Arin.photoOf(s), alt: '' }), me) : '')));
  }

  const top = Arin.el('div', { className: 'arin-center' }, 'Loading');
  side.append(box('Top solved', top));
  Arin.topUsers().then((list) => {
    const row = (tag, ...cells) => Arin.el('tr', {}, ...cells.map((c) => Arin.el(tag, {}, c)));
    top.className = '';
    top.replaceChildren(
      Arin.el('table', {}, Arin.el('thead', {}, row('th', '#', 'User', 'Solved')), Arin.el('tbody', {}, ...list.map((u) => row('td', u.rank, userLink(u.id, u.color), u.solved)))),
      Arin.el('p', { className: 'arin-more' }, link('/ranklist', 'View all →')));
  }, () => top.replaceChildren('Could not load'));
  return side;
};

// 푼 문제 그래프: 난이도 30단계 막대와 티어 색 띠
Arin.solvedChart = (stats) => {
  const W = 640, H = 240, L = 44, T = 10, B = 24;
  const svg = (tag, attrs, text) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const solved = Array.from({ length: 30 }, (_, i) => stats.find((x) => x.level === i + 1)?.solved || 0);
  const peak = Math.max(...solved, 1);
  const unit = 10 ** Math.floor(Math.log10(peak));
  const step = Math.max(1, [1, 2, 5, 10].map((k) => (k * unit) / 2).find((k) => peak / k <= 5));
  const max = Math.ceil(peak / step) * step;
  const w = (W - L - 2) / 30;
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '난이도별 푼 문제 수' });
  TIERS.forEach(([kind, name], i) => {
    root.append(svg('rect', { class: `arin-band arin-band-${kind}`, x: L + i * 5 * w, y: T, width: 5 * w, height: H - T - B }));
    root.append(svg('text', { x: L + (i * 5 + 2.5) * w, y: H - 8, 'text-anchor': 'middle' }, name));
  });
  for (let v = 0; v <= max; v += step) {
    root.append(svg('line', { x1: L, x2: W - 2, y1: y(v), y2: y(v) }), svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, v));
  }
  solved.forEach((v, i) => {
    const bar = svg('rect', { class: `arin-bar arin-bar-${TIERS[Math.floor(i / 5)][0]}`, x: L + i * w + 2, y: y(v), width: w - 4, height: H - B - y(v) });
    bar.append(svg('title', {}, `${Arin.tierLabel(i + 1).text}: ${v}`));
    root.append(bar);
  });
  root.append(svg('rect', { class: 'arin-frame', x: L, y: T, width: W - L - 2, height: H - T - B }));
  return root;
};

Arin.profile = (s) => {
  const id = location.pathname.match(/^\/user\/([A-Za-z0-9_]+)\/?$/)?.[1];
  const header = document.querySelector('.content .page-header');
  if (!id || !header) return null;
  const mine = id.toLowerCase() === Arin.mine(s).toLowerCase();
  const rank = Arin.el('div', { className: 'arin-rank' }, ' ');
  const name = Arin.el('h1', {}, id);
  const info = Arin.el('ul', {});
  const line = (icon, ...body) => info.append(Arin.el('li', { className: 'arin-i arin-i-' + icon }, ...body));

  const message = header.querySelector('blockquote')?.textContent.trim();
  // 원래 통계표의 줄을 그대로 옮긴다. 링크도 유지한다.
  const table = document.querySelector('#statics');
  const icons = { '등수': 'star', '맞은 문제': 'blue', '학교/회사': 'home', 'solved.ac': 'blue' };
  for (const tr of table?.rows || []) {
    const th = tr.cells[0];
    const td = tr.cells[1];
    if (!th || !td) continue;
    const label = th.textContent.trim();
    line(icons[label] || 'dot', ({ '제출': 'Submissions', '학교/회사': 'Organization' }[label] || EN[label] || label) + ': ', ...[...td.childNodes].map((n) => n.cloneNode(true)));
  }
  line('list', link('/status?user_id=' + id, 'View submissions'));
  line('blue', link('https://solved.ac/profile/' + id, 'solved.ac profile'));
  const settings = document.querySelector('.loginbar a[href^="/modify"], .loginbar a[href^="/setting"]')?.getAttribute('href');
  if (mine && settings) line('gear', link(settings, 'Change settings'));

  const photo = Arin.el('div', { className: 'arin-photo-frame', hidden: true });
  const show = (src, own) => {
    const button = (text, run) => {
      const b = Arin.el('button', { type: 'button', className: 'arin-link' }, text);
      b.addEventListener('click', run);
      return b;
    };
    photo.replaceChildren(Arin.el('img', { className: 'arin-photo' + (own ? ' arin-mine' : ''), src, alt: id }));
    if (own) {
      photo.append(Arin.el('div', {}, ...Arin.bar(
        button('Change photo', () => Arin.ask({ type: 'options' })),
        button('Unset photo', () => chrome.storage.local.set({ avatarData: '' })))));
    }
    photo.hidden = false;
  };
  if (mine && s.avatar) show(Arin.photoOf(s), true);

  const chart = Arin.el('div', { className: 'arin-round arin-chart', hidden: true });
  Arin.ask({ type: 'user', handle: id }).then((user) => {
    const label = user && Arin.tierLabel(user.tier);
    rank.textContent = label ? label.text : 'Unrated';
    if (label) for (const n of [rank, name]) n.classList.add('arin-tier-' + label.kind);
    if (photo.hidden && user?.photo) show(user.photo, false);
  });
  Arin.ask({ type: 'stats', handle: id }).then((stats) => {
    if (!stats?.length) return;
    chart.append(Arin.el('b', {}, 'Solved by difficulty'), Arin.solvedChart(stats));
    chart.hidden = false;
  });

  header.classList.add('arin-replaced');
  (table?.closest('[class*="col-"]') || table)?.classList.add('arin-replaced');
  const text = Arin.el('div', {}, rank, name, message ? Arin.el('p', { className: 'arin-dim' }, message) : '', info);
  return [Arin.el('div', { className: 'arin-round arin-profile' }, text, photo), chart];
};

// 문제 페이지: 제한과 통계 표를 제목 아래 가운데 글로 바꾼다.
Arin.statement = () => {
  const id = location.pathname.match(/^\/problem\/(\d+)$/)?.[1];
  const table = document.querySelector('#problem-info');
  const title = document.querySelector('#problem_title');
  if (!id || !table?.tBodies[0]?.rows[0] || !title) return;
  // 즐겨찾기 별: 아이콘, 이름, 글자 중 하나로 찾아 버튼째 숨긴다. 언어 선택은 건드리지 않는다.
  const hideStars = () => {
    const icon = '.fa-star, .fa-star-o, .fa-bookmark, .fa-bookmark-o, .glyphicon-star, .glyphicon-star-empty, [class*="bookmark"], [id*="bookmark"], [class*="favorite"], [id*="favorite"], img[src*="star."], img[src*="bookmark"]';
    const area = document.querySelector('.content');
    const found = [...area.querySelectorAll(icon), ...[...area.querySelectorAll('.page-header *')].filter((n) => !n.children.length && /^[★☆⭐]\ufe0f?$/.test(n.textContent.trim()))];
    for (const node of found) {
      const target = node.closest('button, a, .btn') || node;
      if (target.closest('.problem-text, .arin-star') || target.querySelector('#problem_title, #lang-select-button')) continue;
      target.classList.add('arin-star');
    }
  };
  hideStars();
  new MutationObserver(hideStars).observe(document.querySelector('.content'), { childList: true, subtree: true });
  title.dataset.arinNo = id + '. ';
  document.querySelector('.content').classList.add('arin-statement');
  const names = { '시간 제한': 'time limit per test', '메모리 제한': 'memory limit per test', '제출': 'submissions', '정답': 'accepted', '맞힌 사람': 'solved by', '정답 비율': 'ratio' };
  const facts = [...table.tHead.rows[0].cells].map((th, i) => {
    const label = th.textContent.trim();
    const value = table.tBodies[0].rows[0].cells[i].textContent.trim().replace(/^([\d.]+) 초/, (_, n) => `${n} second${n === '1' ? '' : 's'}`).replace(/^(\d+) MB/, '$1 megabytes');
    return { limit: label.includes('제한'), text: `${names[label] || label}: ${value}` };
  });
  const lines = [...facts.filter((f) => f.limit).map((f) => f.text), facts.filter((f) => !f.limit).map((f) => f.text).join(' | ')];
  table.before(Arin.el('div', { className: 'arin-limits' }, ...lines.map((t) => Arin.el('p', {}, t))));
  table.classList.add('arin-replaced');
};

// 덜 쓰는 메뉴를 More에 모은다. 원래 항목은 두고 복사본을 넣어서, Codeforces 테마를 끄면 그대로 돌아온다.
Arin.moreMenus = () => {
  const header = document.querySelector('.header .navbar-nav');
  const menu = header?.querySelector(':scope > li.dropdown:not(.mega-menu-fullwidth) > .dropdown-menu');
  if (!menu || menu.querySelector('.arin-extra')) return;
  const copies = ['/workbook/top', '/status', '/board/list/all'].map((href) => {
    const a = header.querySelector(`:scope > li > a[href="${href}"]`);
    return a && Arin.el('li', { className: 'arin-extra' }, link(href, a.textContent.trim()));
  });
  menu.prepend(...copies.filter(Boolean));
};
Arin.problemMenu = (pills) => {
  const items = [...pills.children];
  const href = (li) => li.querySelector('a')?.getAttribute('href') || '';
  const id = items.map((li) => href(li).match(/^\/problem\/(\d+)$/)?.[1]).find(Boolean);
  if (!id) return;
  const isMine = (li) => /^\/status\?/.test(href(li)) && /user_id=\w|from_mine=1/.test(href(li));
  const submit = items.find((li) => href(li).startsWith('/submit/'));
  if (submit && Arin.me() && !items.some(isMine)) {
    submit.after(Arin.el('li', { className: 'arin-extra' }, link(`/status?from_mine=1&problem_id=${id}&user_id=${Arin.me()}`, '내 제출')));
  }
  const rest = items.filter((li) => href(li) && li !== submit && !isMine(li) && href(li) !== '/problem/' + id);
  if (!rest.length) return;
  const toggle = link('#', '더 보기');
  toggle.addEventListener('click', (e) => e.preventDefault());
  const more = Arin.el('li', { className: 'dropdown arin-extra' }, toggle, Arin.el('ul', { className: 'dropdown-menu' }, ...rest.map((li) => li.cloneNode(true))));
  more.classList.toggle('active', rest.some((li) => li.classList.contains('active')));
  rest.forEach((li) => li.classList.add('arin-moved'));
  pills.append(more);
};

// 로그인: 칸 왼쪽에 이름을 붙이고 아래 안내를 짧은 링크로 바꾼다. 폼 자체는 그대로 쓴다.
Arin.loginForm = () => {
  const form = document.querySelector('#login_form');
  if (!form) return;
  for (const [name, text] of [['login_user_id', 'Handle/Email'], ['login_password', 'Password']]) {
    const input = form.elements[name];
    if (!input) continue;
    input.id ||= 'arin-' + name;
    input.closest('.input-group')?.prepend(Arin.el('label', { className: 'arin-extra', htmlFor: input.id }, text));
  }
  const links = [['/forget', 'Forgot your password?'], ['/register', 'Register']].map(([href, text]) => {
    const a = form.querySelector(`a[href^="${href}"]`);
    a?.closest('p')?.classList.add('arin-moved');
    return a && link(a.getAttribute('href'), text);
  });
  form.append(Arin.el('div', { className: 'arin-extra arin-form-links' }, ...Arin.bar(...links)));
};

// 첫 화면: 가운데에 공지 글, 오른쪽에 새 글과 새 문제. 원래 목록은 남겨 두고 숨긴다.
Arin.notices = () => Arin.cached('home:notices', 3600000, async () => {
  const doc = await Arin.fetchDoc('/board/list/notice');
  const rows = [...doc.querySelectorAll('tbody tr')].map((tr) => {
    const a = tr.querySelector('a[href^="/board/view/"]');
    return a && {
      href: a.getAttribute('href'), title: a.textContent.trim(),
      by: tr.querySelector('a[href^="/user/"]')?.textContent.trim() || '',
      at: Number(tr.querySelector('.show-date')?.dataset.timestamp) || 0,
      notice: !!tr.querySelector('a[href="/board/list/1"]')
    };
  }).filter((p) => p?.notice).sort((x, y) => y.at - x.at).slice(0, 5);
  return Promise.all(rows.map(async (post) => {
    const text = [];
    try {
      const body = (await Arin.fetchDoc(post.href)).querySelector('.content.post');
      body?.querySelectorAll('script, style').forEach((n) => n.remove());
      let size = 0;
      for (const p of body?.querySelectorAll('p, li') || []) {
        const line = p.textContent.trim();
        // 줄 전체에 취소선이 그어진 문단은 건너뛰고, 일부만이면 취소선을 살린다.
        if (!line || [...p.querySelectorAll('del')].map((n) => n.textContent).join('').trim() === line) continue;
        if (size + line.length > 500) break;
        size += line.length;
        const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        const parts = [];
        for (let n; (n = walker.nextNode()); ) parts.push([n.data, !!n.parentElement.closest('del')]);
        text.push(parts);
      }
    } catch {}
    return { ...post, text };
  }));
});
Arin.ago = (at) => {
  const days = Math.floor((Date.now() / 1000 - at) / 86400);
  const say = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;
  return days < 1 ? 'today' : days < 30 ? say(days, 'day') : days < 365 ? say(Math.floor(days / 30), 'month') : say(Math.floor(days / 365), 'year');
};
Arin.home = (content) => {
  if (location.pathname !== '/' || !content.querySelector('.blog-twitter')) return null;
  document.documentElement.classList.add('arin-at-home');
  const old = Arin.el('div', { className: 'arin-home' }, ...content.childNodes);
  const posts = Arin.el('div', { className: 'arin-posts arin-extra' }, 'Loading');
  content.append(posts, old);
  Arin.notices().then((list) => {
    if (!list.length) throw new Error('empty');
    posts.replaceChildren(...list.map((p) => Arin.el('article', { className: 'arin-post' },
      Arin.el('h2', {}, link(p.href, p.title)),
      Arin.el('div', { className: 'arin-by' }, 'By ', link('/user/' + p.by, p.by), p.at ? ', ' + Arin.ago(p.at) : ''),
      ...p.text.map((t) => Arin.el('p', {}, ...t.map(([part, struck]) => (struck ? Arin.el('del', {}, part) : part)))),
      link(p.href, 'Read more »'))));
  }).catch(() => posts.replaceChildren('Could not load. ', link('/board/list/notice', 'Notice')));
  return posts;
};
// 첫 화면에 원래 있던 목록을 오른쪽 상자로 복사한다.
Arin.homeBoxes = () => [['/board', 'Recent actions'], ['/problem/added/0', 'New problems'], ['/problem/added/1', 'New English problems']].map(([href, title]) => {
  const items = [...document.querySelectorAll('.arin-home .blog-twitter')].find((n) => n.querySelector(`.headline a[href="${href}"]`))?.querySelectorAll('.blog-twitter-inner');
  if (!items?.length) return '';
  return box(title,
    Arin.el('ul', { className: 'arin-list' }, ...[...items].map((item) => {
      const user = item.querySelector('a[href^="/user/"]');
      const a = item.querySelector('a.article-subject');
      const id = user?.getAttribute('href').slice(6);
      const name = a.textContent.trim().replace(/^(\d+)번\s+/, '$1. ');
      return Arin.el('li', {}, ...(id ? [link('/user/' + id, id), ' → '] : []), link(a.getAttribute('href'), name));
    })),
    Arin.el('p', { className: 'arin-more' }, link(href, 'View all →')));
});

Arin.retroLayout = (s) => {
  const content = document.querySelector('.wrapper > .container.content');
  if (!content || content.dataset.arinRetro) return;
  content.dataset.arinRetro = '1';
  Arin.loginForm();
  const row = Arin.home(content) || content.querySelector(':scope > .row');
  if (!row) return;

  const pills = row.querySelector(':scope > [class*="col-"] > ul.nav-pills');
  if (pills) {
    if (pills.matches('.problem-menu')) Arin.problemMenu(pills);
    row.before(Arin.el('div', { className: 'arin-second' }, pills));
    content.classList.add('arin-has-second');
  }
  Arin.statement();
  const profile = Arin.profile(s);
  if (profile) {
    row.before(...profile);
    content.classList.add('arin-has-profile');
  }

  // 칸이 많은 표나 편집기가 있는 페이지는 폭을 다 쓰게 둔다.
  const wide = !/^\/($|login|register|forget|user\/|board\/|category|step|workbook\/|contest\/official|problem\/(tags|added)|search|group\/list|news|about)/.test(location.pathname);
  if (!wide) {
    const side = Arin.sidebar(s);
    if (location.pathname === '/') {
      side.append(...Arin.homeBoxes());
      content.classList.add('arin-has-profile');
    }
    content.append(side);
    content.classList.add('arin-has-side');
  }
};

Arin.retro = (s) => {
  const apply = (on) => {
    if (on) {
      Arin.moreMenus();
      Arin.retroLayout(s);
    }
    Arin.translate(on);
  };
  if (s.retro) apply(true);
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.avatarData) {
      s.avatarData = changes.avatarData.newValue || '';
      document.querySelectorAll('.arin-mine').forEach((img) => (img.src = Arin.photoOf(s)));
    }
    if (changes.retro) apply(!!changes.retro.newValue);
  });
};
