// Libraries
import { redirect } from "next/navigation";

// Components
import { Sidebar } from "@/components/shared/sidebar";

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
    <div className="min-h-screen bg-background lg:pl-20">
      <Sidebar user={user} />
      {/* flex min-h-screen flex-col (not a plain block): lets a page's own
          content -- specifically the points-of-sale/officers/supervisors
          table -- grow via flex-1 to fill whatever extra height min-h-screen
          adds beyond the content's natural size, instead of leaving that
          space as blank page below a short table. Pages that don't opt in
          (edit forms, etc.) render exactly as before: flex-1 on <main>
          doesn't force their content taller than it naturally is. */}
      <div className="container mx-auto flex min-h-screen flex-col px-4 py-6">
        <main className="flex flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
