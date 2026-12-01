import * as net from 'net';

/**
 * Validates outbound network target according to provider isolation rules:
 * - LOCAL: Only private/internal Docker/loopback hosts allowed. Public internet egress is blocked.
 * - HOSTED: Only hosts explicitly present in AI_HOSTED_ALLOWLIST are allowed (HTTPS required unless explicitly allowlisted for local dev).
 */
export function assertNetworkPolicy(
  providerType: 'MOCK' | 'LOCAL' | 'HOSTED',
  baseUrl?: string,
): URL | null {
  if (providerType === 'MOCK') {
    return null;
  }
  if (!baseUrl) {
    throw new Error(`NETWORK_POLICY_VIOLATION: baseUrl is required for ${providerType} provider`);
  }

  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error('NETWORK_POLICY_VIOLATION: Invalid provider baseUrl');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`NETWORK_POLICY_VIOLATION: Unsupported protocol ${parsed.protocol}`);
  }

  const hostname = parsed.hostname.toLowerCase();

  if (providerType === 'LOCAL') {
    if (!isInternalHostname(hostname)) {
      throw new Error(
        `NETWORK_POLICY_VIOLATION: LOCAL provider cannot reach external host "${hostname}"`,
      );
    }
    return parsed;
  }

  // HOSTED provider: strict allowlist check
  const allowlistRaw = process.env.AI_HOSTED_ALLOWLIST || '';
  const allowlist = allowlistRaw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (allowlist.length === 0) {
    throw new Error(
      'NETWORK_POLICY_VIOLATION: AI_HOSTED_ALLOWLIST is empty; hosted egress is denied by default (fail-closed)',
    );
  }

  const hostWithPort = parsed.host.toLowerCase();
  if (!allowlist.includes(hostname) && !allowlist.includes(hostWithPort)) {
    throw new Error(
      `NETWORK_POLICY_VIOLATION: Host "${hostWithPort}" is not in AI_HOSTED_ALLOWLIST`,
    );
  }

  if (parsed.protocol !== 'https:' && !isInternalHostname(hostname)) {
    throw new Error('NETWORK_POLICY_VIOLATION: HOSTED external providers must use HTTPS');
  }

  return parsed;
}

export function isInternalHostname(hostname: string): boolean {
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname === 'host.docker.internal'
  ) {
    return true;
  }

  // Docker compose service names (single-label DNS without dots)
  if (/^[a-z0-9-]+$/i.test(hostname) && !hostname.includes('.')) {
    return true;
  }

  if (net.isIPv4(hostname)) {
    const parts = hostname.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  }

  return false;
}
