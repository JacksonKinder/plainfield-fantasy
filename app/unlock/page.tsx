export const metadata = { title: "Plainfield Fantasy - Enter the password" };

export default async function Unlock({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto mt-24 max-w-sm">
      <h1 className="display text-5xl text-bulb">Plainfield Fantasy</h1>
      <p className="mt-3 text-fog">This league site is private. Enter the league password to continue.</p>
      <form method="post" action="/api/unlock" className="mt-6 space-y-3">
        <input type="hidden" name="next" value={sp.next ?? "/"} />
        <label className="block">
          <span className="mb-1 block text-sm text-fog">Password</span>
          <input type="password" name="password" required autoFocus className="w-full rounded-md border border-chalk/20 bg-pitch px-3 py-2" />
        </label>
        {sp.error && (
          <p role="alert" className="text-loss">
            {sp.error === "2" ? "Too many wrong tries. Wait a few minutes, then try again." : "That password did not work. Try again."}
          </p>
        )}
        <button type="submit" className="rounded-full bg-bulb px-5 py-2 font-bold text-turf">
          Enter
        </button>
      </form>
    </div>
  );
}
