import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Sparkles, Zap } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

const plans = [
  {
    name: "Creator",
    price: "$19",
    detail: "For solo operators building a consistent X pipeline.",
    icon: Sparkles,
    features: ["Inbox, drafts, and review", "Campaign scheduling", "Mock-safe integrations", "Local uploads"],
  },
  {
    name: "Operator",
    price: "$49",
    detail: "For advanced workflows, teams, and frequent publishing.",
    icon: Zap,
    features: ["Everything in Creator", "Provider switching", "Worker logs and audits", "Priority workflow controls"],
  },
];

const rows = [
  ["Raw input inbox", "Included", "Included"],
  ["AI draft generation", "Included", "Included"],
  ["Campaign board", "Included", "Included"],
  ["X publishing worker", "Included", "Included"],
  ["Provider management", "Basic", "Advanced"],
  ["Operational audit view", "Standard", "Expanded"],
];

export default function PricingPage() {
  return (
    <main id="main-content" className="marketing-theme min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-lg border border-zinc-900/10 bg-white/76 px-4 py-3 shadow-sm backdrop-blur-xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-950">
          <ArrowLeft className="h-4 w-4" />
          PostPilot X
        </Link>
        <ButtonLink href="/sign-in" variant="primary" size="sm">
          Start workspace
        </ButtonLink>
      </nav>

      <section className="mx-auto max-w-7xl pb-16 pt-18">
        <div className="motion-reveal max-w-3xl">
          <p className="inline-flex rounded-full border border-zinc-900/10 bg-white/70 px-3 py-1 text-xs font-bold uppercase text-zinc-600 shadow-sm">
            Pricing
          </p>
          <h1 className="mt-5 text-5xl font-semibold leading-[1.02] tracking-tight text-zinc-950 sm:text-7xl">
            Pick the operating mode that matches your publishing cadence.
          </h1>
          <p className="mt-5 text-base leading-8 text-zinc-700">
            Pricing is presented as product UI for the redesign. Checkout and subscription logic are intentionally out of scope.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          {plans.map((plan, index) => {
            const Icon = plan.icon;
            return (
              <article
                key={plan.name}
                className="motion-pop rounded-lg border border-zinc-900/10 bg-white/82 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.12)] backdrop-blur"
                style={{ animationDelay: `${index * 90}ms` }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md bg-zinc-950 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-2xl font-semibold text-zinc-950">{plan.name}</h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-600">{plan.detail}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-4xl font-semibold tabular-nums text-zinc-950">{plan.price}</p>
                    <p className="text-xs font-medium text-zinc-500">per month</p>
                  </div>
                </div>
                <div className="mt-6 grid gap-2">
                  {plan.features.map((feature) => (
                    <p key={feature} className="flex items-center gap-2 text-sm text-zinc-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {feature}
                    </p>
                  ))}
                </div>
                <ButtonLink href="/sign-in" variant={index === 1 ? "primary" : "secondary"} className="mt-6 w-full">
                  Choose {plan.name}
                </ButtonLink>
              </article>
            );
          })}
        </div>

        <div className="mt-8 overflow-hidden rounded-lg border border-zinc-900/10 bg-white/76 shadow-sm backdrop-blur">
          <div className="grid grid-cols-[1.2fr_0.8fr_0.8fr] border-b border-zinc-900/10 px-4 py-3 text-xs font-bold uppercase text-zinc-500">
            <span>Capability</span>
            <span>Creator</span>
            <span>Operator</span>
          </div>
          {rows.map(([capability, creator, operator]) => (
            <div key={capability} className="grid grid-cols-[1.2fr_0.8fr_0.8fr] border-b border-zinc-900/5 px-4 py-3 text-sm last:border-b-0">
              <span className="font-medium text-zinc-950">{capability}</span>
              <span className="text-zinc-600">{creator}</span>
              <span className="text-zinc-600">{operator}</span>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-6 rounded-lg bg-[#11141e] p-4 shadow-[0_34px_100px_rgba(2,6,23,0.24)] lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div className="p-4 text-white">
            <p className="text-sm font-bold uppercase text-blue-200">Included workspace</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">Every plan keeps the same premium command center.</h2>
            <p className="mt-4 text-sm leading-7 text-zinc-300">
              The interface scales by workflow needs, not by hiding the core product from smaller users.
            </p>
          </div>
          <Image
            src="/product-previews/product-workspace-board.png"
            alt="PostPilot X workspace screens"
            width={1536}
            height={1024}
            className="rounded-md border border-white/10"
          />
        </div>
      </section>
    </main>
  );
}
