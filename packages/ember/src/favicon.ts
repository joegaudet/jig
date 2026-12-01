// The clamp mark of docs/site/favicon.svg, with its dark-scheme colours.
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>.a{stop-color:#0284c7}.b{stop-color:#075985}@media (prefers-color-scheme:dark){.a{stop-color:#38bdf8}.b{stop-color:#0369a1}}</style><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop class="a" offset="0"/><stop class="b" offset="1"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#g)"/><path d="M20 14H44V50H34M20 14V24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 50H16M22 50V40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-opacity=".55"/><rect x="15" y="27" width="14" height="10" rx="2" fill="#f59e0b"/></svg>`

/** The Jig mark as an inline SVG URL, for the favicon and the sidebar. */
export const JIG_MARK_URL = `data:image/svg+xml,${encodeURIComponent(MARK)}`

/** Gives the page the Jig mark as its icon, unless the page has an icon of its own. */
export function addFavicon(doc: Document = document): void {
  if (doc.head.querySelector('link[rel~="icon"]')) return
  const link = doc.createElement('link')
  link.rel = 'icon'
  link.type = 'image/svg+xml'
  link.href = JIG_MARK_URL
  doc.head.append(link)
}
