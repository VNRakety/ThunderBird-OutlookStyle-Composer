/**
 * RibbonPen – inject.js (compose script)
 * Chạy trong thế giới cô lập của content script trên tài liệu soạn thư.
 *  1. Kiểm tra chế độ HTML, dọn UI còn sót từ bản nháp cũ.
 *  2. Bọc nội dung thư vào #rp-content, tạo ribbon trong Shadow DOM (#rp-ribbon-host).
 *  3. Nạp TinyMCE (fetch + indirect eval – trang about:blank?compose chặn <script src>).
 *  4. Kết nối ribbon <-> TinyMCE, và background (gửi/lưu/đính kèm/onBeforeSend).
 * Ý tưởng nạp TinyMCE theo Thunderpen; giao diện ribbon theo ThunderbirdComposeBar.
 */
'use strict';

(async function RibbonPenMain() {
  if (window.__rpStarted) return;
  window.__rpStarted = true;

  const BASE = browser.runtime.getURL('tinymce');
  const UI_SEL = '#rp-ribbon-host, [data-rp-ui], #_rp_loading, .tox, .tox-tinymce, ' +
                 '.tox-tinymce-inline, .tox-tinymce-aux, .tox-silver-sink, #kc-toolbar, [data-kc-ui]';
  const DEFAULTS = { lang: 'vi', quickbars: true, collapsed: false, startTab: 'home',
                     fontFamily: '', fontSize: '', hideNativeToolbar: true, ruler: false };

  // ── Kết nối background (RPC) ─────────────────────────────────────────────
  const port = browser.runtime.connect({ name: 'ribbonpen' });
  const pending = new Map();
  const handlers = {};
  let seq = 0;
  port.onMessage.addListener(m => {
    if (m.action === 'rpcResult') {
      const p = pending.get(m.id);
      if (!p) return;
      pending.delete(m.id);
      m.error ? p.reject(new Error(m.error)) : p.resolve(m.result);
    } else if (handlers[m.action]) {
      handlers[m.action](m);
    }
  });
  const rpc = (cmd, args = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    port.postMessage({ action: 'rpc', id, cmd, args });
  });

  const T0 = performance.now();
  const marks = window.__rpMarks = [];
  const mark = label => {
    const ms = Math.round(performance.now() - T0);
    marks.push([label, ms, Math.round(performance.now())]);
    console.info('[RibbonPen] ' + label + ': ' + ms + ' ms');
  };

  // Tải trước CSS của ribbon trong lúc chờ các bước khác.
  const cssPromise = fetch(browser.runtime.getURL('compose/ribbon.css')).then(r => r.text()).catch(() => '');

  // Chạy song song: chi tiết thư, cài đặt, và chờ Thunderbird chèn xong trích dẫn/chữ ký.
  const detailsP = rpc('getDetails').catch(e => { console.warn('[RibbonPen] getDetails:', e); return {}; });
  const settingsP = browser.storage.local.get(DEFAULTS)
    .then(s => Object.assign({}, DEFAULTS, s)).catch(() => Object.assign({}, DEFAULTS));
  const stableP = new Promise(resolve => {
    // Body "yên" 200 ms là đủ; tối đa 1,5 s. Chỉ theo dõi childList (không characterData) cho nhẹ.
    let t = setTimeout(done, 200);
    const max = setTimeout(done, 1500);
    const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(done, 200); });
    function done() { mo.disconnect(); clearTimeout(t); clearTimeout(max); resolve(); }
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  });

  const details = await detailsP;
  if (details.isPlainText) {
    console.info('[RibbonPen] Thư văn bản thuần – không kích hoạt TinyMCE.');
    return;
  }
  const [settings] = await Promise.all([settingsP, stableP]);
  mark('sẵn sàng dựng khung');
  if (!document.body) return;

  const loading = document.createElement('div');
  loading.id = '_rp_loading';
  loading.contentEditable = 'false';
  loading.textContent = 'RibbonPen: đang nạp trình soạn thảo…';
  document.documentElement.appendChild(loading);

  // ── Dọn dẹp bản nháp cũ ──────────────────────────────────────────────────
  document.querySelectorAll(UI_SEL).forEach(n => { if (n !== loading) n.remove(); });
  document.querySelectorAll('#rp-content, #kc-content').forEach(el => {
    const parent = el.parentNode;
    while (el.firstChild) parent.insertBefore(el.firstChild, el);
    el.remove();
  });
  document.querySelectorAll('[data-mce-bogus="all"]').forEach(n => n.remove());
  if (document.body.getAttribute('contenteditable') === 'false') document.body.removeAttribute('contenteditable');

  // ── Dựng khung: ribbon (shadow) + vùng soạn ─────────────────────────────
  const contentEl = document.createElement('div');
  contentEl.id = 'rp-content';
  Array.from(document.body.childNodes).forEach(n => contentEl.appendChild(n));
  const meaningful = Array.from(contentEl.childNodes).some(n =>
    n.nodeType === 1 || (n.nodeType === 3 && n.nodeValue.trim() !== ''));
  if (!meaningful) contentEl.innerHTML = '<div><br></div>';

  // Phông/cỡ chữ mặc định (Cài đặt). Dấu " trong tên phông đổi thành ' để nằm gọn trong style="".
  const defFont = String(settings.fontFamily || '').replace(/"/g, "'");
  const defSize = parseFloat(settings.fontSize) > 0 ? parseFloat(settings.fontSize) + 'pt' : '';
  if (defFont) contentEl.style.fontFamily = defFont;
  if (defSize) contentEl.style.fontSize = defSize;
  const defStyle = (defFont ? 'font-family: ' + defFont + ';' : '') + (defSize ? ' font-size: ' + defSize + ';' : '');

  const host = document.createElement('div');
  host.id = 'rp-ribbon-host';
  host.setAttribute('data-rp-ui', '1');
  host.contentEditable = 'false';
  const shadow = host.attachShadow({ mode: 'open' });

  document.body.appendChild(host);
  document.body.appendChild(contentEl);
  document.documentElement.setAttribute('data-rp-active', '');
  document.body.contentEditable = 'false';

  // Ribbon bị xóa (vd. Ctrl+A, Delete) -> gắn lại.
  let sending = false;
  const guardObserver = new MutationObserver(() => {
    if (sending) return;
    if (!document.body.contains(host)) document.body.insertBefore(host, document.body.firstChild);
    if (!document.body.contains(contentEl)) document.body.appendChild(contentEl);
  });
  guardObserver.observe(document.body, { childList: true });

  const deleteGuard = e => {
    if (e.key !== 'Backspace' && e.key !== 'Delete') return;
    const sel = document.getSelection();
    if (!sel || !sel.rangeCount) return;
    if (!contentEl.contains(sel.getRangeAt(0).startContainer)) { e.preventDefault(); e.stopPropagation(); }
  };
  document.addEventListener('keydown', deleteGuard, true);

  if (document.compatMode !== 'CSS1Compat') {
    try { Object.defineProperty(document, 'compatMode', { configurable: true, get: () => 'CSS1Compat' }); } catch (_) {}
  }

  // ── Nạp TinyMCE ──────────────────────────────────────────────────────────
  let tmce;
  try {
    // Bình thường chạy bundle đã biên dịch sẵn (compose/tinymce.bundle.js); fetch+eval chỉ là dự phòng.
    // Luôn chạy TinyMCE ở thời điểm này để nó gắn với đúng "document" hiện tại.
    if (typeof RP_TINYMCE_LOADER === 'function') {
      try { RP_TINYMCE_LOADER(); } catch (e) { console.warn('[RibbonPen] bundle lỗi, chuyển sang nạp từng file:', e); }
    }
    tmce = (typeof tinymce !== 'undefined') ? tinymce : window.tinymce;
    if (tmce && tmce.DOM && tmce.DOM.doc && tmce.DOM.doc !== document) {
      console.warn('[RibbonPen] TinyMCE gắn với tài liệu cũ – nạp lại.');
      tmce = null;
    }
    if (!tmce) {
      const resp = await fetch(BASE + '/tinymce.min.js');
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      (0, eval)(await resp.text());
      tmce = (typeof tinymce !== 'undefined') ? tinymce : window.tinymce;
    }
    if (!tmce) throw new Error('tinymce chưa được định nghĩa');
    if (tmce.ScriptLoader && tmce.ScriptLoader.loadScript) {
      tmce.ScriptLoader.loadScript = url => fetch(url)
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url); return r.text(); })
        .then(code => { (0, eval)(code); });
    }
  } catch (e) {
    console.error('[RibbonPen] Không nạp được TinyMCE:', e);
    bail('không nạp được TinyMCE – ' + e.message);
    return;
  }

  // Trả lại trình soạn gốc nguyên vẹn khi RibbonPen không khởi động được.
  function bail(msg) {
    loading.textContent = 'RibbonPen: ' + msg + ' – đã chuyển về trình soạn gốc.';
    loading.className = 'rp-error';
    sending = true;
    guardObserver.disconnect();
    document.removeEventListener('keydown', deleteGuard, true);
    try { const ed = tmce && tmce.get && tmce.get('rp-content'); if (ed) ed.remove(); } catch (_) {}
    document.querySelectorAll(UI_SEL).forEach(n => { if (n !== loading) n.remove(); });
    if (contentEl.parentNode) {
      const parent = contentEl.parentNode;
      while (contentEl.firstChild) parent.insertBefore(contentEl.firstChild, contentEl);
      contentEl.remove();
    }
    document.documentElement.removeAttribute('data-rp-active');
    if (document.body) document.body.removeAttribute('contenteditable');
    rpc('nativeToolbar', { hidden: false }).catch(() => {}).then(() => { try { port.disconnect(); } catch (_) {} });
    setTimeout(() => loading.remove(), 6000);
  }

  mark('TinyMCE sẵn sàng');
  const lang = settings.lang === 'vi' ? 'vi' : 'en';
  const dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

  const toDataUrl = blob => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

  const cleanHtml = ed => {
    const doc = new DOMParser().parseFromString('<div id="rp-root">' + ed.getContent() + '</div>', 'text/html');
    const root = doc.getElementById('rp-root');
    if (!root) return ed.getContent();
    root.querySelectorAll(UI_SEL).forEach(n => n.remove());
    root.querySelectorAll('[contenteditable]').forEach(n => n.removeAttribute('contenteditable'));
    // Trích dẫn tạo bằng ribbon: ghi viền trái vào style để người nhận cũng thấy.
    root.querySelectorAll('blockquote:not([type="cite"])').forEach(n => {
      if (!/border-left/i.test(n.getAttribute('style') || '')) {
        n.setAttribute('style', 'margin: 0.4em 0 0.4em 4px; padding: 0 0 0 12px; border-left: 3px solid #c3cad4; color: #4a5260;' +
          (n.getAttribute('style') ? ' ' + n.getAttribute('style') : ''));
      }
    });
    // Dòng trống: TinyMCE trả về <div></div> -> giữ lại thành <div><br></div> để thư hiển thị đúng.
    root.querySelectorAll('div, p, h1, h2, h3, h4, h5, h6, li, td, th').forEach(n => {
      if (!n.firstChild) n.appendChild(doc.createElement('br'));
    });
    // Bọc phông mặc định để người nhận thấy đúng phông/cỡ chữ.
    if (defStyle) {
      const wrap = doc.createElement('div');
      wrap.setAttribute('style', defStyle.trim());
      wrap.setAttribute('data-rp-font', '1');
      while (root.firstChild) wrap.appendChild(root.firstChild);
      root.appendChild(wrap);
    }
    return root.innerHTML;
  };

  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  // Chốt an toàn: không khởi tạo xong trong 15 s -> về trình soạn gốc thay vì treo.
  let initDone = false;
  const watchdog = setTimeout(() => {
    if (initDone) return;
    console.error('[RibbonPen] Quá thời gian khởi tạo TinyMCE.', {
      contentInDoc: document.contains(contentEl), domDocOk: !!(tmce.DOM && tmce.DOM.doc === document)
    });
    bail('khởi tạo quá lâu');
  }, 15000);

  tmce.init({
    selector: '#rp-content',
    inline: true,
    toolbar: false,
    menubar: false,
    plugins: [
      'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'anchor', 'searchreplace',
      'visualblocks', 'visualchars', 'code', 'insertdatetime', 'table', 'wordcount',
      'emoticons', 'codesample', 'directionality', 'nonbreaking', 'preview', 'quickbars'
    ],
    quickbars_selection_toolbar: settings.quickbars ? 'bold italic underline | forecolor backcolor | quicklink removeformat' : false,
    quickbars_insert_toolbar: false,
    quickbars_image_toolbar: 'alignleft aligncenter alignright | imageoptions',
    contextmenu: false,   // RibbonPen tự dựng menu chuột phải (ribbon.js)

    base_url: BASE,
    suffix: '.min',
    license_key: 'gpl',
    promotion: false,
    branding: false,
    skin: dark ? 'oxide-dark' : 'oxide',
    content_css: false,
    language: lang === 'en' ? undefined : lang,
    language_url: lang === 'en' ? undefined : BASE + '/langs/' + lang + '.js',

    forced_root_block: 'div',
    convert_urls: false,
    relative_urls: false,
    remove_script_host: false,
    entity_encoding: 'raw',
    browser_spellcheck: true,
    object_resizing: 'div,video,iframe',   // ảnh và bảng: RibbonPen tự có tay nắm/kéo viền riêng (ribbon.js)
    table_resize_bars: false,              // thanh kéo cột của TinyMCE hầu như không chạy trong Gecko -> dùng bộ kéo viền riêng
    table_use_colgroups: false,            // độ rộng đặt trên ô (Outlook đọc được), không qua <colgroup>
    extended_valid_elements:
      'blockquote[*],div[*],span[*],pre[*],font[*],img[*],a[*],p[*],table[*],tr[*],td[*],th[*],col[*],colgroup[*]',
    table_default_attributes: { border: '1', cellpadding: '4', cellspacing: '0' },
    table_default_styles: { 'border-collapse': 'collapse', width: '100%' },
    insertdatetime_formats: ['%d/%m/%Y', '%H:%M', '%d/%m/%Y %H:%M', '%A, %d %B %Y'],
    paste_data_images: true,
    automatic_uploads: true,
    images_upload_handler: blobInfo => toDataUrl(blobInfo.blob()),
    image_advtab: true,
    codesample_languages: [
      { text: 'Văn bản', value: 'none' }, { text: 'HTML/XML', value: 'markup' },
      { text: 'JavaScript', value: 'javascript' }, { text: 'CSS', value: 'css' },
      { text: 'Python', value: 'python' }, { text: 'SQL', value: 'sql' },
      { text: 'C#', value: 'csharp' }, { text: 'Java', value: 'java' }, { text: 'Bash', value: 'bash' }
    ],

    setup(ed) {
      ed.on('init', () => {
        if (sending) return;  // watchdog đã trả về trình soạn gốc
        initDone = true;
        clearTimeout(watchdog);
        loading.remove();
        mark('TinyMCE khởi tạo xong');

        const markUI = el => {
          if (el && el.nodeType === 1 && el.classList &&
              (el.classList.contains('tox-tinymce-aux') || el.classList.contains('tox-silver-sink'))) {
            el.setAttribute('data-rp-ui', '1');
            el.contentEditable = 'false';
          }
        };
        document.querySelectorAll('.tox-tinymce-aux, .tox-silver-sink').forEach(markUI);
        new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(markUI)))
          .observe(document.body, { childList: true });

        const sync = debounce(() => {
          if (sending) return;
          try { port.postMessage({ action: 'sync', html: cleanHtml(ed) }); } catch (_) {}
        }, 700);
        ed.on('input change keyup paste SetContent ExecCommand', sync);

        handlers.requestContent = () => port.postMessage({ action: 'content', html: cleanHtml(ed) });
        handlers.prepareForSend = () => {
          sending = true;
          try { document.querySelectorAll(UI_SEL).forEach(n => n.remove()); } catch (_) {}
          document.documentElement.removeAttribute('data-rp-active');
          document.body.removeAttribute('contenteditable');
          port.postMessage({ action: 'prepared' });
        };

        // Trở về trình soạn gốc của Betterbird cho thư này (TinyMCE + ribbon tắt hẳn).
        const switchToNative = () => {
          const html = cleanHtml(ed);
          sending = true;
          guardObserver.disconnect();
          document.removeEventListener('keydown', deleteGuard, true);
          try { ed.remove(); } catch (e) { console.warn('[RibbonPen] ed.remove:', e); }
          document.querySelectorAll(UI_SEL).forEach(n => n.remove());
          document.querySelectorAll('link[href*="/tinymce/"], style[id^="mce"]').forEach(n => n.remove());
          contentEl.innerHTML = html;
          const parent = contentEl.parentNode;
          while (contentEl.firstChild) parent.insertBefore(contentEl.firstChild, contentEl);
          contentEl.remove();
          document.documentElement.removeAttribute('data-rp-active');
          document.body.removeAttribute('contenteditable');
          // Hiện lại thanh định dạng gốc, rồi ngắt cầu nối (onBeforeSend không ghi đè nội dung soạn bằng trình gốc).
          const finish = () => { try { port.disconnect(); } catch (_) {} };
          rpc('nativeToolbar', { hidden: false }).catch(() => {}).then(finish);
          setTimeout(finish, 1500);
          try { document.body.focus(); } catch (_) {}
        };

        try {
          RibbonPen.create(shadow, {
            ed, rpc, settings, details, toDataUrl, switchToNative,
            cssUrl: browser.runtime.getURL('compose/ribbon.css'), cssPromise,
            contentEl
          });
          mark('ribbon hiển thị');
          // Ribbon đã sẵn sàng -> ẩn thanh định dạng gốc (Paragraph, Variable Width, B I U…).
          if (settings.hideNativeToolbar) {
            rpc('nativeToolbar', { hidden: true }).catch(e => console.warn('[RibbonPen] Không ẩn được thanh gốc:', e));
          }
        } catch (e) {
          console.error('[RibbonPen] Lỗi dựng ribbon:', e);
        }
        ed.focus();
        sync();
      });
      ed.on('LoadError', err => console.error('[RibbonPen] LoadError:', err));
      // Chẩn đoán: ghi lại kiểu hiển thị thực tế của danh sách (để dò lỗi không hiện dấu đầu dòng/số).
      ed.on('ExecCommand', e => {
        if (!/^Insert(Un)?OrderedList$/i.test(e.command)) return;
        setTimeout(() => {
          const li = ed.dom.getParent(ed.selection.getNode(), 'li');
          if (!li) return;
          const w = ed.getWin(), cs = w.getComputedStyle(li), ls = w.getComputedStyle(li.parentNode);
          console.info('[RibbonPen] danh sách:', {
            li: { display: cs.display, listStyleType: cs.listStyleType, listStylePosition: cs.listStylePosition },
            list: { tag: li.parentNode.nodeName, listStyleType: ls.listStyleType, paddingLeft: ls.paddingLeft, style: li.parentNode.getAttribute('style') }
          });
        }, 50);
      });
    }
  });
})().catch(err => console.error('[RibbonPen] Lỗi chính:', err));
