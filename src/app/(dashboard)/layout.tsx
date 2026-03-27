
// TODO: Add auth check

import { Navbar } from "@/components/shared/navbar";
import { NavigationTabs } from "@/components/shared/navigation-tabs";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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



