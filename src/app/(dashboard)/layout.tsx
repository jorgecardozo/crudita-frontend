// Libraries
import { redirect } from "next/navigation";

// Components
import { Navbar } from "@/components/shared/navbar";
import { NavigationTabs } from "@/components/shared/navigation-tabs";

// Libs
import { getAuthToken, getSessionUser } from "@/lib/auth/session";
import { ROUTES } from "@/lib/routes";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = await getAuthToken();
  if (!token) {
    redirect(ROUTES.HOME);
  }

  const user = await getSessionUser();

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />
      <div className="container mx-auto px-4 py-6 space-y-6">
        <NavigationTabs />
        <main>{children}</main>
      </div>
    </div>
  );
}
