import { decodeSettlement, newSettlement, saveKey } from './simulation.js';

export function settlementStorage(onIssue, {key = saveKey, decode = decodeSettlement, create = newSettlement} = {}) {
  let last, issue = '', state, replaced = false;
  const warn = message => { if (!issue) { issue = message; onIssue(message); } };
  const unavailable = () => warn('Browser storage is unavailable. Progress will last until this tab closes.');
  try {
    last = localStorage.getItem(key);
    try { state = decode(last); }
    catch {
      state = create();
      warn('This save could not be opened. This session is temporary and your saved data is kept.');
    }
  } catch {
    state = create();
    unavailable();
  }

  function transact(prepare, change) {
    function write() {
      if (replaced) return; // An import owns the next save; this page must reload.
      if (!issue) {
        try {
          if (localStorage.getItem(key) !== last) warn('Another tab changed Alderbrook. Reload here to continue from that save.');
        } catch { unavailable(); }
      }
      prepare();
      const result = change?.();
      if (!issue) {
        try {
          const encoded = JSON.stringify(state);
          localStorage.setItem(key, encoded);
          last = encoded;
        } catch { unavailable(); }
      }
      return result;
    }
    return navigator.locks?.request ? navigator.locks.request(key, write) : Promise.resolve(write());
  }
  // Only called by the explicit local-save import flow. Build the replacement
  // (and prepare its rollback backup) while holding exactly the same lock used
  // by normal autosaves. Never allow an older tab or this page's pending
  // autosave to overwrite the imported town.
  function replaceEncoded(buildReplacement) {
    function write() {
      if (issue || replaced) throw Error('Save is unavailable or changed. Reload before importing.');
      let previous;
      try { previous = localStorage.getItem(key); }
      catch { unavailable(); throw Error('Local save storage is unavailable.'); }
      if (previous !== last) {
        warn('Another tab changed Alderbrook. Reload here to continue from that save.');
        throw Error('Another tab changed this save. Reload before importing.');
      }
      const encoded = buildReplacement(previous);
      if (typeof encoded !== 'string') throw Error('Invalid replacement save.');
      // The game decoder must accept the exact bytes that will be persisted,
      // independently of the file-envelope checks.
      decode(encoded);
      // Older browsers may not expose Web Locks. Narrow that inter-tab race
      // as far as localStorage allows by checking again after backup prep.
      if (localStorage.getItem(key) !== previous) {
        warn('Another tab changed Alderbrook. Reload here to continue from that save.');
        throw Error('Another tab changed this save. Reload before importing.');
      }
      try { localStorage.setItem(key, encoded); }
      catch { throw Error('The imported save could not be stored. Your previous save is unchanged.'); }
      last = encoded;
      replaced = true;
      return true;
    }
    return navigator.locks?.request ? navigator.locks.request(key, write) : Promise.resolve().then(write);
  }
  return { state, transact, replaceEncoded };
}
