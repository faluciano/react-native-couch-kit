/**
 * Which address a connection counts against for the per-IP connection cap.
 *
 * Behind a proxy or load balancer (Fly, Railway, App Service, …) the socket's
 * peer is the proxy, so every client would share one budget. Set
 * `TRUST_PROXY_HEADER` to the header that proxy puts the client's address in
 * (`Fly-Client-IP`, `X-Forwarded-For`, …) to count clients separately. Only set
 * it when the relay is reachable *only* through that proxy: anyone who can
 * reach the relay directly can put any address in the header.
 *
 * For `X-Forwarded-For`, which lists every hop, the first (client) entry is
 * used. A missing or empty header falls back to the socket's address.
 */
export function clientIp(
  headers: Headers,
  socketAddress: string | undefined,
  trustProxyHeader: string | undefined,
): string {
  const fallback = socketAddress ?? "unknown";
  const name = trustProxyHeader?.trim();
  if (!name) return fallback;
  const value = headers.get(name);
  if (!value) return fallback;
  const first = value.split(",")[0]?.trim();
  return first || fallback;
}
