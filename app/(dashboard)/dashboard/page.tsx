import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/shared/Card";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-h1 text-ink">Dashboard</h1>
      <Card>
        <div className="flex flex-col gap-4">
          <div>
            <h3 className="text-body-sm text-ink-muted">Name</h3>
            <p className="text-body font-medium text-ink">{session.user.name || "N/A"}</p>
          </div>
          <div>
            <h3 className="text-body-sm text-ink-muted">Email</h3>
            <p className="text-body font-medium text-ink">{session.user.email}</p>
          </div>
          <div>
            <h3 className="text-body-sm text-ink-muted">Status</h3>
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 mt-1">
              Verified
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
