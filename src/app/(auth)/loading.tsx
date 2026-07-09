export default function Loading() {
  return (
    <main className="marketing-theme min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100dvh-3rem)] max-w-7xl items-center gap-8 lg:grid-cols-[1fr_440px]">
        <div>
          <div className="premium-skeleton h-12 w-12 bg-zinc-900/10" />
          <div className="premium-skeleton mt-8 h-16 w-full max-w-2xl bg-zinc-900/10" />
          <div className="premium-skeleton mt-4 h-5 w-full max-w-xl bg-zinc-900/10" />
          <div className="premium-skeleton mt-8 aspect-video w-full max-w-3xl bg-zinc-900/10" />
        </div>
        <div className="rounded-lg border border-zinc-900/10 bg-white/76 p-6 shadow-sm">
          <div className="premium-skeleton h-5 w-32 bg-zinc-900/10" />
          <div className="premium-skeleton mt-6 h-11 w-full bg-zinc-900/10" />
          <div className="premium-skeleton mt-4 h-11 w-full bg-zinc-900/10" />
          <div className="premium-skeleton mt-5 h-11 w-full bg-zinc-900/10" />
        </div>
      </div>
    </main>
  );
}
