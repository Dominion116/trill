import { listed, match } from '../src/routes.ts'

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Search engines and link previews do not run the app, so the server writes each page's details into the HTML. */
export function fillHead(html: string, path: string, origin: string) {
  const { title, description, listed, page } = match(path)
  const url = origin + (path.replace(/\/+$/, '') || '/')
  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    // A private link's address holds a child's code, so it is never repeated in the page.
    listed ? `<link rel="canonical" href="${escape(url)}" />\n    <meta property="og:url" content="${escape(url)}" />` : '<meta name="robots" content="noindex, nofollow" />',
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Trill" />',
    '<meta property="og:locale" content="en_GB" />',
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:image" content="${escape(origin)}/og.png" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="Trill. Speech practice at home, heard by your therapist." />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ]
  return {
    html: html.replace(/<!--head-->[\s\S]*<!--\/head-->/, () => tags.join('\n    ')),
    status: page === 'missing' ? 404 : 200, listed,
  }
}
// Private pages are not blocked here, because a crawler has to open a page to see that it must not be listed.
export const robots = (origin: string) => `User-agent: *\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`
export const sitemap = (origin: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `  <url><loc>${escape(origin + p)}</loc></url>`).join('\n')}\n</urlset>\n`
