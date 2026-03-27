export function InfoBox({ children, variant }: { children: React.ReactNode; variant?: "amber" }) {
  return (
    <div
      className={`rounded-r-md border-l-3 px-4 py-3 text-xs leading-relaxed mb-4 ${
        variant === "amber"
          ? "bg-amber-bg border-[#FCD34D] border-l-amber text-[#92400E]"
          : "bg-secondary border-primary/30 border-l-primary text-secondary-foreground"
      }`}
    >
      {children}
    </div>
  );
}
