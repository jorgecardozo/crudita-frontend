
import { redirect } from "next/navigation";
import { getAuthToken } from "@/lib/auth";
import { ROUTES } from "@/lib/routes";
import { Navbar } from "@/components/shared/navbar";
import { NavigationTabs } from "@/components/shared/navigation-tabs";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = await getAuthToken();
  if (!token) {
    redirect(ROUTES.HOME);
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-6 space-y-6">
        <NavigationTabs />
        <main>{children}</main>
      </div>
    </div>
  );
}



