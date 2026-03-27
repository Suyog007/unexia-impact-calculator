import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function SectionCard({
  id, num, title, desc, children,
}: {
  id: string;
  num: string;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <Card id={id}>
      <CardHeader className="border-b border-border px-7 flex-row items-baseline gap-3.5">
        <Badge variant="secondary" className="font-mono text-[10px] font-medium rounded px-2 py-0.5 shrink-0">
          {num}
        </Badge>
        <CardTitle className="text-[15px] font-semibold">{title}</CardTitle>
        <CardDescription className="ml-auto text-right max-w-[260px] text-[11px] font-light leading-snug">
          {desc}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-7 py-6">{children}</CardContent>
    </Card>
  );
}
