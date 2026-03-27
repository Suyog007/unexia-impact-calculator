import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

export function RemoveBtn({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="outline"
      size="icon-sm"
      className="mt-5 shrink-0 text-muted-foreground hover:text-destructive hover:border-destructive hover:bg-destructive/5"
      onClick={onClick}
    >
      <X className="size-3.5" />
    </Button>
  );
}
