// Static copies and forks stay local unless their maintainer configures a relay.
// Never put a provider key in the client or read service URLs from query strings.
export function deploymentMode(origin) {
  return origin === 'https://bnta-iec.github.io' ? 'hosted' : 'local';
}
export default {mode:deploymentMode(globalThis.location?.origin)};
