import { KO_MARGIN, SPLIT_MARGIN } from "@/lib/fight";

/** The scoring rules, shared by the index and every bout page. */
export function FightRules() {
  return (
    <>
      <p>
        Every pair of managers who have played each other gets a bout. Each regular-season or playoff meeting is a <strong>round</strong>, in date
        order. A round won by {KO_MARGIN} points or more is a <strong>knockout</strong>, one won by under {SPLIT_MARGIN} points is a{" "}
        <strong>split decision</strong> and anything else is a <strong>decision</strong>. The winner scores 10 and the loser 9, or 8 after a
        knockout. A tied game is 10-10.
      </p>
      <p>
        Three <strong>judges&apos; cards</strong> decide the bout. Judge 1 counts rounds won. Judge 2 adds up the points both managers scored in
        their meetings. Judge 3 counts playoff meetings won (wild card, semifinal and championship games); with no playoff meeting, judge 3 scores
        a draw. All three judges for one manager is a unanimous decision. Two for one and one for the other is a split decision. Two for one and
        a draw is a majority decision. Anything else is a draw.
      </p>
    </>
  );
}
