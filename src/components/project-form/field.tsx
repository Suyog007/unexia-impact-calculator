import { Label } from "@/components/ui/label";

export function Field({
  label, required, hint, note, error, children, className, size = "default",
}: {
  label: string;
  required?: boolean;
  hint?: string;
  note?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
  size?: "default" | "sm";
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <Label className={size === "sm" ? "text-[10px] text-muted-foreground font-medium" : "text-xs"}>
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
        {hint && <span className="text-[10px] font-normal text-muted-foreground font-mono ml-1">{hint}</span>}
      </Label>
      {children}
      {error && <span className="text-[11px] text-destructive leading-snug">{error}</span>}
      {!error && note && <span className="text-[11px] text-muted-foreground leading-snug">{note}</span>}
    </div>
  );
}
