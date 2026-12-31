// 채점 현황: 결과 문구, 마지막 채점 %, 런타임 에러 설명, 내 코드
const RTE_HINTS = [
  [/OutOfBounds|IndexError|ArrayIndex/i, '배열이나 리스트의 범위를 벗어났어요'],
  [/SegFault|SIGSEGV/i, '허용되지 않은 메모리에 접근했어요. 배열 크기, 포인터, 재귀 깊이를 확인하세요'],
  [/DivisionByZero|SIGFPE|ZeroDivision/i, '0으로 나눴어요'],
  [/Recursion|StackOverflow/i, '재귀가 너무 깊어요'],
  [/SIGABRT|Abort|assert/i, 'assert 실패나 예외로 프로그램이 중단됐어요'],
  [/NullPointer/i, 'null 객체를 사용했어요'],
  [/NameError/, '정의하지 않은 이름을 사용했어요'],
  [/ValueError|NumberFormat|InputMismatch/, '입력 형식과 다르게 값을 변환했어요'],
  [/EOFError|NoSuchElement/, '더 읽을 입력이 없는데 읽었어요'],
  [/TypeError/, '자료형이 맞지 않는 연산을 했어요'],
  [/KeyError/, '없는 키를 찾았어요'],
  [/AttributeError/, '객체에 없는 속성을 사용했어요'],
  [/ModuleNotFound|ImportError/, '사용할 수 없는 모듈을 불러왔어요']
];

Arin.status = (s) => {
  const table = document.getElementById('status-table');
  if (!table) return;
  const percent = {};

  const paint = (span) => {
    const original = span.textContent.trim();
    if (!original || original === span.dataset.arinShown) return;
    const row = span.closest('tr');
    const id = row.id.replace('solution-', '');
    const color = span.dataset.color || [...span.classList].find((c) => /^result-(?!text)/.test(c))?.slice(7);
    let text = original;
    const custom = { ...RESULT_TEXT, ...s.resultText }[color] || (s.retro && EN_RESULT[color]);
    if (custom) {
      // 뒤에 붙는 점수, 진행률, 에러 이름은 남긴다.
      const suffix = original.match(/\s*[([].*$/)?.[0] || '';
      const score = original.match(/^\d+(?:\.\d+)?\s*(?:점|points?)/)?.[0];
      text = custom + (score ? ' ' + score : '') + suffix;
    }
    if (s.lastPercent) {
      const now = original.match(/(\d+)%/)?.[1];
      const key = 'pct:' + id;
      if (color === 'judging' && now) {
        percent[id] = now;
        chrome.storage.local.set({ [key]: now });
      } else if (['wa', 'tle', 'mle', 'ole', 'rte'].includes(color) && !now) {
        if (percent[id]) text += ` · ${percent[id]}%`;
        else {
          chrome.storage.local.get(key).then((r) => {
            if (r[key]) { percent[id] = r[key]; span.dataset.arinShown = ''; paint(span); }
          });
        }
      }
    }
    if (text !== original) {
      // 링크는 유지하고 글자만 바꾼다.
      (span.querySelector('a') || span).textContent = text;
    }
    span.dataset.arinShown = span.textContent.trim();
    if (color === 'rte') {
      const hint = RTE_HINTS.find(([re]) => re.test(original))?.[1];
      let note = span.parentElement.querySelector('.arin-hint');
      if (hint) {
        if (!note) span.parentElement.append((note = Arin.el('div', { className: 'arin-hint' })));
        note.textContent = hint;
      }
    }
  };

  const paintAll = () => table.querySelectorAll('span.result-text').forEach(paint);
  paintAll();
  new MutationObserver(paintAll).observe(table, { childList: true, subtree: true, characterData: true });

  if (s.showCode) Arin.code(table);
};

Arin.code = (table) => {
  const me = Arin.me().toLowerCase();
  if (!me) return;
  table.querySelectorAll('tbody tr').forEach((row) => {
    const source = row.querySelector('a[href^="/source/"]:not([href*="#"])');
    const user = row.querySelector('a[href^="/user/"]')?.getAttribute('href').split('/').pop();
    const id = source?.getAttribute('href').match(/^\/source\/(\d+)/)?.[1];
    if (!id || user?.toLowerCase() !== me) return;
    const button = Arin.el('button', { type: 'button', className: 'arin-btn arin-btn-sub arin-code-toggle' }, '코드');
    button.setAttribute('aria-expanded', 'false');
    let extra = null;
    button.addEventListener('click', async () => {
      if (extra) {
        extra.hidden = !extra.hidden;
        button.setAttribute('aria-expanded', String(!extra.hidden));
        return;
      }
      const pre = Arin.el('pre', { className: 'arin-code' }, '불러오는 중');
      extra = Arin.el('tr', {}, Arin.el('td', { colSpan: row.cells.length }, pre));
      row.after(extra);
      button.setAttribute('aria-expanded', 'true');
      try {
        const doc = await Arin.fetchDoc('/source/' + id);
        const code = doc.querySelector('textarea[name="source"], textarea#source, textarea.codemirror-textarea');
        if (!code) throw new Error();
        pre.textContent = code.value;
      } catch {
        pre.textContent = '코드를 불러올 수 없어요';
        const failed = extra;
        extra = null;
        button.addEventListener('click', () => failed.remove(), { once: true, capture: true });
      }
    });
    source.parentElement.append(button);
  });
};

// 문제 번호 / 제목 전환
Arin.labels = (s) => {
  const path = location.pathname;
  if (!/^\/(user\/|status|problem\/status)/.test(path)) return;
  const links = () => [...document.querySelectorAll('.content a[href^="/problem/"]')].filter((a) => {
    const id = a.getAttribute('href').match(/^\/problem\/(\d+)$/)?.[1];
    return id && !a.closest('.problem-menu') && (a.dataset.arinId || a.textContent.trim() === id);
  });
  if (!links().length) return;

  const set = async (mode) => {
    const list = links();
    list.forEach((a) => (a.dataset.arinId ||= a.getAttribute('href').split('/').pop()));
    let names = {};
    if (mode === 'title') {
      const need = [...new Set(list.filter((a) => !a.dataset.arinTitle).map((a) => {
        const own = a.getAttribute('data-original-title') || a.title;
        if (own) a.dataset.arinTitle = own;
        return own ? null : a.dataset.arinId;
      }).filter(Boolean))];
      if (need.length) names = (await Arin.ask({ type: 'titles', ids: need })) || {};
    }
    list.forEach((a) => {
      a.dataset.arinTitle ||= names[a.dataset.arinId] || '';
      a.textContent = mode === 'title' && a.dataset.arinTitle ? a.dataset.arinTitle : a.dataset.arinId;
    });
    document.querySelectorAll('.arin-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.value === mode)));
  };

  const choice = (value, text) => {
    const b = Arin.el('button', { type: 'button', value }, text);
    b.addEventListener('click', () => { set(value); chrome.storage.local.set({ problemLabel: value }); });
    return b;
  };
  const bar = Arin.el('div', { className: 'arin-switch' }, choice('number', '번호'), choice('title', '제목'));
  const anchor = document.querySelector('#status-table')?.closest('.col-md-12') || document.querySelector('.content .row > div');
  anchor?.prepend(bar);
  set(s.problemLabel);
};

// 다른 사용자와 푼 문제 비교
Arin.problemIds = (doc) => {
  const groups = {};
  doc.querySelectorAll('.panel').forEach((panel) => {
    const title = panel.querySelector('.panel-title, .panel-heading')?.textContent.trim();
    if (!title) return;
    const ids = [...panel.querySelectorAll('a[href^="/problem/"]')]
      .map((a) => a.getAttribute('href').match(/^\/problem\/(\d+)$/)?.[1]).filter(Boolean);
    if (ids.length) groups[title] = ids;
  });
  return groups;
};
Arin.solvedOf = (doc) => {
  const groups = Arin.problemIds(doc);
  const title = Object.keys(groups).find((t) => /맞(은|았)/.test(t) && !/못/.test(t)) || Object.keys(groups)[0];
  return title ? groups[title] : [];
};

Arin.compare = (s) => {
  const page = location.pathname.match(/^\/user\/([^/]+)\/?$/);
  if (!page) return;
  const mine = Arin.solvedOf(document);
  const anchor = document.querySelector('.page-header')?.parentElement;
  if (!anchor) return;
  const input = Arin.el('input', { type: 'text', className: 'form-control', placeholder: '비교할 아이디', required: true });
  input.setAttribute('aria-label', '비교할 아이디');
  if (Arin.me() && Arin.me() !== page[1]) input.value = Arin.me();
  const out = Arin.el('div', { className: 'arin-compare-out' });
  out.setAttribute('aria-live', 'polite');
  const form = Arin.el('form', { className: 'arin-compare' }, input, Arin.el('button', { type: 'submit', className: 'arin-btn' }, '비교'));
  anchor.append(form, out);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const other = input.value.trim();
    out.textContent = '불러오는 중';
    try {
      if (!/^[A-Za-z0-9_]+$/.test(other)) throw new Error();
      const theirs = Arin.solvedOf(await Arin.fetchDoc('/user/' + other));
      const a = new Set(mine);
      const b = new Set(theirs);
      const section = (title, ids) => Arin.el('section', {},
        Arin.el('h3', {}, `${title} (${ids.length})`),
        Arin.el('p', {}, ...ids.flatMap((id) => [Arin.el('a', { href: '/problem/' + id }, id), ' '])));
      out.replaceChildren(
        section(`${page[1]}만 푼 문제`, mine.filter((id) => !b.has(id))),
        section(`${other}만 푼 문제`, theirs.filter((id) => !a.has(id))),
        section('둘 다 푼 문제', mine.filter((id) => b.has(id))));
      if (s.problemLabel === 'title') document.querySelector('.arin-switch button[value="title"]')?.click();
    } catch {
      out.textContent = '사용자를 불러올 수 없어요';
    }
  });
};

// 타이머: 빠른 검색의 /time 명령으로 켜고, 켜져 있을 때만 보인다.
Arin.timer = () => {
  let state = null;
  const label = Arin.el('span', {});
  const time = Arin.el('output', {});
  const pause = Arin.el('button', { type: 'button', className: 'arin-btn' });
  const close = Arin.el('button', { type: 'button', className: 'arin-btn arin-btn-sub' }, '끄기');
  const box = Arin.el('div', { className: 'arin-timer', hidden: true }, label, time, pause, close);
  document.body.append(box);

  const left = () => (state.end ? state.end - Date.now() : state.left);
  const draw = () => {
    box.hidden = !state;
    if (!state) return;
    const ms = left();
    const over = ms <= 0;
    const sec = over ? Math.floor(-ms / 1000) : Math.ceil(ms / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    const clock = (sec >= 3600 ? Math.floor(sec / 3600) + ':' : '') + pad(Math.floor(sec / 60) % 60) + ':' + pad(sec % 60);
    label.textContent = state.label;
    time.textContent = over ? `시간 초과 +${clock}` : clock;
    box.classList.toggle('arin-over', over);
    pause.textContent = state.end ? '일시정지' : '계속';
  };
  pause.addEventListener('click', () => {
    const ms = left();
    chrome.storage.local.set({ timer: { ...state, left: ms, end: state.end ? 0 : Date.now() + ms } });
  });
  close.addEventListener('click', () => chrome.storage.local.remove('timer'));
  chrome.storage.onChanged.addListener((changes) => {
    if (!changes.timer) return;
    state = changes.timer.newValue || null;
    draw();
  });
  chrome.storage.local.get('timer').then((r) => { state = r.timer || null; draw(); });
  setInterval(() => state?.end && draw(), 500);
};

// 확장 아이콘을 누르면 뜨는 설정 창
Arin.panel = () => {
  let frame = null;
  const close = () => { frame?.remove(); frame = null; };
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type !== 'panel') return;
    if (frame) return close();
    frame = Arin.el('iframe', { className: 'arin-panel', src: chrome.runtime.getURL('popup.html'), title: '문뎊의 백준테마 설정' });
    frame.addEventListener('load', () => frame?.focus());
    document.body.append(frame);
  });
  const ready = () => chrome.runtime.sendMessage({ type: 'ready' }).catch(() => {});
  ready();
  window.addEventListener('pageshow', (e) => e.persisted && ready());
  window.addEventListener('message', (e) => {
    if (!frame || e.source !== frame.contentWindow) return;
    if (e.data?.arinClose) close();
    else if (e.data?.arinHeight > 0) frame.style.height = e.data.arinHeight + 2 + 'px';
  });
  document.addEventListener('pointerdown', close);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && close());
};

chrome.storage.local.get(DEFAULTS).then((s) => {
  const run = (fn) => { try { fn(); } catch (e) { console.error('[문뎊의 백준테마]', e); } };
  run(Arin.panel);
  run(() => s.avatar && Arin.avatar(s));
  run(() => s.search && Arin.search());
  run(Arin.retroBar);
  run(Arin.groups);
  run(Arin.timer);
  run(() => Arin.status(s));
  run(() => Arin.compare(s));
  run(() => Arin.labels(s));
  run(() => Arin.retro(s));
  run(() => {
    if (document.readyState === 'complete') Arin.warmFonts();
    else window.addEventListener('load', Arin.warmFonts);
  });
  run(() => s.tier && Arin.tierImages());
  run(() => s.tier && Arin.tiers(document.querySelector('.content') || document.body));
});
