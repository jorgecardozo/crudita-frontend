
"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FormPageLayoutProps {
  title: string;
  description?: string;
  backHref?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormPageLayout({
  title,
  description,
  backHref,
  children,
  className,
}: FormPageLayoutProps) {
  const router = useRouter();

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  return (
    <section className={cn("space-y-6", className)}>
      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleBack}
          aria-label="Volver"
          className="h-9 w-9"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      </div>

      {/* ── Form card ── */}
      <div className="rounded-lg border bg-card p-6 shadow-sm">
        {children}
      </div>
    </section>
  );
}




