import { Plain, PageTitle } from "@/components/ui";
import { ReplayVault } from "@/components/ReplayVault";
import { hasBigPlays, vault } from "@/lib/bigplays";

export const metadata = { title: "Replay vault" };

export default function ReplayVaultPage() {
  const v = hasBigPlays() ? vault() : null;
  return (
    <>
      <PageTitle title="Replay vault" sub="Big plays that decided a league matchup." />
      <Plain>
        <p>
          Every long play in the data, checked against the final score of the league matchup it fell in. <strong>Won it</strong> means the team that started the player won by less
          than the play was worth, so without it they would have lost. <strong>Left on the bench</strong> means the player sat, his team lost by less than the play was worth, and the
          play alone was bigger than the gap.
        </p>
        <p>
          Points are an estimate in our league&apos;s scoring, and the bench rule is an upper bound: it assumes the starter he would have replaced scored nothing. The dots are a drawing, not
          tracking. For the real play, each one links to a search for the NFL&apos;s official highlight.
        </p>
      </Plain>
      {v ? <ReplayVault entries={v.entries} checked={v.checked} /> : <p className="mt-6 rounded-md border border-chalk/10 bg-pitch p-4">The play data has not been downloaded yet. Run <code>node scripts/fetch-bigplays.mjs</code>.</p>}
    </>
  );
}
