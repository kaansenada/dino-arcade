const ADDRESSES = [
  "https://www.gstatic.com/generate_204",
  "https://cp.cloudflare.com/generate_204",
];
const LIMIT_MS = 3000;

// Two addresses, so one being blocked does not look like an outage.
export async function checkConnection(fetchFn = fetch) {
  const controller = new AbortController();
  const options = {
    mode: "no-cors",
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: controller.signal,
  };
  const answered = Promise.any(ADDRESSES.map(async (address) => {
    await fetchFn(address, options);
    return true;
  })).catch(() => false);

  let timer;
  const expired = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), LIMIT_MS);
  });
  try {
    return await Promise.race([answered, expired]);
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

export function createWatch({ check, isOnline, onChange }) {
  let value = false;
  let issued = 0;
  let applied = 0;

  // Results can arrive out of order; one older than the last applied is stale.
  function apply(id, next) {
    if (id < applied) return;
    applied = id;
    if (next === value) return;
    value = next;
    onChange(value);
  }

  return {
    async poll() {
      const id = ++issued;
      if (!isOnline()) {
        apply(id, false);
        return;
      }
      let result = false;
      try {
        result = await check();
      } catch {
        // A check that breaks proves no connection.
      }
      apply(id, result);
    },
    offline() {
      apply(++issued, false);
    },
  };
}
