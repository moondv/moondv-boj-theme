const RESULTS = { ac: '맞았습니다!!', pac: '맞았습니다!! (부분 점수)', pe: '출력 형식이 잘못되었습니다', wa: '틀렸습니다', tle: '시간 초과', mle: '메모리 초과', ole: '출력 초과', rte: '런타임 에러', ce: '컴파일 에러', judging: '채점 중', wait: '기다리는 중' };
const $ = (id) => document.getElementById(id);
const LIVE = ['theme', 'wide', 'round', 'retro', 'font', 'codeFont', 'webFont'];
let hideTimer;
const notify = (text) => {
  $('status').textContent = text;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => ($('status').textContent = ''), 3000);
};
const save = (data) => chrome.storage.local.set(data).then(
  () => notify(Object.keys(data).every((k) => LIVE.includes(k)) ? '저장했어요' : '저장했어요. 백준 페이지를 새로고침하면 적용돼요'),
  () => notify('저장하지 못했어요'));

for (const [value, name] of Object.entries(THEMES)) $('theme').add(new Option(name, value));
for (const [key, name] of Object.entries(RESULTS)) {
  const label = document.createElement('label');
  label.className = 'field';
  const input = document.createElement('input');
  input.type = 'text';
  input.dataset.result = key;
  label.append(name, input);
  $('results').append(label);
}

chrome.storage.local.get(DEFAULTS).then((s) => {
  s.theme = themeOf(s.theme);
  for (const key of Object.keys(DEFAULTS)) {
    const el = $(key);
    if (!el) continue;
    el[el.type === 'checkbox' ? 'checked' : 'value'] = s[key];
    el.addEventListener('change', () => save({ [key]: el.type === 'checkbox' ? el.checked : el.value.trim() }));
  }
  dropdown($('theme'));
  dropdown($('problemLabel'));
  const inputs = [...document.querySelectorAll('[data-result]')];
  inputs.forEach((input) => {
    input.value = { ...RESULT_TEXT, ...s.resultText }[input.dataset.result];
    input.addEventListener('change', () => save({
      resultText: Object.fromEntries(inputs.map((i) => [i.dataset.result, i.value.trim()]))
    }));
  });
  document.documentElement.dataset.arinTheme = s.theme;
  $('theme').addEventListener('change', () => (document.documentElement.dataset.arinTheme = $('theme').value));
  if (s.avatarData) $('preview').src = s.avatarData;
});

// 사진 자르기: 보이는 정사각형을 저장하고, 화면에서는 동그랗게 자른다. Codeforces 테마 프로필만 네모로 쓴다.
const view = $('cropView');
const crop = { img: null, x: 0, y: 0, zoom: 1 };

function drawCrop(canvas, dim) {
  const size = canvas.width;
  const ctx = canvas.getContext('2d');
  const scale = (size / Math.min(crop.img.width, crop.img.height)) * crop.zoom;
  const w = crop.img.width * scale;
  const h = crop.img.height * scale;
  // x, y는 화면 크기에 대한 비율이고, 원 밖에 빈 곳이 생기지 않게 막는다.
  const limit = (v, len) => Math.max(-(len / size - 1) / 2, Math.min((len / size - 1) / 2, v));
  crop.x = limit(crop.x, w);
  crop.y = limit(crop.y, h);
  const paint = () => ctx.drawImage(crop.img, (size - w) / 2 + crop.x * size, (size - h) / 2 + crop.y * size, w, h);
  ctx.clearRect(0, 0, size, size);
  if (dim) {
    paint();
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.fillRect(0, 0, size, size);
  }
  ctx.save();
  if (dim) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
  }
  paint();
  ctx.restore();
}
function moveCrop(dx, dy) {
  crop.x += dx;
  crop.y += dy;
  drawCrop(view, true);
}
function zoomCrop(zoom) {
  const next = Math.max(1, Math.min(4, zoom));
  crop.x *= next / crop.zoom;
  crop.y *= next / crop.zoom;
  crop.zoom = next;
  $('cropZoom').value = next;
  drawCrop(view, true);
}

$('photoPick').addEventListener('click', () => $('photo').click());
$('photo').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    crop.img = await createImageBitmap(file);
  } catch {
    notify('이미지 파일을 읽지 못했어요');
    return;
  }
  Object.assign(crop, { x: 0, y: 0, zoom: 1 });
  $('cropZoom').value = 1;
  drawCrop(view, true);
  $('crop').showModal();
});
view.addEventListener('pointerdown', (e) => view.setPointerCapture(e.pointerId));
view.addEventListener('pointermove', (e) => {
  if (view.hasPointerCapture(e.pointerId)) moveCrop(e.movementX / view.clientWidth, e.movementY / view.clientHeight);
});
view.addEventListener('wheel', (e) => { e.preventDefault(); zoomCrop(crop.zoom * Math.exp(-e.deltaY / 400)); }, { passive: false });
view.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
  if (step) { e.preventDefault(); moveCrop(...step); }
});
$('cropZoom').addEventListener('input', () => zoomCrop(Number($('cropZoom').value)));
$('cropCancel').addEventListener('click', () => $('crop').close());
$('cropSave').addEventListener('click', () => {
  const out = Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
  drawCrop(out, false);
  const avatarData = out.toDataURL('image/webp', 0.92);
  $('preview').src = avatarData;
  save({ avatarData });
  $('crop').close();
});
$('photoReset').addEventListener('click', () => {
  $('preview').src = 'images/default.png';
  save({ avatarData: '' });
});
