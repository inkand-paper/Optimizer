import { lookup as dnsLookup } from 'dns/promises';

/**
 * Checks if an IP address belongs to a private or reserved network range.
 * This helps prevent SSRF attacks against internal infrastructure.
 *
 * [SECURITY — M6] Extended to cover:
 *   - Full IPv6 link-local range (fe80::/10 = fe80 through febf)
 *   - IPv4-mapped IPv6 (::ffff:...)
 *   - IPv6 loopback (::1)
 */
function isPrivateIP(ip: string): boolean {
  const lower = ip.toLowerCase();

  // IPv4 Private Ranges
  if (ip.startsWith('10.')) return true;
  if (ip.startsWith('192.168.')) return true;

  // 172.16.0.0 to 172.31.255.255
  if (ip.startsWith('172.')) {
    const secondOctet = parseInt(ip.split('.')[1], 10);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }

  // Localhost / Loopback / Unspecified
  if (ip.startsWith('127.')) return true;
  if (ip.startsWith('0.')) return true;

  // CGNAT 100.64.0.0/10 (100.64.0.0 - 100.127.255.255)
  if (ip.startsWith('100.')) {
    const secondOctet = parseInt(ip.split('.')[1], 10);
    if (secondOctet >= 64 && secondOctet <= 127) return true;
  }

  // Link-local (169.254.0.0/16) — AWS metadata endpoint lives here
  if (ip.startsWith('169.254.')) return true;

  // IPv6 Loopback, Unspecified, Multicast
  if (lower === '::1' || lower === '::' || lower === '0:0:0:0:0:0:0:1' || lower === '0:0:0:0:0:0:0:0') return true;
  if (lower.startsWith('ff')) return true;

  // IPv6 Unique Local Addresses (fc00::/7 = fc and fd prefixes)
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true;

  // IPv6 Link-Local (fe80::/10 = fe80 through febf)
  if (lower.startsWith('fe')) {
    const thirdNibble = parseInt(lower[2] ?? '0', 16);
    if (thirdNibble >= 8 && thirdNibble <= 11) return true;
  }

  // IPv4-mapped IPv6 addresses (::ffff:x.x.x.x or ::ffff:xxxx:xxxx)
  if (lower.startsWith('::ffff:')) {
    const mapped = lower.slice(7);
    if (mapped.includes('.')) {
      return isPrivateIP(mapped);
    }
    const parts = mapped.split(':');
    if (parts.length === 2) {
      const hi = parseInt(parts[0], 16);
      const lo = parseInt(parts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isPrivateIP(ipv4);
      }
    }
    return true;
  }

  return false;
}

/**
 * Validates a user-supplied URL to ensure it does not resolve to a private IP.
 * Throws an error if the URL is invalid or points to internal infrastructure.
 */
export async function validateSafeUrl(urlString: string): Promise<string> {
  try {
    const parsedUrl = new URL(urlString);

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      throw new Error('Invalid protocol. Only HTTP and HTTPS are allowed.');
    }

    if (parsedUrl.port && parsedUrl.port !== '80' && parsedUrl.port !== '443') {
      throw new Error('SSRF Prevention: Non-standard ports are not allowed.');
    }

    const resolved = await dnsLookup(parsedUrl.hostname, { all: true });
    const records = Array.isArray(resolved) ? resolved : [resolved];
    if (records.length === 0) {
      throw new Error('DNS resolution returned no addresses.');
    }

    for (const record of records) {
      if (isPrivateIP(record.address)) {
        throw new Error(`SSRF Prevention: URL resolves to a private internal IP (${record.address}).`);
      }
    }

    return urlString;
  } catch (error) {
    if (error instanceof Error && error.message.includes('SSRF')) {
      throw error;
    }
    throw new Error('Invalid URL format or DNS resolution failed.');
  }
}

/**
 * Performs an SSRF-safe fetch: validates initial URL and every redirect target,
 * blocks private IPs, disables implicit redirects, and enforces a timeout.
 */
export async function safeFetch(
  urlString: string,
  init: RequestInit & { maxRedirects?: number; timeoutMs?: number } = {}
): Promise<Response> {
  const { maxRedirects = 3, timeoutMs = 8000, ...fetchInit } = init;
  let currentUrl = await validateSafeUrl(urlString);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await fetch(currentUrl, {
      ...fetchInit,
      redirect: 'manual',
      signal: fetchInit.signal ?? AbortSignal.timeout(timeoutMs),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) return res;
      if (hop === maxRedirects) {
        throw new Error('SSRF Prevention: Too many redirects.');
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await validateSafeUrl(nextUrl);
      continue;
    }

    return res;
  }

  throw new Error('SSRF Prevention: Redirect limit exceeded.');
}
