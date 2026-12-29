const NO_NETWORK = "net::ERR_INTERNET_DISCONNECTED";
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
      // WHY: Chrome reloads its own error page after about 1 s; that must not stop the check.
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
      } catch {}
    },
  };
}
