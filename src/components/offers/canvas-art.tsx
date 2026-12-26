export function artKind(category?: string) {
  const c = category ?? "";
  if (!c) return "all";
  if (/SURPRISE/.test(c)) return "surprise";
  if (/BAK|PASTR/.test(c)) return "bread";
  if (/MEAL|PREPARED|DISH/.test(c)) return "meal";
  if (/FRUIT|VEG|PRODUCE/.test(c)) return "produce";
  if (/DRINK|BEV/.test(c)) return "drink";
  return "grocery";
}
export const art = {
  bread: (
    <svg className="art" viewBox="42 0 290 181" aria-hidden="true"><g transform="rotate(24 235 82)"><rect x="222" y="24" width="26" height="116" rx="13" fill="#c97a2e"></rect><path d="M228 46l14-7M228 68l14-7M228 90l14-7M228 112l14-7" stroke="#efc07a" strokeWidth="4" strokeLinecap="round"></path></g><ellipse cx="176" cy="112" rx="60" ry="38" fill="#d58c3c"></ellipse><ellipse cx="164" cy="96" rx="38" ry="19" fill="#e6a455" opacity=".7"></ellipse><path d="M146 94q8-10 17-2M168 86q8-10 17-2M188 96q8-10 17-2" stroke="#f3d09a" strokeWidth="5" fill="none" strokeLinecap="round"></path></svg>
  ),
  meal: (
    <svg className="art" viewBox="42 0 290 181" aria-hidden="true"><ellipse cx="190" cy="130" rx="68" ry="14" fill="#b5472f"></ellipse><path d="M130 126Q190 16 250 126Z" fill="#e0664a"></path><path d="M146 102Q190 90 234 102" stroke="#fcf4e7" strokeWidth="4" fill="none" strokeLinecap="round"></path><circle cx="168" cy="116" r="3" fill="#fcf4e7"></circle><circle cx="190" cy="118" r="3" fill="#fcf4e7"></circle><circle cx="212" cy="116" r="3" fill="#fcf4e7"></circle><circle cx="190" cy="42" r="7" fill="#f2b84a"></circle><path d="M176 30q-7-9 0-17M204 30q-7-9 0-17" stroke="#fff" strokeOpacity=".85" strokeWidth="3" fill="none" strokeLinecap="round"></path></svg>
  ),
  grocery: (
    <svg className="art" viewBox="42 0 290 181" aria-hidden="true"><path d="M172 68c0-20 44-20 44 0" stroke="#a8742a" strokeWidth="4" fill="none"></path><path d="M166 70c-8-26 2-40 14-44 4 20 0 34-14 44Z" fill="#7ec34a"></path><path d="M196 70c2-30 16-40 30-38 0 20-10 32-30 38Z" fill="#4f9a37"></path><circle cx="238" cy="68" r="12" fill="#ee3f29"></circle><path d="M144 66h100l8 86q0 6-6 6h-104q-6 0-6-6z" fill="#e9b868"></path><rect x="170" y="98" width="54" height="34" rx="8" fill="#fcf4e7"></rect><path d="M186 122c0-8 5-12 14-12 0 8-5 12-14 12Z" fill="#7ec34a"></path></svg>
  ),
  produce: (
    <svg className="art" viewBox="42 0 290 181" aria-hidden="true"><circle cx="160" cy="108" r="36" fill="#ee3f29"></circle><ellipse cx="148" cy="94" rx="10" ry="6" fill="#fff" opacity=".35"></ellipse><path d="M160 72l-9 9 9-3 9 3-9-9Z" fill="#3f8a2e"></path><circle cx="228" cy="120" r="30" fill="#f6a21e"></circle><ellipse cx="218" cy="108" rx="8" ry="5" fill="#fff" opacity=".35"></ellipse><path d="M228 90c0-8 6-12 14-12 0 8-6 12-14 12Z" fill="#4f9a37"></path><path d="M196 62c8-10 22-12 30-6-6 10-20 14-30 6Z" fill="#7ec34a"></path></svg>
  ),
  drink: (
    <svg className="art" viewBox="42 0 290 181" aria-hidden="true"><rect x="152" y="70" width="46" height="84" rx="14" fill="#f6a21e"></rect><rect x="165" y="44" width="20" height="30" rx="5" fill="#bfe0d3"></rect><rect x="163" y="36" width="24" height="11" rx="3" fill="#073324"></rect><rect x="158" y="96" width="34" height="30" rx="6" fill="#fcf4e7"></rect><circle cx="175" cy="111" r="7" fill="#f6a21e"></circle><path d="M214 80h44l-6 68q0 5-5 5h-22q-5 0-5-5z" fill="#fff" fillOpacity=".9"></path><path d="M217 104h38l-3.5 44q0 4-4 4h-23q-4 0-4-4z" fill="#f6a21e"></path><path d="M244 74l8-30" stroke="#ee3f29" strokeWidth="4" strokeLinecap="round"></path></svg>
  ),
  surprise: (
    <svg className="art" viewBox="42 0 290 181" aria-hidden="true"><g transform="translate(118 10) scale(.82)"><path d="M58 72C58 34 102 34 102 72" fill="none" stroke="#fdbe2e" strokeWidth="6" strokeLinecap="round"></path><path d="M22 66h116l10 122q1 8-7 8H19q-8 0-7-8L22 66Z" fill="#fcf4e7"></path><path d="M22 66h116l1.4 16H20.6L22 66Z" fill="#eadfc8"></path><rect x="38" y="104" width="84" height="62" rx="12" fill="#073324"></rect><text x="80" y="153" textAnchor="middle" fontFamily="Nunito,sans-serif" fontWeight="1000" fontSize="52" fill="#fdbe2e">?</text></g></svg>
  ),
};
export const chipIcons = {
  all: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"></rect><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"></rect><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"></rect><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"></rect></svg>
  ),
  surprise: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z"></path></svg>
  ),
  bread: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 15c0-4.5 3.5-8 8-8s8 3.5 8 8v3H4v-3Z"></path><path d="M9 12l1 3M14 11l1 3"></path></svg>
  ),
  meal: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12h18a9 9 0 0 1-18 0Z"></path><path d="M8 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4"></path></svg>
  ),
  grocery: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"></path><path d="M9 8a3 3 0 0 1 6 0"></path></svg>
  ),
  produce: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="6.5"></circle><path d="M12 7.5c0-2 1-3.5 3-4"></path></svg>
  ),
  drink: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 5h10l-1.2 15H8.2L7 5Z"></path><path d="M7.4 10h9.2"></path></svg>
  ),
};
