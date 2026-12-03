/**
 * RibbonPen – ribbon.js
 * Thanh ribbon kiểu Office/Outlook (bố cục và phong cách theo ThunderbirdComposeBar),
 * dựng trong Shadow DOM để không bị lưu vào nội dung thư, và điều khiển TinyMCE.
 * Biểu tượng: Lucide (ISC) – xem LICENSES/lucide-ISC.txt.
 */
'use strict';

var RibbonPen = (function () {
  const SVGNS = 'http://www.w3.org/2000/svg';

  const EXTRA_ICONS = {
    quote: [['path', { d: 'M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z' }],
            ['path', { d: 'M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z' }]],
    'border-box': [['rect', { x: '3', y: '3', width: '18', height: '18', rx: '1' }], ['path', { d: 'M7 8h10M7 12h10M7 16h6' }]],
    'border-bottom': [['path', { d: 'M3 21h18' }], ['path', { d: 'M7 6h10M7 10h10M7 14h6' }]],
    'para-space': [['path', { d: 'M8 5h13M8 10h13M8 15h13M8 20h13' }], ['path', { d: 'm3 7 2-3 2 3M3 18l2 3 2-3' }]],
    ruler: [['path', { d: 'M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z' }],
            ['path', { d: 'm14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2' }]],
    unlink: [['path', { d: 'm18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71' }],
             ['path', { d: 'm5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71' }],
             ['path', { d: 'M8 2v3M2 8h3M16 19v3M19 16h3' }]],
    'external-link': [['path', { d: 'M15 3h6v6M10 14 21 3' }], ['path', { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' }]],
    ltr: [['path', { d: 'M9 4v10M13 4v10M16 4H8.5a3.5 3.5 0 0 0 0 7H9' }], ['path', { d: 'M4 19h15m-3-3 3 3-3 3' }]],
    rtl: [['path', { d: 'M11 4v10M15 4v10M18 4h-7.5a3.5 3.5 0 0 0 0 7H11' }], ['path', { d: 'M20 19H5m3-3-3 3 3 3' }]]
  };

  const FONTS = [
    ['Mặc định', ''], ['Arial', 'Arial, Helvetica, sans-serif'], ['Calibri', 'Calibri, Carlito, sans-serif'],
    ['Cambria', 'Cambria, Caladea, serif'], ['Consolas', 'Consolas, "Courier New", monospace'],
    ['Courier New', '"Courier New", Courier, monospace'], ['Georgia', 'Georgia, serif'],
    ['Segoe UI', '"Segoe UI", system-ui, sans-serif'], ['Tahoma', 'Tahoma, Geneva, sans-serif'],
    ['Times New Roman', '"Times New Roman", Times, serif'], ['Trebuchet MS', '"Trebuchet MS", sans-serif'],
    ['Verdana', 'Verdana, Geneva, sans-serif']
  ];
  const SIZES = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  const THEME = ['#000000', '#FFFFFF', '#E7E6E6', '#44546A', '#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47'];
  const STANDARD = ['#C00000', '#FF0000', '#FFC000', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#002060', '#7030A0'];
  const HILITE = ['#FFFF00', '#00FF00', '#00FFFF', '#FF00FF', '#0000FF', '#FF0000', '#000080', '#008080',
                  '#008000', '#800080', '#800000', '#808000', '#808080', '#C0C0C0', '#000000'];
  const SHADING = ['#FFFFFF', '#F2F2F2', '#D9D9D9', '#DEEAF6', '#E2EFD9', '#FFF2CC', '#FBE4D5', '#EDEDED', '#D9E2F3', '#FCE4D6'];
  const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

  function mix(hex, target, t) {
    const a = parseInt(hex.slice(1), 16), b = parseInt(target.slice(1), 16);
    const ch = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
    return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function create(shadow, ctx) {
    const { ed, rpc, settings, contentEl } = ctx;
    const doc = shadow.ownerDocument || document;
    const msg = Object.assign({ priority: 'normal', returnReceipt: false, deliveryStatusNotification: false, deliveryFormat: 'auto' }, ctx.details || {});
    const states = [];           // { el, fn } -> aria-pressed / disabled / text
    let lastRng = null;
    let popup = null;
    let lastColor = '#C00000', lastHilite = '#FFFF00', lastShade = '#FFF2CC';

    // ── tiện ích DOM ──────────────────────────────────────────────────────
    function h(tag, attrs, ...kids) {
      const el = doc.createElement(tag);
      if (attrs) for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style') el.setAttribute('style', v);
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
      for (const kid of kids.flat()) if (kid != null) el.appendChild(typeof kid === 'string' ? doc.createTextNode(kid) : kid);
      return el;
    }
    function icon(name, cls) {
      const svg = doc.createElementNS(SVGNS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('class', 'rp-ic' + (cls ? ' ' + cls : ''));
      svg.setAttribute('aria-hidden', 'true');
      for (const [tag, attrs] of ((typeof RP_ICONS !== 'undefined' && RP_ICONS[name]) || EXTRA_ICONS[name] || [])) {
        const el = doc.createElementNS(SVGNS, tag);
        for (const k in attrs) el.setAttribute(k, attrs[k]);
        svg.appendChild(el);
      }
      return svg;
    }
    const chev = () => icon('chevron-down', 'rp-chev');

    // ── TinyMCE ───────────────────────────────────────────────────────────
    // Ghi nhớ vùng chọn trong trình soạn KHÔNG phụ thuộc trạng thái focus.
    // (Trong tài liệu soạn thư designMode của Betterbird/Gecko, TinyMCE có thể báo "không focus"
    //  dù người dùng vừa bôi đen nhiều dòng -> trước đây ribbon dùng vị trí con trỏ cũ,
    //  khiến bullet/đánh số chỉ áp vào một dòng.)
    let ribbonBusy = false;
    // Vị trí con trỏ lúc cửa sổ mất tiêu điểm (chuyển sang ứng dụng khác). Khi quay lại mà chưa bấm chuột,
    // Gecko có thể đặt lại con trỏ về đầu thư -> dùng vị trí này cho lần dán/gõ tiếp theo.
    let blurRng = null;
    function captureSel() {
      try {
        if (blurRng) return;                       // đang ở ứng dụng khác / vừa quay lại: giữ vị trí cũ
        const sel = ed.getDoc().getSelection();
        if (!sel || !sel.rangeCount) return;
        let r = sel.getRangeAt(0);
        if (sel.rangeCount > 1) {
          // Gecko: chọn nhiều ô bảng = nhiều range -> gộp từ đầu range đầu tới cuối range cuối
          const last = sel.getRangeAt(sel.rangeCount - 1);
          const j = ed.getDoc().createRange();
          j.setStart(r.startContainer, r.startOffset);
          j.setEnd(last.endContainer, last.endOffset);
          r = j;
        }
        if (ed.getBody().contains(r.commonAncestorContainer)) lastRng = r.cloneRange();
      } catch (_) {}
    }
    ed.getDoc().addEventListener('selectionchange', () => { if (!ribbonBusy) captureSel(); });
    ed.on('NodeChange keyup mouseup', () => { if (!ribbonBusy) captureSel(); });
    // Ô bảng đang được chọn (từ 2 ô trở lên): vùng chọn giả của TinyMCE hoặc nhiều range của Gecko.
    function selCells() {
      const body = ed.getBody();
      let cells = Array.from(body.querySelectorAll('td[data-mce-selected],th[data-mce-selected]'));
      if (cells.length > 1) return cells;
      cells = [];
      try {
        const sel = ed.getDoc().getSelection();
        if (sel && sel.rangeCount > 1) {
          for (let i = 0; i < sel.rangeCount; i++) {
            const r = sel.getRangeAt(i);
            const n = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
            const k = n.childNodes[r.startOffset];
            const c = k && /^T[DH]$/.test(k.nodeName) ? k : ed.dom.getParent(n, 'td,th');
            if (c && body.contains(c) && !cells.includes(c)) cells.push(c);
          }
        }
      } catch (_) {}
      return cells.length > 1 ? cells : [];
    }
    function restore() {
      const body = ed.getBody();
      if (selCells().length) {
        // Đang chọn nhiều ô: KHÔNG đặt lại vùng chọn (setRng sẽ thu về 1 ô -> định dạng chỉ áp vào ô đầu/cuối).
        if (!ed.hasFocus()) { try { body.focus({ preventScroll: true }); } catch (_) {} }
        return;
      }
      const valid = lastRng && body.contains(lastRng.startContainer) && body.contains(lastRng.endContainer);
      if (!ed.hasFocus()) ed.focus();
      if (valid) { try { ed.selection.setRng(lastRng); } catch (_) {} }
    }
    // Chuyển ứng dụng: nhớ con trỏ khi rời đi, đặt lại khi quay về (nếu người dùng chưa bấm chuột vào chỗ khác).
    const rngOk = r => { const b = ed.getBody(); return !!r && b.contains(r.startContainer) && b.contains(r.endContainer); };
    function useBlurRng() {
      const r = blurRng;
      blurRng = null;
      if (!rngOk(r) || selCells().length) return false;
      try {
        const cur = ed.getDoc().getSelection();
        const c = cur && cur.rangeCount ? cur.getRangeAt(0) : null;
        if (!c || c.compareBoundaryPoints(Range.START_TO_START, r) !== 0 || c.compareBoundaryPoints(Range.END_TO_END, r) !== 0) ed.selection.setRng(r);
      } catch (_) {}
      lastRng = r;
      return true;
    }
    window.addEventListener('blur', () => {
      if (blurRng) return;
      captureSel();
      if (rngOk(lastRng)) blurRng = lastRng.cloneRange();
    });
    window.addEventListener('focus', () => {
      if (!blurRng) return;
      // Đợi Gecko đặt tiêu điểm xong; nếu trong lúc đó có mousedown thì blurRng đã bị xoá.
      setTimeout(() => {
        if (!blurRng) return;
        const a = ed.getDoc().activeElement;
        if (a && a !== ed.getBody() && !ed.getBody().contains(a) && a !== ed.getDoc().body) { blurRng = null; return; }
        useBlurRng();
      }, 0);
    });
    ed.getDoc().addEventListener('mousedown', () => { blurRng = null; }, true);
    ed.getDoc().addEventListener('keydown', e => {
      if (!blurRng || ['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
      if ((e.ctrlKey || e.metaKey) && /^[vV]$/.test(e.key)) return;   // Ctrl+V: để sự kiện paste dùng blurRng
      useBlurRng();                                                      // phím khác: gõ tiếp đúng chỗ cũ
    }, true);
    function exec(cmd, value, ui) {
      restore();
      ed.execCommand(cmd, !!ui, value);
      refresh();
    }
    const q = cmd => { try { return ed.queryCommandState(cmd); } catch (_) { return false; } };
    const qv = cmd => { try { return ed.queryCommandValue(cmd) || ''; } catch (_) { return ''; } };
    const blocks = () => {
      const cells = selCells();
      if (cells.length) {
        // Nhiều ô: mọi khối con trực tiếp trong từng ô; ô không có khối con thì dùng chính ô đó.
        const out = [];
        for (const c of cells) {
          const kids = Array.from(c.children).filter(k => ed.dom.isBlock(k) && !/^(TABLE|UL|OL)$/.test(k.nodeName));
          out.push(...(kids.length ? kids : [c]));
        }
        return out;
      }
      return ed.selection.getSelectedBlocks().filter(b => b !== ed.getBody());
    };
    function styleBlocks(props) {
      restore();
      ed.undoManager.transact(() => {
        for (const b of blocks()) for (const [k, v] of Object.entries(props)) ed.dom.setStyle(b, k, v);
      });
      ed.nodeChanged();
    }
    function insertText(text) { restore(); ed.insertContent(esc(text)); }

    // ── popup / menu ──────────────────────────────────────────────────────
    function closePopup() {
      if (popup) { popup.remove(); popup = null; }
      root.querySelectorAll('[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    }
    function openPopup(anchor, content) {
      const wasOpen = anchor.getAttribute('aria-expanded') === 'true';
      closePopup();
      if (wasOpen) return;
      popup = h('div', { class: 'rp-pop', role: 'menu' }, content);
      shadow.appendChild(popup);
      anchor.setAttribute('aria-expanded', 'true');
      placePopup(anchor);
    }
    function placePopup(anchor) {
      if (!popup) return;
      const r = anchor.getBoundingClientRect();
      const pw = popup.offsetWidth, vw = doc.documentElement.clientWidth;
      popup.style.left = Math.max(4, Math.min(r.left, vw - pw - 4)) + 'px';
      popup.style.top = (r.bottom + 2) + 'px';
    }
    function menu(items) {
      return h('div', { class: 'rp-menu' }, items.map(it => {
        if (it === '-') return h('div', { class: 'rp-msep' });
        if (it.header) return h('div', { class: 'rp-mhead', text: it.header });
        const checked = typeof it.checked === 'function' ? it.checked() : it.checked;
        return h('button', {
          class: 'rp-mi', role: 'menuitemcheckbox', 'aria-checked': checked ? 'true' : 'false',
          disabled: it.disabled ? true : null, title: it.title || null,
          onclick: () => { closePopup(); it.run(); }
        }, h('span', { class: 'rp-mcheck' }, checked ? icon('check') : null),
           it.icon ? icon(it.icon) : h('span', { class: 'rp-mpad' }),
           h('span', { class: 'rp-mlabel', style: it.css || null, text: it.label }),
           it.kbd ? h('span', { class: 'rp-kbd', text: it.kbd }) : null);
      }));
    }
    function swatches(colors, cols, onPick) {
      return h('div', { class: 'rp-sw', style: '--cols:' + cols }, colors.map(c =>
        h('button', { class: 'rp-swc', style: 'background:' + c, title: c, onclick: () => { closePopup(); onPick(c); } })));
    }
    function colorPicker(title, onPick, onNone, noneLabel, extra) {
      const shades = [0.8, 0.6, 0.4].map(t => THEME.map(c => mix(c, '#FFFFFF', t)))
        .concat([0.25, 0.5].map(t => THEME.map(c => mix(c, '#000000', t))));
      const more = h('input', { type: 'color', class: 'rp-hidden-color' });
      more.addEventListener('change', () => { const v = more.value.toUpperCase(); closePopup(); onPick(v); });
      return h('div', { class: 'rp-colors' },
        h('div', { class: 'rp-mhead', text: title }),
        extra || [
          swatches(THEME, 10, onPick),
          swatches([].concat(...shades), 10, onPick),
          h('div', { class: 'rp-mhead', text: 'Màu chuẩn' }),
          swatches(STANDARD, 10, onPick)
        ],
        h('div', { class: 'rp-msep' }),
        h('button', { class: 'rp-mi', onclick: () => { closePopup(); onNone(); } },
          h('span', { class: 'rp-mpad' }), icon('square-dashed'), h('span', { class: 'rp-mlabel', text: noneLabel })),
        h('button', { class: 'rp-mi', onclick: () => { more.click(); } },
          h('span', { class: 'rp-mpad' }), icon('palette'), h('span', { class: 'rp-mlabel', text: 'Màu khác…' })),
        more);
    }

    // ── nút ───────────────────────────────────────────────────────────────
    function track(el, o) {
      if (o.active || o.enabled || o.text) states.push({ el, ...o });
      return el;
    }
    function button(size, o) {
      const parts = [icon(o.icon, size === 'big' ? 'rp-lg' + (o.iconCls ? ' ' + o.iconCls : '') : o.iconCls)];
      if (size !== 'small' && o.label) parts.push(h('span', { class: 'rp-label', text: o.label }));
      if (o.menu && !o.run) parts.push(chev());
      const el = h('button', {
        class: 'rp-btn rp-' + size, title: o.title || o.label || null,
        'aria-pressed': o.active ? 'false' : null, 'aria-haspopup': o.menu && !o.run ? 'true' : null,
        onclick: ev => {
          if (o.run) o.run(ev);
          else if (o.menu) openPopup(el, o.menu());
        }
      }, parts);
      if (o.menu && o.run) {
        const arrow = h('button', {
          class: 'rp-btn rp-arrow rp-arrow-' + size, title: (o.label || o.title) + ' – tùy chọn', 'aria-haspopup': 'true',
          onclick: () => openPopup(wrap, o.menu())
        }, chev());
        const wrap = h('div', { class: 'rp-split rp-split-' + size }, el, arrow);
        track(el, o);
        return wrap;
      }
      return track(el, o);
    }
    const big = o => button('big', o);
    const mid = o => button('mid', o);
    const small = o => button('small', o);
    const row = (...k) => h('div', { class: 'rp-row' }, k);
    const col = (...k) => h('div', { class: 'rp-col' }, k);
    const group = (label, ...k) => h('div', { class: 'rp-group' }, h('div', { class: 'rp-gbody' }, k), h('div', { class: 'rp-glabel', text: label }));

    function combo(width, title, textFn, menuFn) {
      const txt = h('span', { class: 'rp-ctext' });
      const el = h('button', { class: 'rp-combo', style: 'width:' + width + 'px', title, 'aria-haspopup': 'true',
        onclick: () => openPopup(el, menuFn()) }, txt, chev());
      states.push({ el: txt, text: textFn });
      return el;
    }
    function colorSplit(o) {
      const bar = h('span', { class: 'rp-cbar', style: 'background:' + o.get() });
      const main = h('button', { class: 'rp-btn rp-small rp-colorbtn', title: o.label, onclick: () => o.apply(o.get()) },
        icon(o.icon), bar);
      const arrow = h('button', { class: 'rp-btn rp-arrow rp-arrow-small', title: o.label + ' – chọn màu', 'aria-haspopup': 'true',
        onclick: () => openPopup(wrap, o.picker(c => { o.set(c); bar.style.background = c; o.apply(c); })) }, chev());
      const wrap = h('div', { class: 'rp-split rp-split-small' }, main, arrow);
      return wrap;
    }

    // ── lệnh đặc biệt ─────────────────────────────────────────────────────
    const curFont = () => {
      const v = qv('FontName');
      if (!v) return 'Mặc định';
      const first = v.split(',')[0].replace(/["']/g, '').trim();
      const hit = FONTS.find(f => f[0].toLowerCase() === first.toLowerCase());
      return hit ? hit[0] : first.replace(/\b\w/g, c => c.toUpperCase());
    };
    const curSizePt = () => {
      const v = qv('FontSize');
      const m = /([\d.]+)\s*(px|pt)?/.exec(v);
      if (!m) return null;
      const n = parseFloat(m[1]);
      return Math.round((m[2] === 'pt' ? n : n * 0.75) * 2) / 2;
    };
    function stepSize(dir) {
      const cur = curSizePt() || 12;
      let next = dir > 0 ? SIZES.find(s => s > cur) : [...SIZES].reverse().find(s => s < cur);
      if (next) exec('FontSize', next + 'pt');
    }

    function changeCase(mode) {
      restore();
      const rng = ed.selection.getRng();
      if (rng.collapsed) return;
      const { startContainer: sc, startOffset: so, endContainer: ec, endOffset: eo } = rng;
      const rootNode = rng.commonAncestorContainer.nodeType === 3 ? rng.commonAncestorContainer.parentNode : rng.commonAncestorContainer;
      const walker = ed.getDoc().createTreeWalker(rootNode, 4 /* SHOW_TEXT */);
      const nodes = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (rng.intersectsNode(n)) nodes.push(n);
      let wordStart = true, sentStart = true;
      const tr = s => {
        let out = '';
        for (const ch of s) {
          let c = ch;
          if (mode === 'upper') c = ch.toUpperCase();
          else if (mode === 'lower') c = ch.toLowerCase();
          else if (mode === 'toggle') c = ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
          else if (mode === 'title') c = wordStart ? ch.toUpperCase() : ch.toLowerCase();
          else if (mode === 'sentence') c = sentStart && /\p{L}/u.test(ch) ? ch.toUpperCase() : ch.toLowerCase();
          if (/\s/.test(ch)) wordStart = true; else wordStart = false;
          if (/[.!?]/.test(ch)) sentStart = true; else if (/\p{L}|\d/u.test(ch)) sentStart = false;
          out += c;
        }
        return out;
      };
      ed.undoManager.transact(() => {
        for (const n of nodes) {
          const s = n.nodeValue;
          const a = n === sc ? so : 0, b = n === ec ? eo : s.length;
          const mid = tr(s.slice(a, b));
          if (mid.length === b - a) n.nodeValue = s.slice(0, a) + mid + s.slice(b);
        }
      });
      try {
        const r = ed.getDoc().createRange();
        r.setStart(sc, Math.min(so, sc.length ?? so)); r.setEnd(ec, Math.min(eo, ec.length ?? eo));
        ed.selection.setRng(r);
      } catch (_) {}
      ed.nodeChanged();
    }

    // Sao chép định dạng (ý tưởng theo plugin kc_fp của Thunderpen)
    const painter = { saved: null, on: false };
    function painterCapture() {
      const n = ed.selection.getNode(), cs = ed.getWin().getComputedStyle(n);
      return {
        bold: ed.formatter.match('bold'), italic: ed.formatter.match('italic'),
        underline: ed.formatter.match('underline'), strike: ed.formatter.match('strikethrough'),
        fg: n.style.color || cs.color, bg: n.style.backgroundColor || '',
        fs: n.style.fontSize || cs.fontSize, ff: n.style.fontFamily || cs.fontFamily
      };
    }
    function painterApply(f) {
      ed.undoManager.transact(() => {
        const t = (name, v) => v ? ed.formatter.apply(name) : ed.formatter.remove(name);
        t('bold', f.bold); t('italic', f.italic); t('underline', f.underline); t('strikethrough', f.strike);
        const ok = v => v && !/rgba\(0, 0, 0, 0\)|transparent/.test(v);
        if (ok(f.fg)) ed.formatter.apply('forecolor', { value: f.fg });
        if (ok(f.bg)) ed.formatter.apply('hilitecolor', { value: f.bg });
        if (f.fs) ed.formatter.apply('fontsize', { value: f.fs });
        if (f.ff) ed.formatter.apply('fontname', { value: f.ff });
      });
    }
    function painterSet(on) {
      painter.on = on;
      painter.saved = on ? painterCapture() : null;
      contentEl.style.cursor = on ? 'copy' : '';
      refresh();
    }
    ed.on('mouseup', () => {
      if (painter.on && painter.saved && !ed.selection.isCollapsed()) {
        const f = painter.saved;
        setTimeout(() => { painterApply(f); painterSet(false); }, 20);
      }
    });
    ed.on('keydown', e => { if (e.key === 'Escape' && painter.on) painterSet(false); });

    const insertPastedImage = url => ed.insertContent('<img src="' + url + '" alt="" style="max-width:100%;height:auto">');

    // ── Ctrl+V: dán ảnh đúng vị trí con trỏ ────────────────────────────────
    // Betterbird/Gecko có thể tự xử lý lệnh dán ảnh và chèn vào ĐẦU thư (không theo con trỏ trong vùng soạn).
    // Ở đây ta chặn ở pha capture, ghi nhớ vị trí con trỏ, rồi tự chèn ảnh vào đúng chỗ đó.
    // Văn bản/HTML (có chữ) vẫn do TinyMCE xử lý như bình thường.
    const rngValid = rngOk;
    ed.getDoc().addEventListener('paste', e => {
      if (e.defaultPrevented) return;
      const origin = e.composedPath ? e.composedPath()[0] : e.target;
      if (origin && origin.closest && origin.closest('input, textarea, select')) return;   // ô nhập trong ribbon: dán bình thường
      // Vừa quay lại từ ứng dụng khác mà chưa bấm chuột: đưa con trỏ về chỗ cũ TRƯỚC khi TinyMCE/Gecko dán.
      if (blurRng) useBlurRng();
      const body = ed.getBody();
      const inEditor = !!(e.target && body.contains(e.target));
      if (!inEditor) {
        // Tiêu điểm đang ở ngoài vùng soạn: lệnh dán mặc định sẽ rơi vào đầu thư -> dán vào vị trí con trỏ đã nhớ.
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        paste(false);
        return;
      }
      const cd = e.clipboardData;
      if (!cd) return;
      const types = Array.from(cd.types || []);
      const hasText = types.includes('text/plain') && !!(cd.getData('text/plain') || '').trim();
      const hasHtml = types.includes('text/html') && !!(cd.getData('text/html') || '').trim();
      const files = Array.from(cd.files || []).filter(f => /^image\//i.test(f.type));
      if (hasText) return;                       // có chữ -> TinyMCE xử lý
      if (!files.length && hasHtml) return;      // HTML không kèm ảnh nhị phân -> TinyMCE xử lý
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      const rng = ed.selection.getRng().cloneRange();   // con trỏ ngay lúc dán
      (async () => {
        try {
          const urls = [];
          for (const f of files) urls.push(await ctx.toDataUrl(f));
          if (!urls.length) {                     // clipboardData không lộ ảnh -> đọc bộ nhớ tạm hệ thống
            const cb = await rpc('readClipboard');
            if (cb && typeof cb === 'object' && cb.image) urls.push(cb.image);
            else if (cb && typeof cb === 'object' && (cb.html || cb.text)) {
              if (rngValid(rng)) ed.selection.setRng(rng);
              ed.execCommand('mceInsertClipboardContent', false, cb.html ? { html: cb.html } : { text: cb.text });
              return;
            }
          }
          if (!urls.length) return;
          if (!ed.hasFocus()) ed.focus();
          if (rngValid(rng)) ed.selection.setRng(rng);
          ed.undoManager.transact(() => { for (const u of urls) insertPastedImage(u); });
          ed.nodeChanged();
        } catch (err) {
          console.warn('[RibbonPen] dán ảnh:', err);
          ed.notificationManager.open({ text: 'Không dán được ảnh: ' + (err && err.message || err), type: 'warning', timeout: 4000 });
        }
      })();
    }, true);
    async function paste(plain) {
      restore();
      // Cách chính: đọc bộ nhớ tạm hệ thống qua Experiment (văn bản, HTML và hình ảnh, không cần cấp quyền thêm).
      try {
        const cb = await rpc('readClipboard');
        if (cb && typeof cb === 'object') {
          const hasText = !!(cb.text && cb.text.trim());
          if (cb.image && !hasText) { insertPastedImage(cb.image); return; }   // chụp màn hình / sao chép ảnh
          if (!plain && cb.html && cb.html.trim()) { ed.execCommand('mceInsertClipboardContent', false, { html: cb.html }); return; }
          if (hasText) { ed.execCommand('mceInsertClipboardContent', false, { text: cb.text }); return; }
          if (plain && cb.html && cb.html.trim()) {
            const t = new DOMParser().parseFromString(cb.html, 'text/html').body.textContent || '';
            if (t.trim()) { ed.execCommand('mceInsertClipboardContent', false, { text: t }); return; }
          }
          if (cb.image) { insertPastedImage(cb.image); return; }
          ed.notificationManager.open({ text: 'Bộ nhớ tạm đang trống.', type: 'info', timeout: 2500 });
          return;
        }
      } catch (e) { console.warn('[RibbonPen] readClipboard (experiment):', e); }
      // Dự phòng: Clipboard API của trình duyệt.
      try {
        if (!plain && navigator.clipboard.read) {
          const items = await navigator.clipboard.read();
          for (const it of items) {
            if (it.types.includes('text/html')) {
              const html = await (await it.getType('text/html')).text();
              ed.execCommand('mceInsertClipboardContent', false, { html });
              return;
            }
            const img = it.types.find(t => t.startsWith('image/'));
            if (img) {
              const url = await ctx.toDataUrl(await it.getType(img));
              ed.insertContent('<img src="' + url + '" alt="">');
              return;
            }
          }
        }
        const text = await navigator.clipboard.readText();
        ed.execCommand('mceInsertClipboardContent', false, { text });
      } catch (e) {
        ed.notificationManager.open({ text: 'Không đọc được bộ nhớ tạm – hãy dùng Ctrl+V (Ctrl+Shift+V để dán văn bản thuần).', type: 'warning', timeout: 4000 });
      }
    }
    function clip(cmd) {
      restore();
      try { if (!ed.getDoc().execCommand(cmd)) throw 0; }
      catch (_) { ed.notificationManager.open({ text: 'Hãy dùng ' + (cmd === 'cut' ? 'Ctrl+X' : 'Ctrl+C') + '.', type: 'info', timeout: 2500 }); }
    }

    function pickFiles(accept, multiple) {
      return new Promise(resolve => {
        const inp = h('input', { type: 'file', accept: accept || null, multiple: multiple ? true : null, style: 'display:none' });
        inp.addEventListener('change', () => { resolve(Array.from(inp.files || [])); inp.remove(); });
        shadow.appendChild(inp);
        inp.click();
      });
    }
    async function attachFiles() {
      const files = await pickFiles(null, true);
      if (!files.length) return;
      try {
        await rpc('attach', { files });
        ed.notificationManager.open({ text: 'Đã đính kèm ' + files.length + ' tệp.', type: 'success', timeout: 2000 });
      } catch (e) {
        ed.notificationManager.open({ text: 'Đính kèm thất bại: ' + e.message, type: 'error', timeout: 5000 });
      }
    }
    async function insertImages() {
      const files = await pickFiles('image/*', true);
      if (!files.length) return;
      restore();
      for (const f of files) {
        const url = await ctx.toDataUrl(f);
        ed.insertContent('<img src="' + url + '" alt="' + esc(f.name) + '" style="max-width:100%;height:auto">');
      }
    }
    async function setMsg(patch) {
      Object.assign(msg, patch);
      refresh();
      try { await rpc('setDetails', patch); }
      catch (e) { ed.notificationManager.open({ text: 'Không đặt được tùy chọn thư: ' + e.message, type: 'error', timeout: 4000 }); }
    }
    async function composeCmd(cmd, okText) {
      try {
        await rpc(cmd);
        if (okText) ed.notificationManager.open({ text: okText, type: 'success', timeout: 2000 });
      } catch (e) { ed.notificationManager.open({ text: e.message, type: 'error', timeout: 5000 }); }
    }

    function tableMenu() {
      const COLS = 10, ROWS = 8;
      const label = h('div', { class: 'rp-mhead', text: 'Chèn bảng' });
      const cells = [];
      const grid = h('div', { class: 'rp-grid', style: '--cols:' + COLS });
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const cell = h('button', { class: 'rp-gc',
          onmouseenter: () => { cells.forEach(x => x.el.classList.toggle('on', x.r <= r && x.c <= c)); label.textContent = (c + 1) + ' × ' + (r + 1) + ' bảng'; },
          onclick: () => { closePopup(); exec('mceInsertTable', { rows: r + 1, columns: c + 1 }); } });
        cells.push({ el: cell, r, c });
        grid.appendChild(cell);
      }
      const inTable = () => !!ed.dom.getParent(ed.selection.getNode(), 'table');
      return h('div', {}, label, grid, menu([
        '-',
        { label: 'Chèn bảng…', icon: 'table', run: () => exec('mceInsertTableDialog', null, true) },
        { label: 'Thuộc tính bảng…', icon: 'table-properties', disabled: !inTable(), run: () => exec('mceTableProps', null, true) },
        '-',
        { label: 'Chèn hàng phía trên', icon: 'between-horizontal-start', disabled: !inTable(), run: () => exec('mceTableInsertRowBefore') },
        { label: 'Chèn hàng phía dưới', icon: 'between-horizontal-end', disabled: !inTable(), run: () => exec('mceTableInsertRowAfter') },
        { label: 'Chèn cột bên trái', icon: 'between-vertical-start', disabled: !inTable(), run: () => exec('mceTableInsertColBefore') },
        { label: 'Chèn cột bên phải', icon: 'between-vertical-end', disabled: !inTable(), run: () => exec('mceTableInsertColAfter') },
        '-',
        { label: 'Gộp ô', icon: 'table-cells-merge', disabled: !inTable(), run: () => exec('mceTableMergeCells') },
        { label: 'Tách ô', icon: 'table-cells-split', disabled: !inTable(), run: () => exec('mceTableSplitCells') },
        '-',
        { label: 'Xóa hàng', icon: 'rows-3', disabled: !inTable(), run: () => exec('mceTableDeleteRow') },
        { label: 'Xóa cột', icon: 'columns-3', disabled: !inTable(), run: () => exec('mceTableDeleteCol') },
        { label: 'Xóa bảng', icon: 'trash', disabled: !inTable(), run: () => exec('mceTableDelete') }
      ]));
    }
    function dateMenu() {
      const d = new Date();
      const dd = pad(d.getDate()), mm = pad(d.getMonth() + 1), yy = d.getFullYear(), hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
      const fmts = [
        dd + '/' + mm + '/' + yy,
        WEEKDAYS[d.getDay()] + ', ngày ' + d.getDate() + ' tháng ' + (d.getMonth() + 1) + ' năm ' + yy,
        'Ngày ' + d.getDate() + ' tháng ' + (d.getMonth() + 1) + ' năm ' + yy,
        yy + '-' + mm + '-' + dd,
        hm,
        dd + '/' + mm + '/' + yy + ' ' + hm
      ];
      return menu([{ header: 'Chèn ngày & giờ' }].concat(fmts.map(f => ({ label: f, run: () => insertText(f) }))));
    }
    const STYLES = [
      ['div', 'Bình thường', ''], ['h1', 'Tiêu đề 1', 'font-size:18px;font-weight:600;color:var(--rp-h)'],
      ['h2', 'Tiêu đề 2', 'font-size:15px;font-weight:600;color:var(--rp-h)'], ['h3', 'Tiêu đề 3', 'font-size:13px;font-weight:600;color:var(--rp-h)'],
      ['blockquote', 'Trích dẫn', 'font-style:italic;border-left:3px solid var(--rp-line2);padding-left:4px'],
      ['pre', 'Mã', 'font-family:Consolas,monospace']
    ];
    const curBlock = () => {
      for (const [tag] of STYLES.slice(1)) if (ed.formatter.match(tag)) return tag;
      return 'div';
    };
    function applyStyle(tag) {
      if (tag === 'blockquote') exec('mceBlockQuote');
      else exec('FormatBlock', tag);
    }
    function gallery() {
      const g = h('div', { class: 'rp-gallery' }, STYLES.map(([tag, label, css]) => {
        const b = h('button', { class: 'rp-gtile', title: label, onclick: () => applyStyle(tag) },
          h('span', { class: 'rp-gsample', style: css, text: 'AaBb' }), h('span', { class: 'rp-gname', text: label }));
        states.push({ el: b, active: () => curBlock() === tag });
        return b;
      }));
      return g;
    }
    function shortcuts() {
      const rows = [
        ['Ctrl+B / I / U', 'Đậm / Nghiêng / Gạch chân'], ['Ctrl+Z / Ctrl+Y', 'Hoàn tác / Làm lại'],
        ['Ctrl+K', 'Chèn liên kết'], ['Ctrl+F', 'Tìm & thay thế'], ['Ctrl+Shift+V', 'Dán văn bản thuần'],
        ['Ctrl+Shift+7 / 8', 'Danh sách số / dấu chấm'], ['Alt+Shift+1…6', 'Tiêu đề 1…6'],
        ['Ctrl+S', 'Lưu nháp (Betterbird)'], ['Ctrl+Enter', 'Gửi (Betterbird)'], ['Esc', 'Hủy sao chép định dạng']
      ];
      return h('div', { class: 'rp-help' }, h('div', { class: 'rp-mhead', text: 'Phím tắt' }),
        h('table', {}, rows.map(([k, v]) => h('tr', {}, h('td', { class: 'rp-kbd', text: k }), h('td', { text: v })))));
    }

    // ── Chèn nhanh mẫu ────────────────────────────────────────────────────
    function insertTemplateHtml(res) {
      restore();
      if (res && res.html != null) {
        const d = new DOMParser().parseFromString(res.html, 'text/html');
        d.querySelectorAll('script, style, meta, title, link').forEach(n => n.remove());
        ed.insertContent(d.body ? d.body.innerHTML : res.html);
      } else if (res && res.text) {
        ed.insertContent(res.text.split(/\r?\n/).map(l => esc(l) || '<br>').map(l => '<div>' + l + '</div>').join(''));
      }
      ed.nodeChanged();
    }
    async function loadSnippets() {
      try { return (await browser.storage.local.get({ snippets: [] })).snippets || []; } catch (_) { return []; }
    }
    async function saveSelectionAsSnippet() {
      restore();
      const html = ed.selection.getContent();
      if (!html.trim()) {
        ed.notificationManager.open({ text: 'Hãy bôi đen đoạn nội dung muốn lưu làm mẫu nhanh.', type: 'info', timeout: 3000 });
        return;
      }
      const name = window.prompt('Tên mẫu nhanh:', ed.selection.getContent({ format: 'text' }).trim().slice(0, 40));
      if (!name) return;
      const snippets = await loadSnippets();
      snippets.push({ name: name.trim(), html });
      await browser.storage.local.set({ snippets });
      ed.notificationManager.open({ text: 'Đã lưu mẫu nhanh "' + name.trim() + '".', type: 'success', timeout: 2000 });
    }
    function templateMenu(anchorGetter) {
      const box = h('div', { class: 'rp-menu' }, h('div', { class: 'rp-mhead', text: 'Đang tải mẫu…' }));
      (async () => {
        const items = [];
        const snippets = await loadSnippets();
        items.push({ header: 'Mẫu nhanh (RibbonPen)' });
        if (snippets.length) {
          snippets.forEach(s => items.push({ label: s.name, icon: 'file-text', run: () => insertTemplateHtml({ html: s.html }) }));
        } else {
          items.push({ label: 'Chưa có mẫu nhanh', disabled: true, run: () => {} });
        }
        items.push({ label: 'Lưu vùng chọn thành mẫu nhanh…', icon: 'square-plus', run: saveSelectionAsSnippet });
        items.push({ label: 'Quản lý mẫu nhanh…', icon: 'settings', run: () => rpc('openOptions') });
        items.push('-', { header: 'Thư mục Mẫu (Templates) của Betterbird' });
        try {
          const list = await rpc('listTemplates');
          if (list.length) {
            list.forEach(t => items.push({
              label: t.subject + (t.folder ? '  —  ' + t.folder : ''), icon: 'mail',
              run: async () => {
                try { insertTemplateHtml(await rpc('getTemplate', { id: t.id })); }
                catch (e) { ed.notificationManager.open({ text: 'Không đọc được mẫu: ' + e.message, type: 'error', timeout: 4000 }); }
              }
            }));
          } else {
            items.push({ label: 'Thư mục Mẫu đang trống', disabled: true, run: () => {} });
          }
        } catch (e) {
          items.push({ label: 'Không đọc được thư mục Mẫu: ' + e.message, disabled: true, run: () => {} });
        }
        if (!box.isConnected) return;
        box.replaceChildren(menu(items));
        placePopup(anchorGetter());
      })();
      return box;
    }

    function toNative() {
      closePopup();
      const ok = window.confirm(
        'Chuyển về trình soạn gốc của Betterbird cho thư này?\n\n' +
        'Nội dung đã soạn được giữ nguyên. Ribbon và TinyMCE sẽ tắt cho đến khi mở cửa sổ soạn thư mới.\n' +
        'Dùng khi cần chèn/dán ảnh bằng chức năng gốc (Chèn → Hình ảnh).');
      if (!ok) return;
      if (painter.on) painterSet(false);
      ctx.switchToNative();
    }

    // ── các tab ───────────────────────────────────────────────────────────
    const fileMenu = () => menu([
      { label: 'Gửi', icon: 'send-horizontal', kbd: 'Ctrl+Enter', run: () => composeCmd('send') },
      { label: 'Gửi sau', icon: 'clock', run: () => composeCmd('sendLater') },
      '-',
      { label: 'Lưu nháp', icon: 'save', kbd: 'Ctrl+S', run: () => composeCmd('saveDraft', 'Đã lưu nháp.') },
      { label: 'Lưu làm mẫu', icon: 'file-text', run: () => composeCmd('saveTemplate', 'Đã lưu mẫu.') },
      '-',
      { label: 'Trở về trình soạn gốc', icon: 'log-out', run: toNative },
      '-',
      { label: 'Cài đặt RibbonPen…', icon: 'settings', run: () => rpc('openOptions') },
      { label: 'Phím tắt', icon: 'keyboard', run: () => openPopup(fileTab, shortcuts()) }
    ]);

    const listMenu = (cmd, items) => () => menu(items.map(([label, v]) => ({
      label, run: () => exec(cmd, { 'list-style-type': v })
    })));
    const lineMenu = () => {
      const cur = qv('LineHeight');
      return menu([{ header: 'Giãn dòng' }].concat(['1.0', '1.15', '1.5', '2.0', '2.5', '3.0'].map(v =>
        ({ label: v, checked: parseFloat(cur) === parseFloat(v), run: () => exec('LineHeight', v) }))).concat(['-',
        { header: 'Khoảng cách sau đoạn' },
        ...[['0 pt', '0'], ['6 pt', '6pt'], ['12 pt', '12pt']].map(([l, v]) => ({ label: l, run: () => styleBlocks({ 'margin-bottom': v, 'margin-top': '0' }) }))]));
    };
    const caseMenu = () => menu([
      { label: 'Viết hoa đầu câu.', run: () => changeCase('sentence') },
      { label: 'chữ thường', run: () => changeCase('lower') },
      { label: 'CHỮ HOA', run: () => changeCase('upper') },
      { label: 'Viết Hoa Mỗi Từ', run: () => changeCase('title') },
      { label: 'đẢO cHỮ hOA', run: () => changeCase('toggle') }
    ]);

    const tabs = [
      { id: 'home', label: 'Trang chủ', build: () => [
        group('Bộ nhớ tạm',
          big({ icon: 'clipboard-paste', label: 'Dán', run: () => paste(false), menu: () => menu([
            { label: 'Dán (giữ định dạng)', icon: 'clipboard-paste', kbd: 'Ctrl+V', run: () => paste(false) },
            { label: 'Dán văn bản thuần', icon: 'type', kbd: 'Ctrl+Shift+V', run: () => paste(true) },
            { label: 'Luôn dán dạng văn bản thuần', checked: () => q('mceTogglePlainTextPaste'), run: () => exec('mceTogglePlainTextPaste') }
          ]) }),
          col(mid({ icon: 'scissors', label: 'Cắt', title: 'Cắt (Ctrl+X)', run: () => clip('cut') }),
              mid({ icon: 'copy', label: 'Sao chép', title: 'Sao chép (Ctrl+C)', run: () => clip('copy') }),
              mid({ icon: 'paintbrush', label: 'Sao chép định dạng', title: 'Chọn văn bản mẫu, bấm nút, rồi bôi đen văn bản đích (Esc để hủy)',
                    active: () => painter.on, run: () => painterSet(!painter.on) }))),
        group('Phông chữ',
          col(row(combo(132, 'Phông chữ', curFont, () => menu(FONTS.map(([n, v]) => ({
                    label: n, css: v ? 'font-family:' + v : null, checked: curFont() === n,
                    run: () => v ? exec('FontName', v) : (restore(), ed.formatter.remove('fontname'), refresh()) })))),
                  combo(56, 'Cỡ chữ', () => { const s = curSizePt(); return s ? String(s) : ''; }, () => menu(SIZES.map(s => ({
                    label: String(s), checked: curSizePt() === s, run: () => exec('FontSize', s + 'pt') })))),
                  small({ icon: 'a-arrow-up', title: 'Tăng cỡ chữ (Ctrl+])', run: () => stepSize(1) }),
                  small({ icon: 'a-arrow-down', title: 'Giảm cỡ chữ (Ctrl+[)', run: () => stepSize(-1) }),
                  small({ icon: 'case-sensitive', title: 'Đổi kiểu chữ hoa/thường', menu: caseMenu }),
                  small({ icon: 'remove-formatting', title: 'Xóa định dạng', run: () => exec('RemoveFormat') })),
              row(small({ icon: 'bold', title: 'Đậm (Ctrl+B)', active: () => q('Bold'), run: () => exec('Bold') }),
                  small({ icon: 'italic', title: 'Nghiêng (Ctrl+I)', active: () => q('Italic'), run: () => exec('Italic') }),
                  small({ icon: 'underline', title: 'Gạch chân (Ctrl+U)', active: () => q('Underline'), run: () => exec('Underline') }),
                  small({ icon: 'strikethrough', title: 'Gạch ngang', active: () => q('Strikethrough'), run: () => exec('Strikethrough') }),
                  small({ icon: 'subscript', title: 'Chỉ số dưới', active: () => q('Subscript'), run: () => exec('Subscript') }),
                  small({ icon: 'superscript', title: 'Chỉ số trên', active: () => q('Superscript'), run: () => exec('Superscript') }),
                  h('span', { class: 'rp-hsep' }),
                  colorSplit({ icon: 'highlighter', label: 'Màu tô sáng', get: () => lastHilite, set: c => { lastHilite = c; },
                    apply: c => exec('HiliteColor', c),
                    picker: pick => colorPicker('Màu tô sáng', pick, () => { restore(); ed.formatter.remove('hilitecolor'); refresh(); }, 'Không tô', [swatches(HILITE, 5, pick)]) }),
                  colorSplit({ icon: 'baseline', label: 'Màu chữ', get: () => lastColor, set: c => { lastColor = c; },
                    apply: c => exec('ForeColor', c),
                    picker: pick => colorPicker('Màu chủ đề', pick, () => { restore(); ed.formatter.remove('forecolor'); refresh(); }, 'Tự động') })))),
        group('Đoạn văn',
          col(row(small({ icon: 'list', title: 'Dấu đầu dòng', active: () => !!listType('UL'), run: () => exec('InsertUnorderedList'),
                    menu: listMenu('ApplyUnorderedListStyle', [['● Tròn đặc', 'disc'], ['○ Tròn rỗng', 'circle'], ['■ Vuông', 'square']]) }),
                  small({ icon: 'list-ordered', title: 'Đánh số', active: () => !!listType('OL'), run: () => exec('InsertOrderedList'),
                    menu: listMenu('ApplyOrderedListStyle', [['1. 2. 3.', 'decimal'], ['a. b. c.', 'lower-alpha'], ['A. B. C.', 'upper-alpha'], ['i. ii. iii.', 'lower-roman'], ['I. II. III.', 'upper-roman']]) }),
                  small({ icon: 'list-indent-decrease', title: 'Giảm thụt lề', run: () => exec('Outdent') }),
                  small({ icon: 'list-indent-increase', title: 'Tăng thụt lề', run: () => exec('Indent') }),
                  small({ icon: 'spacing', title: 'Giãn dòng và khoảng cách đoạn', menu: lineMenu })),
              row(small({ icon: 'text-align-start', title: 'Căn trái (Ctrl+L)', active: () => q('JustifyLeft'), run: () => exec('JustifyLeft') }),
                  small({ icon: 'text-align-center', title: 'Căn giữa (Ctrl+E)', active: () => q('JustifyCenter'), run: () => exec('JustifyCenter') }),
                  small({ icon: 'text-align-end', title: 'Căn phải (Ctrl+R)', active: () => q('JustifyRight'), run: () => exec('JustifyRight') }),
                  small({ icon: 'text-align-justify', title: 'Căn đều (Ctrl+J)', active: () => q('JustifyFull'), run: () => exec('JustifyFull') }),
                  small({ icon: 'quote', title: 'Trích dẫn', active: () => ed.formatter.match('blockquote'), run: () => exec('mceBlockQuote') })))),
        group('Kiểu', gallery()),
        group('Chèn',
          big({ icon: 'paperclip', label: 'Đính kèm', title: 'Đính kèm tệp', run: attachFiles }),
          big({ icon: 'link', label: 'Liên kết', title: 'Chèn liên kết (Ctrl+K)', run: () => exec('mceLink', null, true) }),
          big({ icon: 'image', label: 'Ảnh', title: 'Chèn ảnh từ máy', run: insertImages })),
        group('Chỉnh sửa',
          col(mid({ icon: 'search', label: 'Tìm', title: 'Tìm (Ctrl+F)', run: () => exec('SearchReplace', null, true) }),
              mid({ icon: 'replace', label: 'Thay thế', run: () => exec('SearchReplace', null, true) }),
              mid({ icon: 'text-select', label: 'Chọn tất cả', run: () => exec('SelectAll') })))
      ] },

      { id: 'insert', label: 'Chèn', build: () => [
        group('Bao gồm', big({ icon: 'paperclip', label: 'Đính kèm tệp', run: attachFiles })),
        group('Mẫu', (() => {
          const b = big({ icon: 'mails', label: 'Chèn mẫu', title: 'Chèn nhanh mẫu thư hoặc mẫu nhanh đã lưu',
                          menu: () => templateMenu(() => b) });
          return b;
        })()),
        group('Bảng', big({ icon: 'table', label: 'Bảng', menu: tableMenu })),
        group('Hình minh họa',
          big({ icon: 'image', label: 'Ảnh từ máy', run: insertImages }),
          col(mid({ icon: 'images', label: 'Ảnh từ URL…', run: () => exec('mceImage', null, true) }),
              mid({ icon: 'log-out', label: 'Dùng trình soạn gốc', title: 'Tắt TinyMCE cho thư này để chèn ảnh bằng chức năng gốc của Betterbird', run: toNative }))),
        group('Liên kết',
          big({ icon: 'link', label: 'Liên kết', run: () => exec('mceLink', null, true) }),
          col(mid({ icon: 'bookmark', label: 'Dấu trang', run: () => exec('mceAnchor', null, true) }))),
        group('Văn bản',
          big({ icon: 'calendar-clock', label: 'Ngày & giờ', menu: dateMenu }),
          col(mid({ icon: 'separator-horizontal', label: 'Đường kẻ ngang', run: () => exec('InsertHorizontalRule') }),
              mid({ icon: 'whole-word', label: 'Khoảng trắng không ngắt', run: () => exec('mceNonBreaking') }),
              mid({ icon: 'braces', label: 'Khối mã…', run: () => exec('codesample', null, true) }))),
        group('Ký hiệu',
          big({ icon: 'smile', label: 'Biểu tượng cảm xúc', run: () => exec('mceEmoticons', null, true) }),
          big({ icon: 'omega', label: 'Ký hiệu', run: () => exec('mceShowCharmap', null, true) }))
      ] },

      { id: 'format', label: 'Định dạng', build: () => [
        group('Định dạng gửi',
          big({ icon: 'mail', label: 'HTML / Văn bản', menu: () => menu([
            ['auto', 'Tự động'], ['html', 'Chỉ HTML'], ['plaintext', 'Chỉ văn bản thuần'], ['both', 'Cả HTML và văn bản thuần']
          ].map(([v, l]) => ({ label: l, checked: msg.deliveryFormat === v, run: () => setMsg({ deliveryFormat: v }) }))) })),
        group('Đoạn',
          col(row(colorSplit({ icon: 'paint-bucket', label: 'Tô nền đoạn', get: () => lastShade, set: c => { lastShade = c; },
                    apply: c => styleBlocks({ 'background-color': c }),
                    picker: pick => colorPicker('Tô nền đoạn', pick, () => styleBlocks({ 'background-color': null }), 'Không tô', [swatches(SHADING.concat(THEME.slice(2)), 10, pick)]) }),
                  small({ icon: 'border-box', title: 'Viền đoạn', menu: () => menu([
                    { label: 'Khung viền', icon: 'border-box', run: () => styleBlocks({ border: '1px solid #A5A5A5', padding: '4px 6px', 'border-bottom': null }) },
                    { label: 'Viền dưới', icon: 'border-bottom', run: () => styleBlocks({ border: null, 'border-bottom': '1px solid #A5A5A5', padding: '0 0 2px 0' }) },
                    { label: 'Không viền', icon: 'square-dashed', run: () => styleBlocks({ border: null, 'border-bottom': null, padding: null }) }
                  ]) }),
                  small({ icon: 'para-space', title: 'Giãn dòng và khoảng cách đoạn', menu: lineMenu })),
              row(small({ icon: 'ltr', title: 'Trái sang phải', run: () => exec('mceDirectionLTR') }),
                  small({ icon: 'rtl', title: 'Phải sang trái', run: () => exec('mceDirectionRTL') }),
                  small({ icon: 'case-upper', title: 'Đổi kiểu chữ hoa/thường', menu: caseMenu })))),
        group('Kiểu', gallery()),
        group('Hiển thị',
          col(mid({ icon: 'blocks', label: 'Hiện khối', active: () => q('mceVisualBlocks'), run: () => exec('mceVisualBlocks') }),
              mid({ icon: 'pilcrow', label: 'Ký tự ẩn', active: () => q('mceVisualChars'), run: () => exec('mceVisualChars') }),
              mid({ icon: 'ruler', label: 'Thước kẻ', title: 'Hiện/ẩn thước kẻ – kéo các mốc để căn lề đoạn văn',
                    active: () => rulerOn(), run: () => toggleRuler() })),
          big({ icon: 'code-xml', label: 'Mã HTML', run: () => exec('mceCodeEditor', null, true) }))
      ] },

      { id: 'options', label: 'Tùy chọn', build: () => [
        group('Gắn thẻ',
          col(mid({ icon: 'exclaim', iconCls: 'rp-red', label: 'Ưu tiên cao', active: () => /high/.test(msg.priority),
                    run: () => setMsg({ priority: /high/.test(msg.priority) ? 'normal' : 'high' }) }),
              mid({ icon: 'arrow-down', iconCls: 'rp-accent', label: 'Ưu tiên thấp', active: () => /low/.test(msg.priority),
                    run: () => setMsg({ priority: /low/.test(msg.priority) ? 'normal' : 'low' }) }))),
        group('Theo dõi',
          col(mid({ icon: 'mail-open', label: 'Yêu cầu xác nhận đã đọc', active: () => !!msg.returnReceipt,
                    run: () => setMsg({ returnReceipt: !msg.returnReceipt }) }),
              mid({ icon: 'mail-check', label: 'Yêu cầu xác nhận đã nhận', active: () => !!msg.deliveryStatusNotification,
                    run: () => setMsg({ deliveryStatusNotification: !msg.deliveryStatusNotification }) }))),
        group('Gửi & lưu',
          big({ icon: 'clock', label: 'Gửi sau', run: () => composeCmd('sendLater') }),
          big({ icon: 'save', label: 'Lưu nháp', run: () => composeCmd('saveDraft', 'Đã lưu nháp.') }),
          big({ icon: 'file-text', label: 'Lưu làm mẫu', run: () => composeCmd('saveTemplate', 'Đã lưu mẫu.') })),
        group('RibbonPen', big({ icon: 'settings', label: 'Cài đặt', run: () => rpc('openOptions') }))
      ] },

      { id: 'review', label: 'Xem lại', build: () => [
        group('Soát lỗi',
          big({ icon: 'spell-check', label: 'Chính tả', title: 'Bật/tắt gạch chân lỗi chính tả (nhấp chuột phải để xem gợi ý)',
                active: () => contentEl.spellcheck !== false,
                run: () => { contentEl.spellcheck = !(contentEl.spellcheck !== false); refresh(); } }),
          big({ icon: 'file-text', label: 'Đếm từ', run: () => exec('mceWordCount', null, true) })),
        group('Tìm kiếm', big({ icon: 'search', label: 'Tìm & thay thế', run: () => exec('SearchReplace', null, true) })),
        group('Xem', big({ icon: 'zoom-in', label: 'Xem trước', run: () => exec('mcePreview', null, true) })),
        group('Trợ giúp', big({ icon: 'keyboard', label: 'Phím tắt', menu: shortcuts }))
      ] }
    ];

    function listType(tag) {
      const li = ed.dom.getParent(ed.selection.getNode(), 'ol,ul');
      return li && li.nodeName === tag ? li : null;
    }

    // ── dựng khung ribbon ─────────────────────────────────────────────────
    const style = h('style');
    (ctx.cssPromise || fetch(ctx.cssUrl).then(r => r.text()))
      .then(css => { style.textContent = css; }).catch(() => {});
    shadow.appendChild(style);

    const root = h('div', { class: 'rp-root' + (settings.collapsed ? ' rp-collapsed' : ''), role: 'toolbar', 'aria-label': 'RibbonPen' });
    const tabbar = h('div', { class: 'rp-tabbar', role: 'tablist' });
    const panel = h('div', { class: 'rp-panel' });
    const fileTab = h('button', { class: 'rp-tab rp-filetab', 'aria-haspopup': 'true', text: 'Tệp', onclick: () => openPopup(fileTab, fileMenu()) });
    tabbar.appendChild(fileTab);
    const tabEls = {};
    const panels = {};
    let current = null;
    function select(id) {
      current = id;
      for (const t of tabs) tabEls[t.id].setAttribute('aria-selected', t.id === id ? 'true' : 'false');
      panel.replaceChildren(panels[id] || (panels[id] = h('div', { class: 'rp-groups' }, tabs.find(t => t.id === id).build())));
      refresh();
    }
    for (const t of tabs) {
      tabEls[t.id] = h('button', { class: 'rp-tab', role: 'tab', text: t.label,
        onclick: () => { if (root.classList.contains('rp-collapsed')) root.classList.add('rp-peek'); select(t.id); },
        ondblclick: () => toggleCollapse() });
      tabbar.appendChild(tabEls[t.id]);
    }
    function toggleCollapse() {
      root.classList.remove('rp-peek');
      const c = root.classList.toggle('rp-collapsed');
      collapseBtn.replaceChildren(icon(c ? 'chevron-down' : 'chevron-up'));
      try { browser.storage.local.set({ collapsed: c }); } catch (_) {}
    }
    const collapseBtn = h('button', { class: 'rp-qb', title: 'Thu gọn/mở rộng ribbon (nhấp đúp vào tab)', onclick: toggleCollapse },
      icon(settings.collapsed ? 'chevron-down' : 'chevron-up'));
    const undoBtn = h('button', { class: 'rp-qb', title: 'Hoàn tác (Ctrl+Z)', onclick: () => exec('Undo') }, icon('undo-2'));
    const redoBtn = h('button', { class: 'rp-qb', title: 'Làm lại (Ctrl+Y)', onclick: () => exec('Redo') }, icon('redo-2'));
    states.push({ el: undoBtn, enabled: () => ed.undoManager.hasUndo() });
    states.push({ el: redoBtn, enabled: () => ed.undoManager.hasRedo() });
    tabbar.append(
      h('div', { class: 'rp-spacer' }),
      h('div', { class: 'rp-qat' },
        undoBtn, redoBtn,
        h('button', { class: 'rp-qb', title: 'Lưu nháp (Ctrl+S)', onclick: () => composeCmd('saveDraft', 'Đã lưu nháp.') }, icon('save')),
        h('button', { class: 'rp-native', title: 'Trở về trình soạn gốc của Betterbird (tắt TinyMCE cho thư này)', onclick: toNative },
          icon('log-out'), h('span', { text: 'Trình soạn gốc' })),
        h('span', { class: 'rp-vsep' }),
        h('button', { class: 'rp-send', title: 'Gửi (Ctrl+Enter)', onclick: () => composeCmd('send') }, icon('send-horizontal'), h('span', { text: 'Gửi' })),
        collapseBtn));
    root.append(tabbar, panel);
    shadow.appendChild(root);

    // Giữ vùng chọn trong trình soạn khi bấm ribbon.
    // Trong lúc bấm ribbon: "đóng băng" vùng chọn đã ghi nhớ, để thao tác bấm không làm mất nó.
    shadow.addEventListener('mousedown', () => { ribbonBusy = true; }, true);
    shadow.addEventListener('click', () => { setTimeout(() => { ribbonBusy = false; captureSel(); }, 0); }, true);
    shadow.addEventListener('mousedown', e => {
      const t = e.composedPath ? e.composedPath()[0] : e.target;
      if (!(t && t.closest && t.closest('input, select, textarea'))) e.preventDefault();
      if (popup && !(t && t.closest && (t.closest('.rp-pop') || t.closest('[aria-expanded="true"]')))) closePopup();
    });
    doc.addEventListener('mousedown', e => {
      if (!e.composedPath().includes(host())) ribbonBusy = false;
      if (popup && !e.composedPath().includes(popup) && !e.composedPath().includes(host())) closePopup();
      if (root.classList.contains('rp-peek') && !e.composedPath().includes(host())) root.classList.remove('rp-peek');
    }, true);
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && popup) { closePopup(); e.stopPropagation(); } }, true);
    ed.on('keydown', e => {
      if (e.ctrlKey && !e.altKey && (e.key === ']' || e.key === '[')) { e.preventDefault(); stepSize(e.key === ']' ? 1 : -1); }
    });
    function host() { return shadow.host; }

    // ── Menu chuột phải ───────────────────────────────────────────────────
    function openAt(x, y, content) {
      closePopup();
      popup = h('div', { class: 'rp-pop', role: 'menu' }, content);
      shadow.appendChild(popup);
      const vw = doc.documentElement.clientWidth, vh = doc.documentElement.clientHeight;
      const pw = popup.offsetWidth, ph = popup.offsetHeight;
      popup.style.left = Math.max(4, Math.min(x, vw - pw - 4)) + 'px';
      popup.style.top = Math.max(4, y + ph > vh - 4 ? y - ph : y) + 'px';
    }
    function caretAt(x, y) {
      const d = ed.getDoc();
      let r = null;
      if (d.caretPositionFromPoint) {
        const p = d.caretPositionFromPoint(x, y);
        if (p) { r = d.createRange(); r.setStart(p.offsetNode, p.offset); r.collapse(true); }
      } else if (d.caretRangeFromPoint) r = d.caretRangeFromPoint(x, y);
      if (r && ed.getBody().contains(r.startContainer)) ed.selection.setRng(r);
    }
    function inSelection(x, y) {
      if (ed.selection.isCollapsed()) return false;
      return Array.from(ed.selection.getRng().getClientRects())
        .some(b => x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2);
    }
    function contextItems(target) {
      const hasSel = !ed.selection.isCollapsed();
      const link = ed.dom.getParent(target, 'a[href]');
      const img = target && target.nodeName === 'IMG' ? target : null;
      const cell = ed.dom.getParent(target, 'td,th');
      const items = [
        { label: 'Cắt', icon: 'scissors', kbd: 'Ctrl+X', disabled: !hasSel, run: () => clip('cut') },
        { label: 'Sao chép', icon: 'copy', kbd: 'Ctrl+C', disabled: !hasSel, run: () => clip('copy') },
        { label: 'Dán', icon: 'clipboard-paste', kbd: 'Ctrl+V', run: () => paste(false) },
        { label: 'Dán văn bản thuần', icon: 'type', kbd: 'Ctrl+Shift+V', run: () => paste(true) },
        '-'
      ];
      if (link) {
        items.push(
          { label: 'Mở liên kết', icon: 'external-link', disabled: !/^(https?|mailto):/i.test(link.href),
            run: () => rpc('openUrl', { url: link.href }).catch(e => ed.notificationManager.open({ text: e.message, type: 'error', timeout: 3000 })) },
          { label: 'Sửa liên kết…', icon: 'link', kbd: 'Ctrl+K', run: () => exec('mceLink', null, true) },
          { label: 'Bỏ liên kết', icon: 'unlink', run: () => exec('unlink') });
      } else {
        items.push({ label: 'Liên kết…', icon: 'link', kbd: 'Ctrl+K', run: () => exec('mceLink', null, true) });
      }
      if (img) {
        items.push({ label: 'Thuộc tính ảnh…', icon: 'image', run: () => exec('mceImage', null, true) },
          { label: 'Kích thước gốc', icon: 'image', run: () => {
            restore();
            ed.undoManager.transact(() => {
              ed.dom.setAttribs(img, { width: null, height: null });
              ed.dom.setStyles(img, { width: null, height: 'auto', 'max-width': '100%' });
            });
            ed.nodeChanged();
          } });
      }
      if (cell) {
        items.push('-', { header: 'Bảng' },
          { label: 'Chèn hàng phía trên', icon: 'between-horizontal-start', run: () => exec('mceTableInsertRowBefore') },
          { label: 'Chèn hàng phía dưới', icon: 'between-horizontal-end', run: () => exec('mceTableInsertRowAfter') },
          { label: 'Chèn cột bên trái', icon: 'between-vertical-start', run: () => exec('mceTableInsertColBefore') },
          { label: 'Chèn cột bên phải', icon: 'between-vertical-end', run: () => exec('mceTableInsertColAfter') },
          { label: 'Gộp ô', icon: 'table-cells-merge', run: () => exec('mceTableMergeCells') },
          { label: 'Tách ô', icon: 'table-cells-split', run: () => exec('mceTableSplitCells') },
          { label: 'Xóa hàng', icon: 'rows-3', run: () => exec('mceTableDeleteRow') },
          { label: 'Xóa cột', icon: 'columns-3', run: () => exec('mceTableDeleteCol') },
          { label: 'Xóa bảng', icon: 'trash', run: () => exec('mceTableDelete') },
          { label: 'Thuộc tính bảng…', icon: 'table-properties', run: () => exec('mceTableProps', null, true) });
      }
      items.push('-',
        { label: 'Đậm', icon: 'bold', kbd: 'Ctrl+B', checked: q('Bold'), run: () => exec('Bold') },
        { label: 'Nghiêng', icon: 'italic', kbd: 'Ctrl+I', checked: q('Italic'), run: () => exec('Italic') },
        { label: 'Gạch chân', icon: 'underline', kbd: 'Ctrl+U', checked: q('Underline'), run: () => exec('Underline') },
        { label: 'Xóa định dạng', icon: 'remove-formatting', run: () => exec('RemoveFormat') },
        '-',
        { label: 'Dấu đầu dòng', icon: 'list', checked: !!listType('UL'), run: () => exec('InsertUnorderedList') },
        { label: 'Đánh số', icon: 'list-ordered', checked: !!listType('OL'), run: () => exec('InsertOrderedList') },
        { label: 'Giảm thụt lề', icon: 'list-indent-decrease', run: () => exec('Outdent') },
        { label: 'Tăng thụt lề', icon: 'list-indent-increase', run: () => exec('Indent') },
        { label: 'Trích dẫn', icon: 'quote', checked: ed.formatter.match('blockquote'), run: () => exec('mceBlockQuote') },
        '-',
        { label: 'Chọn tất cả', icon: 'text-select', kbd: 'Ctrl+A', run: () => exec('SelectAll') },
        { header: 'Shift + chuột phải: menu gốc (gợi ý chính tả)' });
      return menu(items);
    }
    ed.on('contextmenu', e => {
      if (e.shiftKey) return;            // Shift: để menu gốc của Betterbird (gợi ý chính tả…)
      e.preventDefault();
      e.stopImmediatePropagation && e.stopImmediatePropagation();
      const cells = selCells(), tc = ed.dom.getParent(e.target, 'td,th');
      if (!(cells.length && cells.includes(tc)) && !inSelection(e.clientX, e.clientY)) caretAt(e.clientX, e.clientY);
      captureSel();
      openAt(e.clientX, e.clientY, contextItems(e.target));
    });

    // ── Thước kẻ: kéo các mốc để căn lề đoạn văn (như Outlook) ────────────
    const PX_CM = 96 / 2.54, STEP = PX_CM / 4;
    const ruler = h('div', { class: 'rp-ruler', 'aria-label': 'Thước kẻ' });
    const rTrack = h('div', { class: 'rp-rtrack' });
    const rTicks = h('div', { class: 'rp-rticks' });
    const mk = (cls, title) => h('div', { class: 'rp-rm ' + cls, title });
    const mkFirst = mk('rp-rm-first', 'Thụt lề dòng đầu');
    const mkHang = mk('rp-rm-hang', 'Thụt lề treo');
    const mkLeft = mk('rp-rm-left', 'Thụt lề trái');
    const mkRight = mk('rp-rm-right', 'Thụt lề phải');
    const guide = h('div', { class: 'rp-rguide' });
    rTrack.append(rTicks, mkFirst, mkHang, mkLeft, mkRight);
    ruler.append(rTrack);
    shadow.append(ruler, guide);
    let rulerVisible = !!settings.ruler, tickWidth = -1;
    ruler.hidden = !rulerVisible;
    guide.hidden = true;
    function rulerOn() { return rulerVisible; }
    function toggleRuler() {
      rulerVisible = !rulerVisible;
      ruler.hidden = !rulerVisible;
      try { browser.storage.local.set({ ruler: rulerVisible }); } catch (_) {}
      layoutRuler();
      refresh();
    }
    function area() {
      const el = ctx.contentEl, r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
      return { left: r.left + el.clientLeft + pl, width: Math.max(0, el.clientWidth - pl - pr) };
    }
    function curBlockEl() {
      const b = blocks()[0] || ed.dom.getParent(ed.selection.getNode(), ed.dom.isBlock);
      return b && b !== ed.getBody() && ed.getBody().contains(b) ? b : null;
    }
    function blockMetrics(b, a) {
      const r = b.getBoundingClientRect(), cs = ed.getWin().getComputedStyle(b);
      const left = r.left + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0) - a.left;
      const right = r.right - (parseFloat(cs.borderRightWidth) || 0) - (parseFloat(cs.paddingRight) || 0) - a.left;
      return { left, right, first: left + (parseFloat(cs.textIndent) || 0) };
    }
    function layoutRuler() {
      if (!rulerVisible) return;
      const a = area(), hr = host().getBoundingClientRect();
      rTrack.style.left = (a.left - hr.left) + 'px';
      rTrack.style.width = a.width + 'px';
      if (Math.round(a.width) !== tickWidth) {
        tickWidth = Math.round(a.width);
        const kids = [];
        for (let i = 1; i * STEP < a.width; i++) {
          const x = (i * STEP).toFixed(1) + 'px';
          if (i % 4 === 0) kids.push(h('span', { class: 'rp-rnum', style: 'left:' + x, text: String(i / 4) }));
          else kids.push(h('span', { class: 'rp-rtick' + (i % 2 === 0 ? ' rp-half' : ''), style: 'left:' + x }));
        }
        rTicks.replaceChildren(...kids);
      }
      const b = curBlockEl();
      const m = b ? blockMetrics(b, a) : { left: 0, right: a.width, first: 0 };
      mkFirst.style.left = m.first + 'px';
      mkHang.style.left = m.left + 'px';
      mkLeft.style.left = m.left + 'px';
      mkRight.style.left = m.right + 'px';
    }
    const pt = px => Math.round(px * 0.75 * 10) / 10;   // px -> pt (thư HTML dùng pt cho đẹp)
    function dragMarker(kind, e) {
      if (e.button !== 0) return;
      e.preventDefault();
      restore();
      let targets = blocks();
      if (!targets.length) { const b = curBlockEl(); if (b) targets = [b]; }
      if (!targets.length) return;
      const win = ed.getWin();
      const base = targets.map(b => {
        const cs = win.getComputedStyle(b);
        return { b, ml: parseFloat(cs.marginLeft) || 0, mr: parseFloat(cs.marginRight) || 0, ti: parseFloat(cs.textIndent) || 0 };
      });
      const x0 = e.clientX;
      const markerEl = { first: mkFirst, hang: mkHang, left: mkLeft, right: mkRight }[kind];
      const startX = markerEl.getBoundingClientRect().left + markerEl.offsetWidth / 2;
      const rr = ruler.getBoundingClientRect();
      guide.style.top = rr.bottom + 'px';
      guide.hidden = false;
      ed.undoManager.add();
      const apply = ev => {
        let d = ev.clientX - x0;
        if (!ev.altKey) d = Math.round(d / STEP) * STEP;     // bước 0,25 cm; giữ Alt để kéo tự do
        for (const o of base) {
          let ml = o.ml, mr = o.mr, ti = o.ti;
          if (kind === 'first') ti = o.ti + d;
          else if (kind === 'hang') { ml = o.ml + d; ti = o.ti - d; }
          else if (kind === 'left') ml = o.ml + d;
          else mr = o.mr - d;
          ml = Math.max(0, ml); mr = Math.max(0, mr);
          if (ml + ti < 0) ti = -ml;
          ed.dom.setStyle(o.b, 'margin-left', ml ? pt(ml) + 'pt' : null);
          ed.dom.setStyle(o.b, 'margin-right', mr ? pt(mr) + 'pt' : null);
          ed.dom.setStyle(o.b, 'text-indent', ti ? pt(ti) + 'pt' : null);
        }
        guide.style.left = (startX + d) + 'px';
        layoutRuler();
      };
      const move = ev => { ev.preventDefault(); apply(ev); };
      const up = ev => {
        doc.removeEventListener('mousemove', move, true);
        doc.removeEventListener('mouseup', up, true);
        apply(ev);
        guide.hidden = true;
        ed.undoManager.add();
        ed.setDirty(true);
        ed.dispatch('change');
        ed.nodeChanged();
      };
      doc.addEventListener('mousemove', move, true);
      doc.addEventListener('mouseup', up, true);
    }
    mkFirst.addEventListener('mousedown', e => dragMarker('first', e));
    mkHang.addEventListener('mousedown', e => dragMarker('hang', e));
    mkLeft.addEventListener('mousedown', e => dragMarker('left', e));
    mkRight.addEventListener('mousedown', e => dragMarker('right', e));
    ed.on('NodeChange SelectionChange keyup SetContent Undo Redo', () => { if (rulerVisible) layoutRuler(); });
    try { new ResizeObserver(() => layoutRuler()).observe(ctx.contentEl); } catch (_) {}
    window.addEventListener('resize', () => layoutRuler());
    setTimeout(layoutRuler, 0);

    // ── Kéo thả để đổi kích thước ảnh (8 tay nắm, như Outlook) ─────────────
    // Góc: giữ tỷ lệ (giữ Shift để kéo tự do). Cạnh: chỉ đổi một chiều.
    const imgLabel = h('div', { class: 'rp-imglabel' });
    const imgBox = h('div', { class: 'rp-imgbox' },
      ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(d => h('div', { class: 'rp-ih rp-ih-' + d, 'data-dir': d })), imgLabel);
    imgBox.hidden = true;
    shadow.appendChild(imgBox);
    let selImg = null, imgDragging = false;
    function currentImg() {
      try {
        const n = ed.selection.getNode();
        return n && n.nodeName === 'IMG' && !n.hasAttribute('data-mce-object') && ed.getBody().contains(n) ? n : null;
      } catch (_) { return null; }
    }
    function placeImgBox() {
      if (!selImg || !ed.getBody().contains(selImg)) { imgBox.hidden = true; selImg = null; return; }
      const r = selImg.getBoundingClientRect(), c = ctx.contentEl.getBoundingClientRect();
      imgBox.hidden = !(r.bottom > c.top && r.top < c.bottom);   // ảnh cuộn khỏi vùng soạn -> ẩn
      imgBox.style.left = r.left + 'px';
      imgBox.style.top = r.top + 'px';
      imgBox.style.width = r.width + 'px';
      imgBox.style.height = r.height + 'px';
      imgLabel.textContent = Math.round(r.width) + ' × ' + Math.round(r.height);
    }
    function updateImgBox() { if (imgDragging) return; selImg = currentImg(); placeImgBox(); }
    imgBox.addEventListener('mousedown', e => {
      const dir = e.target.dataset && e.target.dataset.dir;
      if (!dir || e.button !== 0 || !selImg) return;
      e.preventDefault();
      e.stopPropagation();
      const img = selImg, r0 = img.getBoundingClientRect();
      const w0 = r0.width || 1, h0 = r0.height || 1, x0 = e.clientX, y0 = e.clientY;
      const sx = dir.includes('e') ? 1 : dir.includes('w') ? -1 : 0;
      const sy = dir.includes('s') ? 1 : dir.includes('n') ? -1 : 0;
      const corner = !!(sx && sy);
      const maxW = Math.max(32, area().width);
      const clamp = (v, hi) => Math.min(Math.max(16, v), hi);
      imgDragging = true;
      ed.undoManager.add();
      const apply = ev => {
        let w = w0, hh = h0;
        if (corner && !ev.shiftKey) { w = clamp(w0 + sx * (ev.clientX - x0), maxW); hh = w * h0 / w0; }
        else { if (sx) w = clamp(w0 + sx * (ev.clientX - x0), maxW); if (sy) hh = clamp(h0 + sy * (ev.clientY - y0), 1e5); }
        w = Math.round(w); hh = Math.round(hh);
        ed.dom.setAttribs(img, { width: w, height: hh });
        ed.dom.setStyles(img, { width: w + 'px', height: hh + 'px' });
        placeImgBox();
      };
      const move = ev => { ev.preventDefault(); apply(ev); };
      const up = ev => {
        doc.removeEventListener('mousemove', move, true);
        doc.removeEventListener('mouseup', up, true);
        apply(ev);
        imgDragging = false;
        ribbonBusy = false;
        try { ed.selection.select(img); } catch (_) {}
        ed.undoManager.add();
        ed.setDirty(true);
        ed.dispatch('change');
        ed.nodeChanged();
      };
      doc.addEventListener('mousemove', move, true);
      doc.addEventListener('mouseup', up, true);
    });
    ed.on('NodeChange SelectionChange keyup SetContent Undo Redo', updateImgBox);
    ctx.contentEl.addEventListener('scroll', () => { if (selImg) placeImgBox(); }, { passive: true });
    ed.getBody().addEventListener('load', () => { if (selImg) placeImgBox(); }, true);
    try { new ResizeObserver(() => { if (selImg) placeImgBox(); }).observe(ctx.contentEl); } catch (_) {}
    window.addEventListener('resize', () => { if (selImg) placeImgBox(); });

    // ── Kéo viền bảng để đổi độ rộng cột / chiều cao hàng (như Outlook) ──
    // Viền giữa hai cột: đổi hai cột kề nhau, bảng giữ nguyên độ rộng. Viền phải cùng: đổi độ rộng bảng.
    // Viền dưới một hàng: đổi chiều cao hàng đó. Độ rộng ghi bằng px trên ô và bảng (Outlook đọc được).
    const TBL_HIT = 4, TBL_MIN = 12;
    let tblHover = null, tblDragging = false;
    function tblGrid(table) {
      const rows = Array.from(table.rows).filter(r => r.closest('table') === table);
      const occ = [], cells = [];
      rows.forEach((tr, ri) => {
        occ[ri] = occ[ri] || [];
        let ci = 0;
        for (const td of Array.from(tr.cells)) {
          while (occ[ri][ci]) ci++;
          const cs = Math.max(1, td.colSpan || 1), rs = Math.max(1, td.rowSpan || 1);
          cells.push({ td, r: ri, c: ci, cs, rs });
          for (let y = 0; y < rs; y++) for (let x = 0; x < cs; x++) { (occ[ri + y] = occ[ri + y] || [])[ci + x] = td; }
          ci += cs;
        }
      });
      const nCols = Math.max(0, ...occ.map(r => r.length));
      const colRight = new Array(nCols).fill(null);
      let left = Infinity;
      for (const k of cells) {
        const b = k.td.getBoundingClientRect();
        if (k.c === 0) left = Math.min(left, b.left);
        const end = k.c + k.cs - 1;
        if (k.cs === 1 || colRight[end] == null) colRight[end] = k.cs === 1 ? b.right : (colRight[end] ?? b.right);
      }
      // Cột không có ô nào kết thúc tại đó (chỉ gặp trong ô gộp): chia đều
      for (let i = 0; i < nCols; i++) if (colRight[i] == null) {
        let j = i; while (j < nCols && colRight[j] == null) j++;
        const a = i ? colRight[i - 1] : left, z = j < nCols ? colRight[j] : table.getBoundingClientRect().right;
        for (let k = i; k < j; k++) colRight[k] = a + (z - a) * (k - i + 1) / (j - i + 1);
      }
      const rowTop = rows.map(r => r.getBoundingClientRect().top), rowBottom = rows.map(r => r.getBoundingClientRect().bottom);
      return { table, rows, cells, nCols, left, colRight, rowTop, rowBottom };
    }
    function tblHit(e, down) {
      if (tblDragging || painter.on || imgDragging || (!down && e.buttons)) return null;
      const d = ed.getDoc(), body = ed.getBody();
      const pick = el => { const t = el && el.closest && el.closest('table'); return t && body.contains(t) && t.isContentEditable !== false ? t : null; };
      const table = pick(e.target) || pick(d.elementFromPoint(e.clientX - TBL_HIT, e.clientY)) || pick(d.elementFromPoint(e.clientX, e.clientY - TBL_HIT));
      if (!table) return null;
      const tb = table.getBoundingClientRect(), x = e.clientX, y = e.clientY;
      if (x < tb.left - TBL_HIT || x > tb.right + TBL_HIT || y < tb.top - TBL_HIT || y > tb.bottom + TBL_HIT) return null;
      const g = tblGrid(table);
      if (y >= tb.top && y <= tb.bottom) {
        for (let i = 0; i < g.nCols; i++) if (Math.abs(x - g.colRight[i]) <= TBL_HIT) return { kind: 'col', idx: i, g };
      }
      if (x >= tb.left && x <= tb.right) {
        for (let i = 0; i < g.rows.length; i++) if (Math.abs(y - g.rowBottom[i]) <= TBL_HIT) return { kind: 'row', idx: i, g };
      }
      return null;
    }
    function tblCursor(kind) {
      const de = ed.getDoc().documentElement;
      de.classList.toggle('rp-col-resize', kind === 'col');
      de.classList.toggle('rp-row-resize', kind === 'row');
    }
    ed.getDoc().addEventListener('mousemove', e => {
      if (tblDragging) return;
      tblHover = tblHit(e);
      tblCursor(tblHover && tblHover.kind);
    }, { passive: true });
    ed.getDoc().addEventListener('mouseleave', () => { if (!tblDragging) { tblHover = null; tblCursor(null); } });
    ed.getDoc().addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      const hit = tblHit(e, true);
      if (!hit) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      const g = tblGrid(hit.g.table), table = g.table, win = ed.getWin();
      const ext = el => {   // phần đệm + viền: chênh lệch giữa khung ô và độ rộng/cao nội dung
        const cs = win.getComputedStyle(el), b = el.getBoundingClientRect();
        return { w: b.width - (parseFloat(cs.width) || 0), h: b.height - (parseFloat(cs.height) || 0) };
      };
      const extOf = new Map(g.cells.map(k => [k.td, ext(k.td)]));
      const tblExt = ext(table);
      const x0 = e.clientX, y0 = e.clientY;
      const colW = g.colRight.map((r, i) => r - (i ? g.colRight[i - 1] : g.left));
      const tblW = table.getBoundingClientRect().width;
      const maxTblW = Math.max(tblW, area().width || tblW);
      const rowH = g.rows.map((r, i) => g.rowBottom[i] - g.rowTop[i]);
      const cols = Array.from(table.querySelectorAll(':scope > colgroup > col, :scope > col'));
      tblDragging = true;
      ed.getDoc().documentElement.classList.add('rp-tbl-dragging');
      ed.undoManager.add();
      const px = v => Math.max(0, Math.round(v)) + 'px';
      const applyCols = w => {
        const total = w.reduce((a, b) => a + b, 0) + (tblW - colW.reduce((a, b) => a + b, 0));
        ed.dom.setStyle(table, 'width', px(total - tblExt.w));
        table.removeAttribute('width');
        if (cols.length === g.nCols) cols.forEach((c, i) => { ed.dom.setStyle(c, 'width', px(w[i])); c.removeAttribute('width'); });
        for (const k of g.cells) {
          let s = 0; for (let i = k.c; i < k.c + k.cs && i < w.length; i++) s += w[i];
          ed.dom.setStyle(k.td, 'width', px(s - extOf.get(k.td).w));
          k.td.removeAttribute('width');
        }
      };
      const applyRow = (ri, hgt) => {
        const tr = g.rows[ri];
        ed.dom.setStyle(tr, 'height', px(hgt));
        tr.removeAttribute('height');
        for (const k of g.cells) if (k.r === ri && k.rs === 1) {
          ed.dom.setStyle(k.td, 'height', px(hgt - extOf.get(k.td).h));
          k.td.removeAttribute('height');
        }
      };
      const apply = ev => {
        if (hit.kind === 'col') {
          const i = hit.idx, w = colW.slice();
          let d = ev.clientX - x0;
          if (i < g.nCols - 1) {
            d = Math.max(TBL_MIN - colW[i], Math.min(d, colW[i + 1] - TBL_MIN));
            w[i] += d; w[i + 1] -= d;
          } else {
            d = Math.max(TBL_MIN - colW[i], Math.min(d, maxTblW - tblW));
            w[i] += d;
          }
          applyCols(w);
        } else {
          applyRow(hit.idx, Math.max(TBL_MIN, rowH[hit.idx] + ev.clientY - y0));
        }
      };
      const move = ev => { ev.preventDefault(); apply(ev); };
      const up = ev => {
        doc.removeEventListener('mousemove', move, true);
        doc.removeEventListener('mouseup', up, true);
        apply(ev);
        tblDragging = false;
        ed.getDoc().documentElement.classList.remove('rp-tbl-dragging');
        tblHover = tblHit(ev); tblCursor(tblHover && tblHover.kind);
        ed.undoManager.add();
        ed.setDirty(true);
        ed.dispatch('change');
        ed.nodeChanged();
      };
      doc.addEventListener('mousemove', move, true);
      doc.addEventListener('mouseup', up, true);
    }, true);

    // ── cập nhật trạng thái ──────────────────────────────────────────────
    let raf = 0;
    function refresh() {
      if (raf) return;
      raf = setTimeout(() => {
        raf = 0;
        for (const s of states) {
          if (!s.el.isConnected) continue;
          try {
            if (s.active) s.el.setAttribute('aria-pressed', s.active() ? 'true' : 'false');
            if (s.enabled) s.el.disabled = !s.enabled();
            if (s.text) s.el.textContent = s.text();
          } catch (_) {}
        }
      }, 16);
    }
    ed.on('NodeChange SelectionChange Undo Redo AddUndo input', refresh);

    select(tabs.some(t => t.id === settings.startTab) ? settings.startTab : 'home');
    return { refresh, select };
  }

  return { create };
})();
