// Optional client assertions: never use these values to choose a tenant or actor.
// Browser sends both on JSON calls; direct file links and legacy API consumers
// can omit them and remain subject to the authenticated session and RLS.
export function matchesScope(expected:unknown, actual:string):boolean {
 return expected===undefined || (typeof expected==='string' && expected===actual);
}
