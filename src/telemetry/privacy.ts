/**
 * What leaves the browser. A look's colors and its brand text are the user's unreleased brand work,
 * so neither analytics nor error reports may carry them. Share links put the whole look in the
 * URL hash, so every URL is reported without its hash.
 */

/** A URL without its hash (where share links keep the look) and without its query. */
export function stripUrl(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

/** Hex colors, rgb()/hsl() colors and base64-ish blobs long enough to be an encoded look. */
const SENSITIVE = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(|[\w-]{40,}/i;

export type EventProps = Record<string, string | number | boolean>;

/**
 * Analytics props, limited to short labels and numbers. Anything that could be a color, an encoded
 * look or free text (over 40 characters) is dropped rather than sent.
 */
export function safeProps(props: EventProps | undefined): EventProps | undefined {
  if (!props) return undefined;
  const out: EventProps = {};
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'string' && (v.length > 40 || SENSITIVE.test(v))) continue;
    out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Remove colors and share-link payloads from free text such as an error message. */
export const scrubText = (s: string) => s.replace(/#[0-9a-f]{3,8}\b/gi, '#[color]').replace(/#p=[\w-]+/g, '#p=[look]');
