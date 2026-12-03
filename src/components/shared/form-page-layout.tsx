"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/design-system/button";
import { Card } from "@/components/design-system/card";
import { Typography } from "@/components/design-system/typography";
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
          <Typography variant="h1">{title}</Typography>
          {description && (
            <Typography variant="subtitle2">{description}</Typography>
          )}
        </div>
      </div>

      {/* ── Form card ── */}
      <Card>{children}</Card>
    </section>
  );
}
