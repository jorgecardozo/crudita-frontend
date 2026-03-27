
// Root page — redirects to the default ABM section
import { redirect } from "next/navigation";

export default function HomePage() {
  redirect("/supervisors");
}



