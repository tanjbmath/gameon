const controlsKey = 'gameon:alderbrook:controls-collapsed';

// This is a local display preference, not town progress.
export function bindTownControls(toggle, controls, storage = () => globalThis.localStorage) {
  const setCollapsed = collapsed => {
    const label = collapsed ? 'Expand town controls' : 'Collapse town controls';
    controls.hidden = collapsed;
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  };
  let collapsed = false;
  try { collapsed = storage().getItem(controlsKey) === '1'; } catch {}
  setCollapsed(collapsed);
  toggle.addEventListener('click', () => {
    const next = !controls.hidden;
    setCollapsed(next);
    try { storage().setItem(controlsKey, next ? '1' : '0'); } catch {}
  });
}
