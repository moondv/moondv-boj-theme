// 브라우저 기본 목록 대신 쓰는 선택 상자. 값은 원래 select가 그대로 갖고 있다.
function dropdown(select) {
  const field = select.parentElement;
  const title = field.querySelector('span');
  title.id = select.id + '-title';
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const button = make('button', { type: 'button', className: 'pick' });
  const list = make('ul', { className: 'pick-list', id: select.id + '-list', hidden: true });
  const wrap = make('div', { className: 'pick-wrap' });
  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-controls', list.id);
  button.setAttribute('aria-labelledby', title.id);
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', title.id);
  let at = 0;

  const items = [...select.options].map((option, i) => {
    const li = make('li', { id: `${select.id}-${i}`, textContent: option.text });
    li.setAttribute('role', 'option');
    li.addEventListener('pointermove', () => mark(i));
    li.addEventListener('click', () => choose(i));
    list.append(li);
    return li;
  });
  const mark = (i) => {
    at = (i + items.length) % items.length;
    items.forEach((li, k) => li.classList.toggle('on', k === at));
    button.setAttribute('aria-activedescendant', items[at].id);
  };
  const open = (on) => {
    list.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    if (on) mark(select.selectedIndex);
    else button.removeAttribute('aria-activedescendant');
  };
  const refresh = () => {
    button.textContent = select.options[select.selectedIndex]?.text || '';
    items.forEach((li, k) => li.setAttribute('aria-selected', String(k === select.selectedIndex)));
  };
  const choose = (i) => {
    const changed = select.selectedIndex !== i;
    select.selectedIndex = i;
    refresh();
    open(false);
    button.focus();
    if (changed) select.dispatchEvent(new Event('change'));
  };

  button.addEventListener('click', () => open(list.hidden));
  button.addEventListener('blur', () => open(false));
  list.addEventListener('pointerdown', (e) => e.preventDefault());
  button.addEventListener('keydown', (e) => {
    const closed = list.hidden;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') closed ? open(true) : mark(at + (e.key === 'ArrowDown' ? 1 : -1));
    else if (closed) return;
    else if (e.key === 'Enter' || e.key === ' ') choose(at);
    else if (e.key === 'Home') mark(0);
    else if (e.key === 'End') mark(items.length - 1);
    else if (e.key === 'Escape') open(false);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });

  select.hidden = true;
  select.before(wrap);
  wrap.append(button, list, select);
  open(false);
  refresh();
  return refresh;
}
