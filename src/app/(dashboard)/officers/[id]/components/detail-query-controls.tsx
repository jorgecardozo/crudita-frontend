"use client";

// Libraries
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";

export function DetailQueryControls() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("query") ?? "");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (query.trim()) params.set("query", query.trim());
    else params.delete("query");
    params.delete("page");
    const next = params.toString();
    router.push(next ? `${pathname}?${next}` : pathname, { scroll: false });
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        className="h-9 w-72 rounded-md border bg-background px-3 text-sm"
        placeholder="Buscar punto de venta..."
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button
        type="submit"
        className="h-9 cursor-pointer rounded-md bg-primary px-3 text-sm text-primary-foreground"
      >
        Buscar
      </button>
    </form>
  );
}
