/** 详情页加载骨架：从列表点进来时立即显示页面框架，内容随后填充 */
export default function Loading() {
  const block = 'animate-pulse rounded-2xl bg-black/[0.05]';
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6" aria-busy="true">
      <div className={`mb-5 h-4 w-40 ${block}`} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-10">
        <div className={`rounded-3xl ${block}`} style={{ height: 'min(74vh, 44rem)' }} />
        <div className="space-y-5">
          <div className={`h-8 w-3/4 ${block}`} />
          <div className={`h-6 w-1/2 ${block}`} />
          <div className={`h-72 ${block}`} />
          <div className={`h-56 ${block}`} />
        </div>
      </div>
    </main>
  );
}
