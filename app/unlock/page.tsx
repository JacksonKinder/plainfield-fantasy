import { UnlockForm } from "@/components/UnlockForm";

export const metadata = { title: "Plainfield Fantasy - Enter the password" };

export default async function Unlock({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return <UnlockForm next={sp.next ?? "/"} error={sp.error} />;
}
