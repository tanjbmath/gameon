import { decodeSettlement, newSettlement, saveKey } from './simulation.js';

export function settlementStorage(onIssue, {key = saveKey, decode = decodeSettlement, create = newSettlement} = {}) {
  let last, issue = '', state;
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
  return { state, transact };
}
