// Verified player notes from Muffed (muffed.ai), saved to data/muffed.json. Sentences are quoted exactly as Muffed returned them.
import data from "@/data/muffed.json";
import { getModel } from "@/lib/league";

export type MuffedNote = { name: string; team: string; pos: string; note: string | null };

export const muffedMeta = { asOf: data.asOf, season: data.season, sourceUrl: data.sourceUrl };

/** Muffed's citation for one roster, word for word as its tool returned it (the template only fills in the date and counts). */
export const muffedCitation = (notes: MuffedNote[]) =>
  data.citation
    .replace("{asOf}", data.asOf)
    .replace("{covered}", String(notes.filter((n) => n.note).length))
    .replace("{rostered}", String(notes.length));

/** Muffed counts fantasy points in half PPR. This league is full PPR, so a note that cites fantasy points is left out
 *  rather than shown with the wrong scoring (the note is quoted word for word, so it cannot be converted). */
const wrongScoring = (note: string | null) => !!note && /half-PPR/i.test(note);

/** The manager's current roster with Muffed's verified note per player, or [] if they have no team in Muffed's season. */
export const muffedNotes = (ownerId: string): MuffedNote[] => {
  const season = getModel().seasons.find((s) => s.year === data.season);
  const team = season?.teams.find((t) => t.ownerId === ownerId);
  const notes = team ? ((data.rosters as Record<string, MuffedNote[]>)[String(team.rosterId)] ?? []) : [];
  return notes.map((n) => (wrongScoring(n.note) ? { ...n, note: null } : n));
};
