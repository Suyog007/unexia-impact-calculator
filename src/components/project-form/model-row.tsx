export function ModelRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex justify-between font-mono text-[11px] py-1.5 border-b border-white/5 last:border-b-0">
      <span className="text-white/40">{label}</span>
      <span className={value ? "text-cyan" : "text-white/20 italic"}>
        {value ?? "\u2026"}
      </span>
    </div>
  );
}
