import Link from "next/link";
import { Plain, PageTitle, Section } from "@/components/ui";
import { InstallButton } from "@/components/InstallButton";

export const metadata = { title: "Get the app" };

const steps: { title: string; items: string[] }[] = [
  {
    title: "iPhone or iPad (Safari)",
    items: ["Open this site in Safari, not inside another app.", "Tap the Share button (the square with an arrow).", "Scroll down and tap Add to Home Screen, then Add."],
  },
  {
    title: "Android (Chrome)",
    items: ["Tap the Install the app button above if you see one.", "Otherwise tap the three dots in the top corner, then Install app (or Add to Home screen)."],
  },
  {
    title: "Computer (Chrome or Edge)",
    items: ["Click the Install the app button above if you see one.", "Otherwise look for the install icon at the right end of the address bar, or open the browser menu and choose Install."],
  },
];

export default function Install() {
  return (
    <>
      <PageTitle title="Get the app" sub="Put Plainfield Fantasy on your home screen." />
      <Plain>
        <p>
          This is not an App Store download. It is the same site, saved to your phone or computer so it opens in its own window with its own icon,
          like an app. It always shows the latest data, and you only enter the league password once in a while.
        </p>
      </Plain>
      <InstallButton />
      {steps.map((s) => (
        <Section key={s.title} title={s.title}>
          <ol className="list-decimal space-y-1 pl-5">
            {s.items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ol>
        </Section>
      ))}
      <p className="mt-8 text-sm text-fog">
        Want notifications? Once the app is on your home screen, open it and go to <Link href="/alerts" className="underline">Alerts</Link>.
      </p>
    </>
  );
}
