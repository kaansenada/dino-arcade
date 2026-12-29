import { checkConnection } from "./src/core/connection.js";
import { createRedirect, gameUrl } from "./src/core/redirect.js";

const redirect = createRedirect({
  check: checkConnection,
  open: (tabId, target) =>
    chrome.tabs.update(tabId, { url: gameUrl(chrome.runtime.getURL("index.html"), target) }),
});

chrome.webNavigation.onBeforeNavigate.addListener(redirect.navigationStarted);
chrome.webNavigation.onCommitted.addListener(redirect.navigationCommitted);
chrome.webNavigation.onErrorOccurred.addListener(redirect.navigationFailed);
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: "index.html" }));
