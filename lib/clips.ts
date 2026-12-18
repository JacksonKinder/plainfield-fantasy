// Links to the real play. We never copy NFL footage: a play either gets a search for the NFL's own official highlights,
// or, when the owner has saved an official video link for it in data/clips.json, an embedded player that loads on click.

export type ClipPlay = { yards: number; td: boolean; off: string; def: string; season: number; week: number; post: boolean; target: { name: string | null } };

const last = (n: string | null) => (n ? n.slice(n.lastIndexOf(".") + 1) : "");

/** A search for the official highlight of this play. Opens on YouTube; nothing is fetched by the site. */
export function clipSearchUrl(p: ClipPlay): string {
  const q = `${last(p.target.name)} ${p.yards} yard ${p.td ? "touchdown " : ""}${p.off} ${p.def} ${p.season}${p.post ? " playoffs" : ` week ${p.week}`} NFL highlights`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

/** The 11 character video id from a YouTube watch, short or embed link, or null for anything else. */
export function youtubeId(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const m = url.match(/^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#].*)?$/);
  return m ? m[1] : null;
}

/**
 * An official video link saved in data/clips.json: only a video page on nfl.com, or a YouTube link (which can also be embedded).
 * Anything else is ignored, so a typo or a pasted link to another site never reaches the page.
 */
export function officialClipUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  if (youtubeId(url)) return url;
  return /^https:\/\/(?:www\.)?nfl\.com\/videos\/[A-Za-z0-9][A-Za-z0-9._~%-]*\/?$/.test(url) ? url : null;
}
