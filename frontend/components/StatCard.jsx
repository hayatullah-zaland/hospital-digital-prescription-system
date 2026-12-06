export default function StatCard({ label, value, note }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <dt className="text-sm font-medium text-slate-600">{label}</dt>
      <dd className="mt-3 text-3xl font-bold tabular-nums text-slate-900">{value.toLocaleString()}</dd>
      <dd className="mt-2 text-xs text-slate-500">{note}</dd>
    </div>
  );
}
