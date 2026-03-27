import { Button } from "@/components/ui/button";

export function AddBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <Button
      variant="outline"
      className="mt-2 text-xs text-muted-foreground border-dashed hover:border-primary hover:text-primary hover:bg-secondary"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
