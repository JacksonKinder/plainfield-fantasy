import { quizVectors } from "@/lib/identity";
import { IdentityQuiz } from "@/components/IdentityQuiz";
import { Plain, PageTitle } from "@/components/ui";

export const metadata = { title: "Which manager are you?" };

export default function Quiz() {
  return (
    <>
      <PageTitle title="Which manager are you?" sub="Six questions. Find your match." />
      <Plain>
        <p>
          Each answer sets a level on one of the six habits measured on the Personalities page. Your result is the manager whose real numbers sit
          closest to your answers. Nothing you pick is saved or sent anywhere.
        </p>
      </Plain>
      <IdentityQuiz managers={quizVectors()} />
    </>
  );
}
