const LAST_GAME = "sonOyun";
const recordKey = (id) => `rekor.${id}`;

function toScore(text) {
  const score = Number(text);
  return Number.isFinite(score) && score > 0 ? score : 0;
}

// getStorage is called on every access because reaching localStorage can itself throw.
export function createScores(getStorage) {
  const unsaved = new Map(); // values storage refused, kept until the page closes

  function read(key) {
    try {
      return getStorage().getItem(key);
    } catch {
      return null;
    }
  }

  function write(key, value) {
    try {
      getStorage().setItem(key, value);
      unsaved.delete(key);
    } catch {
      unsaved.set(key, value);
    }
  }

  function record(id) {
    const key = recordKey(id);
    return Math.max(toScore(read(key)), toScore(unsaved.get(key)));
  }

  return {
    record,
    save(id, score) {
      // record() reads storage again, so a higher record from another tab survives.
      if (score > record(id)) write(recordKey(id), String(score));
    },
    lastGame: () => unsaved.get(LAST_GAME) ?? read(LAST_GAME),
    setLastGame: (id) => write(LAST_GAME, id),
  };
}
