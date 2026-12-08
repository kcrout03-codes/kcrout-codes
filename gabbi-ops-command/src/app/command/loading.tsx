export default function Loading() {
  return (
    <div className="min-h-screen animate-pulse" aria-busy="true" aria-label="Loading Command Center">
      <div className="h-[57px] border-b border-line bg-white" />
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-2 px-3 py-3 sm:px-6 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-[86px] rounded-xl border border-line bg-white" />
        ))}
      </div>
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6">
        <div className="h-11 border-b border-line" />
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <div className="h-80 rounded-xl border border-line bg-white" />
          <div className="h-80 rounded-xl border border-line bg-white" />
        </div>
      </div>
    </div>
  );
}
