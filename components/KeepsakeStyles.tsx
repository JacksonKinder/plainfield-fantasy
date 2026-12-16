/** Page-specific print rules for keepsake pages. The global print rule forces black on white, so accents are restored here. */
export function KeepsakeStyles({ landscape = false }: { landscape?: boolean }) {
  const css = `
@page { size: ${landscape ? "letter landscape" : "letter"}; margin: ${landscape ? "0.4in" : "0.5in"}; }
@media print {
  .kp .text-bulb { color: #8a5a00 !important; }
  .kp .text-fog { color: #444 !important; }
  .kp .text-win { color: #1d6b3f !important; }
  .kp .text-loss { color: #a13422 !important; }
  .kp .kp-rule { border-color: #8a5a00 !important; }
  .kp-page { break-after: page; break-inside: avoid; border: 0 !important; padding: 0 !important; margin: 0 !important; min-height: 0 !important; }
  .kp-page:last-child { break-after: auto; }
  .kp-page.cert { border: 10px double #8a5a00 !important; padding: 0.15in !important; }
  .kp main, .kp { margin: 0 !important; }
}
`;
  return <style>{css}</style>;
}
