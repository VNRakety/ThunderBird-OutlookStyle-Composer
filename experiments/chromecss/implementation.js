/* RibbonPen – experiment tối giản cho giao diện cửa sổ soạn thư:
 *  - đăng ký CSS bố cục qua nsIStyleSheetService (USER_SHEET, giới hạn bằng @-moz-document);
 *  - ẩn/hiện thanh định dạng gốc (#FormatToolbox) khi ribbon đang bật.
 * Không đọc hay sửa nội dung thư. */
/* global ExtensionCommon, Services, Cc, Ci */
'use strict';

let rpSheetUri = null;
const RP_MARK = 'data-ribbonpen-hidden';

function rpUnregister() {
  if (!rpSheetUri) return;
  const sss = Cc['@mozilla.org/content/style-sheet-service;1'].getService(Ci.nsIStyleSheetService);
  if (sss.sheetRegistered(rpSheetUri, sss.USER_SHEET)) sss.unregisterSheet(rpSheetUri, sss.USER_SHEET);
  rpSheetUri = null;
}

function rpToggleToolbox(win, hidden) {
  const box = win && win.document && win.document.getElementById('FormatToolbox');
  if (!box) return false;
  if (hidden) {
    box.style.setProperty('display', 'none', 'important');
    box.setAttribute(RP_MARK, 'true');
  } else if (box.hasAttribute(RP_MARK)) {
    box.style.removeProperty('display');
    box.removeAttribute(RP_MARK);
  }
  return true;
}

// Hiện thanh "Composition Toolbar" (#composeToolbar2, chứa nút Send) cho riêng cửa sổ này
// nếu người dùng đã tắt nó. Chỉ dùng style nội tuyến -> không ghi đè lựa chọn đã lưu (xulstore).
const RP_SEND_MARK = 'data-ribbonpen-shown';
function rpShowComposeToolbar(win, show) {
  const tb = win && win.document && win.document.getElementById('composeToolbar2');
  if (!tb) return false;
  if (show) {
    const cs = win.getComputedStyle(tb);
    if (cs.visibility === 'collapse' || tb.getAttribute('collapsed') === 'true') {
      tb.style.setProperty('visibility', 'visible', 'important');
      tb.setAttribute(RP_SEND_MARK, 'true');
    }
    if (cs.display === 'none') {
      tb.style.setProperty('display', 'flex', 'important');
      tb.setAttribute(RP_SEND_MARK, 'true');
    }
  } else if (tb.hasAttribute(RP_SEND_MARK)) {
    tb.style.removeProperty('visibility');
    tb.style.removeProperty('display');
    tb.removeAttribute(RP_SEND_MARK);
  }
  return true;
}

// ── Đọc bộ nhớ tạm (clipboard) bằng quyền hệ thống ────────────────────────
// navigator.clipboard.read() trong content script của cửa sổ soạn thư thường bị chặn.
// Experiment chạy ở tiến trình cha nên đọc thẳng được văn bản, HTML và hình ảnh.
// Chỉ đọc khi người dùng bấm Dán trong ribbon; không lưu và không gửi đi đâu.
const RP_B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function rpBase64(bin) {
  let out = '';
  for (let i = 0; i < bin.length; i += 3) {
    const a = bin.charCodeAt(i), b = bin.charCodeAt(i + 1), c = bin.charCodeAt(i + 2);
    out += RP_B64[a >> 2] + RP_B64[((a & 3) << 4) | ((b || 0) >> 4)] +
      (i + 1 < bin.length ? RP_B64[((b & 15) << 2) | ((c || 0) >> 6)] : '=') +
      (i + 2 < bin.length ? RP_B64[c & 63] : '=');
  }
  return out;
}

function rpClipboardFlavor(flavor) {
  const clip = Services.clipboard;
  const which = clip.kGlobalClipboard;
  try { if (!clip.hasDataMatchingFlavors([flavor], which)) return null; } catch (_) { /* thử đọc luôn */ }
  const trans = Cc['@mozilla.org/widget/transferable;1'].createInstance(Ci.nsITransferable);
  trans.init(null);
  trans.addDataFlavor(flavor);
  clip.getData(trans, which);
  const o = {};
  let data;
  try { data = trans.getTransferData(flavor, o); } catch (_) { data = null; }
  return data || o.value || null;
}

function rpReadClipboard() {
  const out = { html: '', text: '', image: '' };
  for (const [key, flavor] of [['html', 'text/html'], ['text', 'text/plain']]) {
    try {
      const d = rpClipboardFlavor(flavor);
      if (d) out[key] = d.QueryInterface(Ci.nsISupportsString).data || '';
    } catch (_) { /* bỏ qua định dạng này */ }
  }
  for (const flavor of ['image/png', 'image/jpeg', 'image/gif']) {
    try {
      const d = rpClipboardFlavor(flavor);
      if (!d) continue;
      const stream = d.QueryInterface(Ci.nsIInputStream);
      const bis = Cc['@mozilla.org/binaryinputstream;1'].createInstance(Ci.nsIBinaryInputStream);
      bis.setInputStream(stream);
      const n = bis.available();
      if (n > 0 && n <= 40 * 1024 * 1024) {
        out.image = 'data:' + flavor + ';base64,' + rpBase64(bis.readBytes(n));
        break;
      }
    } catch (_) { /* thử định dạng ảnh kế tiếp */ }
  }
  return out;
}

function rpWindowForTab(context, tabId) {
  const tab = context.extension.tabManager.get(tabId);
  let win = tab && tab.nativeTab;
  if (win && !win.document && win.ownerGlobal) win = win.ownerGlobal;
  return win;
}

var ribbonpenChrome = class extends ExtensionCommon.ExtensionAPI {
  onShutdown(isAppShutdown) {
    if (isAppShutdown) return;
    rpUnregister();
    // Trả lại giao diện gốc cho mọi cửa sổ soạn thư đang mở.
    for (const win of Services.wm.getEnumerator('msgcompose')) {
      rpToggleToolbox(win, false);
      rpShowComposeToolbar(win, false);
    }
  }

  getAPI(context) {
    return {
      ribbonpenChrome: {
        async setLayoutCss(css) {
          rpUnregister();
          if (!css) return false;
          const sss = Cc['@mozilla.org/content/style-sheet-service;1'].getService(Ci.nsIStyleSheetService);
          rpSheetUri = Services.io.newURI('data:text/css;charset=utf-8,' + encodeURIComponent(css));
          sss.loadAndRegisterSheet(rpSheetUri, sss.USER_SHEET);
          return true;
        },
        async setFormatToolbarHidden(tabId, hidden) {
          return rpToggleToolbox(rpWindowForTab(context, tabId), hidden);
        },
        async showComposeToolbar(tabId) {
          return rpShowComposeToolbar(rpWindowForTab(context, tabId), true);
        },
        async readClipboard() {
          return rpReadClipboard();
        }
      }
    };
  }
};
