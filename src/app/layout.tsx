import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { VersionBadge } from "@/components/shared/version-badge";
import { getConfig } from "@/lib/config";
import { santanderText } from "@/lib/fonts";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Crudita — Gestión de Puntos de Venta",
  description:
    "Sistema de gestión de Puntos de Venta, Oficiales y Supervisores",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // AppConfig FrontFeatureFlags -> showversioninfo / showsensitiveversioninfo.
  // Resolved once here (root layout wraps both the unauthenticated flow and
  // the whole dashboard) and passed down as plain booleans — getConfig()
  // is server-only, VersionBadge is a client component.
  const { flags } = await getConfig();
  const showVersionInfo = flags.showversioninfo === true;
  const showSensitiveVersionInfo = flags.showsensitiveversioninfo === true;

  return (
    <html
      lang="es"
      className={cn("font-sans", santanderText.variable)}
      suppressHydrationWarning
    >
      <body className="antialiased">
        <ThemeProvider>
          {children}
          <Toaster richColors position="top-right" />
          <VersionBadge
            showVersionInfo={showVersionInfo}
            showSensitiveVersionInfo={showSensitiveVersionInfo}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
