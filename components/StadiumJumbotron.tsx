import type { ReactNode } from "react";

/** The housing around the live scoreboard: bezel, a dot-matrix screen and two support posts. */
export function StadiumJumbotron({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-2xl border border-chalk/15 bg-linear-to-b from-sideline to-turf p-2 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(236_232_218/0.12)] sm:p-3">
        <div className="flex items-center justify-between gap-3 px-2 pb-2 pt-1 sm:px-3">
          <p className="display text-lg uppercase tracking-[0.25em] text-bulb sm:text-xl">Plainfield Fantasy</p>
          <p className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-widest text-fog">
            <span aria-hidden className="st-pulse h-2 w-2 rounded-full bg-bulb shadow-[0_0_8px_rgb(243_182_58/0.8)]" />
            Updates every minute
          </p>
        </div>
        <div className="st-screen rounded-lg border border-black/60 px-3 pb-5 pt-3 shadow-[inset_0_0_40px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(243_182_58/0.15)] sm:px-5">
          {children}
        </div>
      </div>
      <div aria-hidden className="mx-auto flex w-1/2 justify-between">
        <span className="h-10 w-3 bg-linear-to-b from-sideline to-transparent" />
        <span className="h-10 w-3 bg-linear-to-b from-sideline to-transparent" />
      </div>
    </div>
  );
}
