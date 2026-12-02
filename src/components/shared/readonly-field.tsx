import { Typography } from "@/components/design-system/typography";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ReadonlyFieldProps {
  label: string;
  value: string;
  className?: string;
}

export function ReadonlyField({ label, value, className }: ReadonlyFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-muted-foreground text-xs">{label}</Label>
      <Typography
        variant="body1"
        className="rounded-md border bg-muted/50 px-3 py-2"
      >
        {value || "—"}
      </Typography>
    </div>
  );
}
