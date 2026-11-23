/**
 * RibbonPen – background.js
 * - Đăng ký compose scripts (TinyMCE + ribbon) vào cửa sổ soạn thư.
 * - Làm cầu nối RPC: ribbon (content script) -> messenger.compose.* API.
 * - Đồng bộ nội dung TinyMCE vào thư trước khi gửi (onBeforeSend).
 */
'use strict';

const ports = new Map();        // tabId -> Port
const latestHtml = new Map();   // tabId -> HTML sạch gần nhất
const waiters = new Map();      // `${tabId}:${kind}` -> resolve

(async () => {
  try {
    await messenger.composeScripts.register({
      js: [
        // TinyMCE + plugin + tiếng Việt gộp sẵn: được biên dịch/cache 1 lần thay vì fetch+eval mỗi cửa sổ.
        { file: 'compose/tinymce.bundle.js' },
        { file: 'compose/icons.js' },
        { file: 'compose/ribbon.js' },
        { file: 'compose/inject.js' }
      ],
      css: [{ file: 'compose/inject.css' }]
    });
  } catch (e) {
    console.error('[RibbonPen] composeScripts.register thất bại:', e);
  }
})();

// ── CSS bố cục cửa sổ soạn thư (hộp đính kèm bên phải) ─────────────────────
async function applyLayoutCss() {
  try {
    const { layoutFix } = await browser.storage.local.get({ layoutFix: true });
    const css = layoutFix ? await (await fetch(browser.runtime.getURL('chrome/compose-layout.css'))).text() : '';
    await messenger.ribbonpenChrome.setLayoutCss(css);
  } catch (e) {
    console.error('[RibbonPen] Không áp dụng được CSS bố cục:', e);
  }
}
applyLayoutCss();
browser.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && 'layoutFix' in changes) applyLayoutCss();
});

const DETAIL_KEYS =['priority', 'returnReceipt', 'deliveryStatusNotification', 'deliveryFormat'];

async function handleRpc(tabId, cmd, args) {
  switch (cmd) {
    case 'getDetails': {
      const d = await messenger.compose.getComposeDetails(tabId);
      const out = { isPlainText: !!d.isPlainText };
      for (const k of DETAIL_KEYS) out[k] = d[k];
      return out;
    }
    case 'setDetails': {
      const patch = {};
      for (const k of DETAIL_KEYS) if (k in args) patch[k] = args[k];
      await messenger.compose.setComposeDetails(tabId, patch);
      return true;
    }
    case 'saveDraft':
      await messenger.compose.saveMessage(tabId, { mode: 'draft' });
      return true;
    case 'saveTemplate':
      await messenger.compose.saveMessage(tabId, { mode: 'template' });
      return true;
    case 'send':
    case 'sendLater':
      // Không chờ: cửa sổ sẽ đóng khi gửi xong.
      messenger.compose.sendMessage(tabId, { mode: cmd === 'send' ? 'sendNow' : 'sendLater' })
        .catch(e => console.error('[RibbonPen] sendMessage:', e));
      return true;
    case 'attach': {
      const files = args.files || [];
      for (const f of files) {
        const file = f instanceof File ? f : new File([f.data], f.name, { type: f.type || 'application/octet-stream' });
        await messenger.compose.addAttachment(tabId, { file, name: file.name });
      }
      return files.length;
    }
    case 'readClipboard':
      return messenger.ribbonpenChrome.readClipboard();
    case 'openUrl': {
      const url = String(args.url || '');
      if (!/^(https?|mailto):/i.test(url)) throw new Error('Liên kết không hỗ trợ: ' + url);
      if (/^mailto:/i.test(url)) await messenger.compose.beginNew({ to: decodeURIComponent(url.slice(7).split('?')[0]) });
      else await messenger.windows.openDefaultBrowser(url);
      return true;
    }
    case 'openOptions':
      await messenger.runtime.openOptionsPage();
      return true;
    case 'nativeToolbar': {
      const r = await messenger.ribbonpenChrome.setFormatToolbarHidden(tabId, !!args.hidden);
      // Về trình soạn gốc: bảo đảm có nút Send (thanh Composition Toolbar có thể đang bị tắt).
      if (!args.hidden) await messenger.ribbonpenChrome.showComposeToolbar(tabId);
      return r;
    }
    case 'listTemplates':
      return listTemplates();
    case 'getTemplate':
      return getTemplate(args.id);
    default:
      throw new Error('Lệnh không hỗ trợ: ' + cmd);
  }
}

// ── Mẫu thư trong thư mục Templates của Betterbird ──────────────────────────
async function templateFolders() {
  if (messenger.folders && messenger.folders.query) {
    try { return await messenger.folders.query({ specialUse: ['templates'] }); } catch (_) {}
  }
  const out = [];
  const walk = list => {
    for (const f of list || []) {
      if (f.type === 'templates' || (f.specialUse || []).includes('templates')) out.push(f);
      walk(f.subFolders);
    }
  };
  for (const a of await messenger.accounts.list(true)) walk(a.folders);
  return out;
}

async function listTemplates() {
  const res = [];
  const folders = await templateFolders();
  for (const f of folders) {
    let page = await messenger.messages.list(f);
    for (;;) {
      for (const m of page.messages) {
        res.push({ id: m.id, subject: m.subject || '(không tiêu đề)', folder: folders.length > 1 ? f.name + (f.accountId ? ' · ' + f.accountId : '') : '' });
      }
      if (!page.id || res.length >= 200) break;
      page = await messenger.messages.continueList(page.id);
    }
  }
  return res;
}

async function getTemplate(id) {
  const full = await messenger.messages.getFull(id);
  const isAttachment = p => ((p.headers && p.headers['content-disposition']) || []).some(d => /attachment/i.test(d));
  const find = (p, type) => {
    if (!p) return null;
    if (p.contentType === type && typeof p.body === 'string' && !isAttachment(p)) return p.body;
    for (const c of p.parts || []) {
      const r = find(c, type);
      if (r != null) return r;
    }
    return null;
  };
  const html = find(full, 'text/html');
  if (html != null) return { html };
  return { text: find(full, 'text/plain') || '' };
}

function waitFor(tabId, kind, ms) {
  return new Promise(resolve => {
    const key = tabId + ':' + kind;
    const t = setTimeout(() => { waiters.delete(key); resolve(null); }, ms);
    waiters.set(key, v => { clearTimeout(t); waiters.delete(key); resolve(v); });
  });
}

browser.runtime.onConnect.addListener(port => {
  if (port.name !== 'ribbonpen') return;
  const tabId = port.sender?.tab?.id;
  if (tabId == null) return;
  ports.set(tabId, port);

  port.onDisconnect.addListener(() => {
    if (ports.get(tabId) === port) ports.delete(tabId);
    latestHtml.delete(tabId);
  });

  port.onMessage.addListener(async msg => {
    switch (msg.action) {
      case 'rpc': {
        try {
          const result = await handleRpc(tabId, msg.cmd, msg.args || {});
          port.postMessage({ action: 'rpcResult', id: msg.id, result });
        } catch (e) {
          port.postMessage({ action: 'rpcResult', id: msg.id, error: String(e && e.message || e) });
        }
        break;
      }
      case 'sync':
        latestHtml.set(tabId, msg.html);
        break;
      case 'content':
      case 'prepared': {
        const w = waiters.get(tabId + ':' + msg.action);
        if (w) w(msg.html ?? true);
        break;
      }
    }
  });
});

messenger.compose.onBeforeSend.addListener(async tab => {
  const port = ports.get(tab.id);
  if (!port) return {};

  // 1) Lấy nội dung sạch từ TinyMCE
  const p1 = waitFor(tab.id, 'content', 3000);
  try { port.postMessage({ action: 'requestContent' }); } catch (_) {}
  let html = await p1;
  if (html == null) html = latestHtml.get(tab.id);
  if (html == null) return {};

  // 2) Gỡ ribbon/TinyMCE UI khỏi tài liệu
  const p2 = waitFor(tab.id, 'prepared', 1000);
  try { port.postMessage({ action: 'prepareForSend' }); } catch (_) {}
  await p2;

  return { details: { body: html } };
});
