const NO_NETWORK = "net::ERR_INTERNET_DISCONNECTED";
// Also happens for a mistyped address, so this one needs the check.
const NAME_NOT_RESOLVED = "net::ERR_NAME_NOT_RESOLVED";

function isWebUrl(url) {
  try {
    return ["http:", "https:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

export function readTarget(search) {
  const target = new URLSearchParams(search).get("target");
  return isWebUrl(target) ? target : null;
}

export function gameUrl(pageUrl, target) {
  const url = new URL(pageUrl);
  url.searchParams.set("target", target);
  return url.href;
}

function isMainPage({ frameId, documentLifecycle }) {
  return frameId === 0 && documentLifecycle !== "prerender";
}

export function createRedirect({ check, open }) {
  // Tabs with a running check. An entry lives only as long as its check.
  const running = new Map();

  async function isOffline(tabId, url) {
    const token = { url };
    running.set(tabId, token);
    try {
      const online = await check();
      return !online && running.get(tabId) === token;
    } finally {
      if (running.get(tabId) === token) running.delete(tabId);
    }
  }

  return {
    navigationStarted(details) {
      // The same address again is usually Chrome reloading its own error page,
      // about 1 s after the failure. That must not stop the check.
      if (isMainPage(details) && running.get(details.tabId)?.url !== details.url) {
        running.delete(details.tabId);
      }
    },

    navigationCommitted(details) {
      if (isMainPage(details)) running.delete(details.tabId);
    },

    async navigationFailed(details) {
      const { tabId, url, error } = details;
      if (!isMainPage(details) || !isWebUrl(url)) return;
      if (error !== NO_NETWORK && error !== NAME_NOT_RESOLVED) return;
      try {
        if (error === NO_NETWORK) running.delete(tabId);
        else if (!(await isOffline(tabId, url))) return;
        await open(tabId, url);
      } catch {
        // The tab may be gone by now; there is nothing left to do.
      }
    },
  };
}
