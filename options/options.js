'use strict';
const DEFAULTS = {
  lang: 'vi', quickbars: true, collapsed: false, startTab: 'home', layoutFix: true,
  fontFamily: '', fontSize: '', hideNativeToolbar: true, ruler: false, snippets: []
};
const $ = id => document.getElementById(id);
const CHECKS = ['collapsed', 'quickbars', 'layoutFix', 'hideNativeToolbar', 'ruler'];
const SELECTS = ['lang', 'startTab', 'fontFamily', 'fontSize'];

function flash() {
  $('saved').style.opacity = 1;
  setTimeout(() => { $('saved').style.opacity = 0; }, 1200);
}
function updatePreview() {
  const p = $('preview');
  p.style.fontFamily = $('fontFamily').value || '';
  p.style.fontSize = $('fontSize').value ? $('fontSize').value + 'pt' : '';
}
function escHtml(s) {
  return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

async function renderSnippets() {
  const { snippets } = await browser.storage.local.get({ snippets: [] });
  const ul = $('snippets');
  ul.replaceChildren();
  if (!snippets.length) {
    const li = document.createElement('li');
    li.className = 'note';
    li.textContent = 'Chưa có mẫu nhanh nào.';
    ul.appendChild(li);
  }
  snippets.forEach((s, i) => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = s.name;
    name.title = s.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
    const del = document.createElement('button');
    del.textContent = 'Xóa';
    del.addEventListener('click', async () => {
      if (!confirm('Xóa mẫu nhanh "' + s.name + '"?')) return;
      const cur = (await browser.storage.local.get({ snippets: [] })).snippets;
      cur.splice(i, 1);
      await browser.storage.local.set({ snippets: cur });
      renderSnippets();
      flash();
    });
    li.append(name, del);
    ul.appendChild(li);
  });
}

(async () => {
  const s = Object.assign({}, DEFAULTS, await browser.storage.local.get(DEFAULTS));
  for (const id of SELECTS) $(id).value = s[id];
  for (const id of CHECKS) $(id).checked = !!s[id];
  updatePreview();

  const save = async () => {
    const v = {};
    for (const id of SELECTS) v[id] = $(id).value;
    for (const id of CHECKS) v[id] = $(id).checked;
    await browser.storage.local.set(v);
    updatePreview();
    flash();
  };
  for (const id of SELECTS.concat(CHECKS)) $(id).addEventListener('change', save);

  $('snipAdd').addEventListener('click', async () => {
    const name = $('snipName').value.trim();
    let body = $('snipBody').value;
    if (!name || !body.trim()) { alert('Hãy nhập tên và nội dung mẫu.'); return; }
    if (!/<[a-z][\s\S]*>/i.test(body)) {
      body = body.split(/\r?\n/).map(l => '<div>' + (escHtml(l) || '<br>') + '</div>').join('');
    }
    const cur = (await browser.storage.local.get({ snippets: [] })).snippets;
    cur.push({ name, html: body });
    await browser.storage.local.set({ snippets: cur });
    $('snipName').value = '';
    $('snipBody').value = '';
    renderSnippets();
    flash();
  });
  renderSnippets();
})();
