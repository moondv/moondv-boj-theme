const API = 'https://solved.ac/api/v3';
const DAY = 24 * 60 * 60 * 1000;

async function getJson(path) {
  const res = await fetch(API + path, { headers: { Accept: 'application/json' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`solved.ac ${res.status}`);
  return res.json();
}

async function tier(handle) {
  const key = 'tier:' + handle.toLowerCase();
  const hit = (await chrome.storage.local.get(key))[key];
  if (hit && Date.now() - hit.at < DAY) return hit.tier;
  const user = await getJson('/user/show?handle=' + encodeURIComponent(handle));
  const value = user ? user.tier : null;
  await chrome.storage.local.set({ [key]: { tier: value, at: Date.now() } });
  return value;
}

async function user(handle) {
  return cached('user:' + handle.toLowerCase(), DAY, async () => {
    const u = await getJson('/user/show?handle=' + encodeURIComponent(handle));
    return u && { tier: u.tier, photo: u.profileImageUrl || '' };
  });
}

async function stats(handle) {
  return cached('stats:' + handle.toLowerCase(), DAY / 24, async () => {
    const list = await getJson('/user/problem_stats?handle=' + encodeURIComponent(handle));
    return (list || []).map(({ level, solved }) => ({ level, solved }));
  });
}

async function cached(key, ms, load) {
  const hit = (await chrome.storage.local.get(key))[key];
  if (hit && Date.now() - hit.at < ms) return hit.data;
  const data = await load();
  await chrome.storage.local.set({ [key]: { data, at: Date.now() } });
  return data;
}

async function titles(ids) {
  const stored = await chrome.storage.local.get(ids.map((id) => 'title:' + id));
  const out = {};
  const missing = [];
  for (const id of ids) {
    if (stored['title:' + id]) out[id] = stored['title:' + id];
    else missing.push(id);
  }
  for (let i = 0; i < missing.length; i += 100) {
    const list = await getJson('/problem/lookup?problemIds=' + missing.slice(i, i + 100).join('%2C'));
    const save = {};
    for (const p of list || []) {
      out[p.problemId] = p.titleKo;
      save['title:' + p.problemId] = p.titleKo;
    }
    await chrome.storage.local.set(save);
  }
  return out;
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const jobs = {
    tier: () => tier(msg.handle),
    titles: () => titles(msg.ids),
    user: () => user(msg.handle),
    stats: () => stats(msg.handle),
    options: () => chrome.runtime.openOptionsPage()
  };
  if (!Object.hasOwn(jobs, msg.type)) return false;
  jobs[msg.type]().then((data) => reply({ ok: true, data }), (e) => reply({ ok: false, error: e.message }));
  return true;
});

// 백준 탭에서는 페이지 안에 둥근 설정 창을 띄운다. 그 밖의 탭이나 아직 새로고침하지 않은 탭에서는
// 기본 팝업(default_popup)이 뜬다. 아이콘을 눌렀다고 다른 페이지로 옮기지 않는다.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === 'ready' && sender.tab) chrome.action.setPopup({ tabId: sender.tab.id, popup: '' });
});
chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'panel' });
  } catch {
    await chrome.action.setPopup({ tabId: tab.id, popup: 'popup.html' });
    chrome.action.openPopup?.().catch(() => {});
  }
});
