// Old authenticated profile links now point to the original local Classic
// village. Strip account-specific parameters without reading or editing a save.
export function localEntryRoute(search) {
  const query = new URLSearchParams(search);
  const retiredProfile = query.has('slot') || query.has('profile');
  if (retiredProfile) {
    query.delete('slot');
    query.delete('profile');
    query.set('classic','');
  }
  const mode = query.get('coop') === 'visit' ? 'guest' : query.has('classic') ? 'classic' : 'resident';
  return {mode,search:query.toString(),retiredProfile};
}
