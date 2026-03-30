
import { redirect } from "next/navigation";
import { getAuthToken } from "@/lib/auth";
import { ROUTES } from "@/lib/routes";

export default async function HomePage() {
  const token = await getAuthToken();
  if (token) {
    redirect(ROUTES.SUPERVISORS);
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-muted-foreground text-lg">
        Esperando autenticación desde el sistema externo.
      </p>
    </div>
  );
}



