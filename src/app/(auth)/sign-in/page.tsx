import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { AuthPanel } from "@/components/forms/auth-panel";

export default async function SignInPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main id="main-content" className="marketing-theme min-h-screen overflow-hidden px-4 py-6 text-zinc-950 sm:px-6 lg:px-8">
      <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-lg border border-zinc-900/10 bg-white/76 px-4 py-3 shadow-sm backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-zinc-950 text-xs font-black text-white">
            PX
          </span>
          <span className="text-sm font-semibold text-zinc-950">PostPilot X</span>
        </Link>
        <Link href="/pricing" className="text-sm font-semibold text-zinc-600 hover:text-zinc-950">
          Pricing
        </Link>
      </nav>

      <div className="mx-auto grid min-h-[calc(100dvh-6rem)] w-full max-w-7xl items-center gap-8 py-12 lg:grid-cols-[1fr_440px]">
        <section className="motion-reveal">
          <div className="mb-8 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 via-violet-500 to-amber-400 text-sm font-black text-white shadow-[0_18px_40px_rgba(59,130,246,0.22)]">
              PX
            </span>
            <div>
              <p className="text-sm font-semibold">PostPilot X</p>
              <p className="text-xs text-zinc-500">Premium AI content operations</p>
            </div>
          </div>
          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.02] tracking-tight text-zinc-950 sm:text-7xl">
            Step into the command center.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-zinc-700">
            A focused creator workspace for collecting inputs, generating drafts, reviewing
            quality, planning your calendar, and publishing through a server-side scheduler.
          </p>
          <div className="mt-8 overflow-hidden rounded-lg border border-zinc-900/10 bg-zinc-950 p-2 shadow-[0_34px_100px_rgba(2,6,23,0.28)]">
            <Image
              src="/product-previews/product-workspace-board.png"
              alt="PostPilot X product workspace preview"
              width={1536}
              height={1024}
              priority
              className="rounded-md"
            />
          </div>
          <div className="mt-6 grid max-w-3xl gap-3 sm:grid-cols-3">
            {["Inbox to drafts", "Approval-first scheduling", "Mock-safe integrations"].map((item, index) => (
              <div
                key={item}
                className="motion-pop rounded-lg border border-zinc-900/10 bg-white/78 p-4 text-sm font-medium shadow-sm backdrop-blur"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                {item}
              </div>
            ))}
          </div>
        </section>
        <AuthPanel />
      </div>
    </main>
  );
}
