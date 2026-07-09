export function RouteLoading() {
  return (
    <div className="app-page-enter grid gap-6">
      <div className="border-b border-zinc-200 pb-5">
        <div className="premium-skeleton h-6 w-36" />
        <div className="premium-skeleton mt-4 h-10 w-full max-w-xl" />
        <div className="premium-skeleton mt-3 h-4 w-full max-w-2xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="ui-card p-4">
            <div className="premium-skeleton h-4 w-20" />
            <div className="premium-skeleton mt-4 h-10 w-24" />
            <div className="premium-skeleton mt-5 h-4 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="ui-card p-5">
            <div className="premium-skeleton h-5 w-32" />
            <div className="mt-5 grid gap-3">
              <div className="premium-skeleton h-20 w-full" />
              <div className="premium-skeleton h-20 w-full" />
              <div className="premium-skeleton h-20 w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
