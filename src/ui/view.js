// Which words an event shows: the voiced chronicle, or the dry record kept in `event.plain`.
export const view = {
  plain: (() => { try { return localStorage.getItem('fws-plain') === '1'; } catch { return false; } })(),
};
export const said = (e) => (view.plain && e.plain ? e.plain : e.text);
export function setPlain(on) {
  view.plain = on;
  try { localStorage.setItem('fws-plain', on ? '1' : '0'); } catch { /* kept for this visit only */ }
}
