
"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CreateButtonProps {
  href: string;
  label: string;
}

export function CreateButton({ href, label }: CreateButtonProps) {
  return (
    <Button asChild size="sm" className="gap-1">
      <Link href={href}>
        <Plus className="h-4 w-4" />
        {label}
      </Link>
    </Button>
  );
}




