/**
 * Cloudflare Web Analytics: free, cookie-free, privacy-friendly page-view stats.
 * Enabled only when a site token is provided at build time (GitHub repo variable CF_ANALYTICS_TOKEN),
 * so local previews and forks never report anything.
 */
export function initAnalytics() {
  const token = import.meta.env.VITE_CF_ANALYTICS_TOKEN as string | undefined;
  if (!token || location.hostname === "localhost" || new URLSearchParams(location.search).has("shot")) return;
  const s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", JSON.stringify({ token }));
  document.head.appendChild(s);
}
