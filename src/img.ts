/**
 * Responsive photo attributes: every /images/*.webp also has a 480px "-480" copy, so cards and
 * thumbnails get a properly sized image instead of a huge one shrunk 10x (which looks grainy).
 */
export function pic(src: string, sizes: string) {
  if (!src.startsWith("/images/") || src.endsWith("avatar.webp")) return { src };
  return { src, srcSet: `${src.replace(/\.webp$/, "-480.webp")} 480w, ${src} 1200w`, sizes };
}
