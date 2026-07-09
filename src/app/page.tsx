import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Layers3,
  RadioTower,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

const features = [
  {
    title: "Capture everything",
    copy: "Drop ideas, links, notes, screenshots, images, and videos into one structured inbox.",
    icon: Layers3,
  },
  {
    title: "Draft with taste",
    copy: "Generate options, polish hooks, split threads, score quality, and keep your voice consistent.",
    icon: Sparkles,
  },
  {
    title: "Schedule with control",
    copy: "Plan purpose-led campaigns, drag drafts into slots, and publish through a server-side worker.",
    icon: CalendarClock,
  },
  {
    title: "Stay auditable",
    copy: "Track provider configuration, X connectivity, worker logs, and posted URLs in one command center.",
    icon: ShieldCheck,
  },
];

const metrics = [
  ["4", "AI provider modes"],
  ["18", "product screens"],
  ["280", "character-aware drafts"],
];

export default function Home() {
  return (
    <main id="main-content" className="marketing-theme min-h-screen overflow-hidden">
      <MarketingNav />

      <section className="relative isolate flex min-h-[88dvh] items-center px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <Image
          src="/product-previews/public-auth-board.png"
          alt="PostPilot X public and sign-in interface previews"
          width={1536}
          height={1024}
          priority
          className="absolute inset-0 -z-20 h-full w-full object-cover opacity-28"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(255,250,241,0.98)_0%,rgba(255,250,241,0.86)_42%,rgba(255,250,241,0.44)_100%)]" />
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-10">
          <div className="motion-reveal max-w-4xl">
            <p className="mb-4 inline-flex rounded-full border border-zinc-900/10 bg-white/70 px-3 py-1 text-xs font-bold uppercase text-zinc-600 shadow-sm backdrop-blur">
              Premium AI content operations for X
            </p>
            <h1 className="max-w-5xl text-5xl font-semibold leading-[1.02] tracking-tight text-zinc-950 sm:text-7xl lg:text-8xl">
              Turn raw ideas into a polished publishing system.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-zinc-700 sm:text-lg">
              PostPilot X gives creators and operators a focused command center for inputs,
              AI drafts, quality review, campaign scheduling, and X publishing.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/sign-in" variant="primary">
                Start workspace
                <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/pricing" variant="secondary">
                View pricing
              </ButtonLink>
            </div>
          </div>

          <div className="motion-reveal motion-delay-2 grid max-w-3xl gap-3 sm:grid-cols-3">
            {metrics.map(([value, label]) => (
              <div key={label} className="rounded-lg border border-zinc-900/10 bg-white/72 p-4 shadow-sm backdrop-blur">
                <p className="font-mono text-3xl font-semibold tabular-nums text-zinc-950">{value}</p>
                <p className="mt-1 text-sm font-medium text-zinc-600">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="px-4 py-18 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-bold uppercase text-zinc-500">Workflow</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
                Designed like a control room, not a note app.
              </h2>
            </div>
            <Link href="/sign-in" className="inline-flex items-center gap-2 text-sm font-bold text-zinc-950 underline-offset-4 hover:underline">
              Open the app <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="motion-pop rounded-lg border border-zinc-900/10 bg-white/80 p-5 shadow-sm backdrop-blur"
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md bg-zinc-950 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-zinc-950">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-zinc-600">{feature.copy}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-4 py-18 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div className="motion-reveal">
            <p className="text-sm font-bold uppercase text-zinc-500">Product preview</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
              Dark technical workspace, light executive clarity.
            </h2>
            <p className="mt-4 text-sm leading-7 text-zinc-600">
              The authenticated product moves into a dense graphite interface with luminous status
              states, while public and authentication surfaces stay warm, spacious, and high-end.
            </p>
          </div>
          <div className="motion-pop overflow-hidden rounded-lg border border-zinc-900/10 bg-zinc-950 p-2 shadow-[0_34px_100px_rgba(2,6,23,0.34)]">
            <Image
              src="/product-previews/product-workspace-board.png"
              alt="PostPilot X dark product workspace previews"
              width={1536}
              height={1024}
              className="h-auto w-full rounded-md"
            />
          </div>
        </div>
      </section>

      <section className="px-4 pb-24 pt-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-lg bg-[#11141e] p-8 text-white shadow-[0_34px_100px_rgba(2,6,23,0.28)] sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-end">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-bold uppercase text-blue-200">
                <RadioTower className="h-4 w-4" />
                Scheduler, drafts, campaigns, integrations
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
                Build a repeatable publishing engine.
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <ButtonLink href="/sign-in" variant="primary">
                Enter workspace
              </ButtonLink>
              <ButtonLink href="/pricing" variant="secondary">
                Compare plans
              </ButtonLink>
            </div>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {["Mock-safe local development", "Encrypted provider keys", "X OAuth and worker logs"].map((item) => (
              <div key={item} className="rounded-md border border-white/10 bg-white/[0.04] p-4 text-sm text-zinc-300">
                <CheckCircle2 className="mb-3 h-4 w-4 text-emerald-300" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <MarketingFooter />
    </main>
  );
}

function MarketingNav() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 px-4 py-4 sm:px-6 lg:px-8">
      <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-lg border border-zinc-900/10 bg-white/76 px-4 py-3 shadow-sm backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-zinc-950 text-xs font-black text-white">
            PX
          </span>
          <span className="text-sm font-semibold text-zinc-950">PostPilot X</span>
        </Link>
        <div className="hidden items-center gap-6 text-sm font-medium text-zinc-600 sm:flex">
          <a href="#features" className="hover:text-zinc-950">Features</a>
          <Link href="/pricing" className="hover:text-zinc-950">Pricing</Link>
        </div>
        <ButtonLink href="/sign-in" variant="primary" size="sm">
          Sign in
        </ButtonLink>
      </nav>
    </header>
  );
}

function MarketingFooter() {
  return (
    <footer className="bg-[#080a10] px-4 py-10 text-zinc-400 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-white">PostPilot X</p>
          <p className="mt-1 text-sm">AI-powered X content manager for creators.</p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <Link href="/pricing" className="hover:text-white">Pricing</Link>
          <Link href="/sign-in" className="hover:text-white">Sign in</Link>
          <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
        </div>
      </div>
    </footer>
  );
}
