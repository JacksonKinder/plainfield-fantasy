/** Newsprint look for the Gazette sheet, plus print rules. The page chrome around it keeps the site style. */
export function GazetteStyles() {
  const css = `
.gz-sheet { --gz-ink: #1d1b16; --gz-line: rgb(29 27 22 / 0.28); background: #f3eee0; color: var(--gz-ink); font-family: Georgia, "Times New Roman", Times, serif; line-height: 1.45; }
.gz-sheet h2, .gz-sheet h3, .gz-sheet h4 { font-family: inherit; }
.gz-mast { font-size: clamp(2.1rem, 7vw, 4.6rem); font-weight: 700; line-height: 1; letter-spacing: 0.01em; text-align: center; }
.gz-double { border-top: 4px double var(--gz-ink); border-bottom: 1px solid var(--gz-ink); }
.gz-rule { border-top: 1px solid var(--gz-ink); }
.gz-kicker { font-size: 0.85rem; font-style: italic; }
.gz-headline { font-size: clamp(1.7rem, 4.5vw, 2.9rem); font-weight: 700; line-height: 1.08; margin-top: 0.25rem; }
.gz-h { font-size: 1.3rem; font-weight: 700; border-bottom: 1px solid var(--gz-ink); padding-bottom: 0.2rem; margin-bottom: 0.6rem; }
.gz-h4 { font-size: 1rem; font-weight: 700; margin: 1rem 0 0.3rem; }
.gz-small { font-size: 0.8rem; color: rgb(29 27 22 / 0.72); }
.gz-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem 0; }
.gz-row > * + * { border-top: 1px solid var(--gz-line); padding-top: 1.25rem; }
.gz-cols { column-gap: 1.5rem; column-rule: 1px solid var(--gz-line); }
.gz-item { break-inside: avoid; margin-bottom: 0.7rem; }
.gz-tbl { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
.gz-tbl th { text-align: left; font-weight: 700; border-bottom: 1px solid var(--gz-ink); padding: 0.15rem 0.3rem; }
.gz-tbl td { border-bottom: 1px solid var(--gz-line); padding: 0.2rem 0.3rem; vertical-align: top; }
.gz-tbl .r { text-align: right; white-space: nowrap; }
@media (min-width: 640px), print { .gz-cols { columns: 2; } }
@media (min-width: 900px), print {
  .gz-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .gz-row > * { padding: 0 1.1rem; }
  .gz-row > :first-child { padding-left: 0; }
  .gz-row > :last-child { padding-right: 0; }
  .gz-row > * + * { border-top: 0; padding-top: 0; border-left: 1px solid var(--gz-line); }
  .gz-cols { columns: 3; }
}
@page { size: letter; margin: 0.5in; }
@media print {
  .gz-sheet { border: 0 !important; padding: 0 !important; margin: 0 !important; max-width: none !important; font-size: 10pt; }
  .gz-sheet .gz-double { border-top-color: #000 !important; border-bottom-color: #000 !important; }
  .gz-sheet .gz-rule, .gz-sheet .gz-h, .gz-sheet .gz-tbl th { border-color: #000 !important; }
  .gz-sheet .gz-small { color: #333 !important; }
  .gz-sheet section { break-inside: auto; }
}
`;
  return <style>{css}</style>;
}
