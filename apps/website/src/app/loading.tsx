export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10" aria-busy="true" aria-live="polite">
      <div className="skeleton h-56 rounded-[20px] border border-border" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="skeleton h-32 rounded-[20px] border border-border" />
        <div className="skeleton h-32 rounded-[20px] border border-border" />
        <div className="skeleton h-32 rounded-[20px] border border-border" />
      </div>
      <p className="sr-only">Loading Life OS</p>
    </main>
  );
}
