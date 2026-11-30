// Libraries
import { AlertTriangle, KeyRound, RotateCcw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

// Assets
import BySantander from "@/assets/icons/bySantander.svg";
import CruditaLogo from "@/assets/icons/crudita.svg";

// Components
import { Button } from "@/components/ui/button";

// Libs
import {
  AUTH_ERROR_CODE,
  AUTH_ERROR_PARAM,
  type AuthErrorCode,
} from "@/lib/auth/constants";
import { getAuthToken } from "@/lib/auth/session";
import { buildUnifiedLoginUrl } from "@/lib/auth/unified-login";
import { getConfig } from "@/lib/config";
import { ROUTES } from "@/lib/routes";

/**
 * Maps each callback failure mode (set by the auth callback route handler)
 * to a user-actionable message in Spanish.
 *
 * Typing the key as AuthErrorCode means adding a new code in
 * lib/auth/constants.ts without adding a message here is a TypeScript error
 * — no more silent drift between route.ts and page.tsx.
 *
 * An unknown code (legacy link, hand-crafted URL) falls through to the
 * "waiting for auth" card; we don't surface error UI for codes we don't own.
 */
const ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  [AUTH_ERROR_CODE.AUTH_FAILED]:
    "Tu código de acceso es inválido o ya expiró. Volvé a ingresar desde el portal de Login Unificado para continuar.",
  [AUTH_ERROR_CODE.MISSING_CODE]:
    "No recibimos el código de autenticación. Volvé a ingresar desde el portal de Login Unificado para continuar.",
  [AUTH_ERROR_CODE.INVALID_CODE]:
    "El código de acceso tiene un formato inválido. Volvé a ingresar desde el portal de Login Unificado.",
  [AUTH_ERROR_CODE.SERVICE_UNAVAILABLE]:
    "No pudimos completar el ingreso porque el servicio de autenticación está temporalmente fuera de servicio. Intentá de nuevo en unos minutos.",
};

function isKnownErrorCode(value: unknown): value is AuthErrorCode {
  return (
    typeof value === "string" &&
    Object.values(AUTH_ERROR_CODE).includes(value as AuthErrorCode)
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const token = await getAuthToken();
  if (token) {
    redirect(ROUTES.SUPERVISORS);
  }

  const params = await searchParams;
  const errorParam = params[AUTH_ERROR_PARAM];
  const errorCode = isKnownErrorCode(errorParam) ? errorParam : undefined;
  const errorMessage = errorCode ? ERROR_MESSAGES[errorCode] : undefined;

  // Build the Unified Login (LRU) sign-in URL from runtime config (AppConfig
  // + env fallback). Returns null if the portal isn't configured yet.
  const config = await getConfig();
  const loginUrl = buildUnifiedLoginUrl(config);

  // No session and no error → send the user straight to the LRU portal.
  // We skip the auto-redirect when an error is present so the user actually
  // sees the failure card (otherwise they'd bounce back to LRU in a loop),
  // and when the portal URL is missing (local dev) so we don't redirect nowhere.
  if (!errorMessage && loginUrl) {
    redirect(loginUrl);
  }

  return (
    <main className="bg-muted/20 flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-12">
      <Brand />
      {errorMessage ? (
        <AuthErrorCard
          message={errorMessage}
          code={errorCode}
          loginUrl={loginUrl}
        />
      ) : (
        <WaitingForAuthCard />
      )}
    </main>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <Image src={CruditaLogo} alt="Crudita" priority />
      <Image
        src={BySantander}
        alt="by Santander Consumer"
        className="mt-1 hidden sm:block"
      />
    </div>
  );
}

function WaitingForAuthCard() {
  return (
    <section className="bg-background flex w-full max-w-md flex-col items-center gap-5 rounded-xl border p-8 text-center shadow-sm">
      <div className="bg-primary/10 rounded-full p-3">
        <KeyRound className="text-primary h-7 w-7" />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-foreground text-lg font-semibold">
          Sesión requerida
        </h1>
        <p className="text-muted-foreground text-sm">
          Ingresá desde el portal de Login Unificado para acceder a Crudita.
        </p>
      </div>
    </section>
  );
}

function AuthErrorCard({
  message,
  code,
  loginUrl,
}: {
  message: string;
  code?: string;
  loginUrl: string | null;
}) {
  // Retry sends the user back to the Login Unificado portal directly when we
  // have its URL; otherwise fall back to the home page.
  const retryHref = loginUrl ?? ROUTES.HOME;
  return (
    <section className="bg-background flex w-full max-w-md flex-col items-center gap-5 rounded-xl border border-red-200 p-8 text-center shadow-sm">
      <div className="rounded-full bg-red-100 p-3">
        <AlertTriangle className="h-7 w-7 text-red-600" />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-foreground text-lg font-semibold">
          Hubo un problema con tu ingreso
        </h1>
        <p className="text-muted-foreground text-sm">{message}</p>
      </div>
      <Button asChild size="lg" className="gap-1.5">
        <Link href={retryHref}>
          <RotateCcw className="h-4 w-4" />
          Volver a intentar
        </Link>
      </Button>
      {code ? (
        <p className="text-muted-foreground text-xs">
          Código de error: <span className="font-mono">{code}</span>
        </p>
      ) : null}
    </section>
  );
}
