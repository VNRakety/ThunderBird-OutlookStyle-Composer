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
        }
      }
    };
  }
};
