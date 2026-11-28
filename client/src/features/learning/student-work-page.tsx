import { useParams } from "react-router-dom";
import { BackLink } from "@/components/ui/back-link";
import { PageHero } from "@/components/ui/page-hero";
import { useAuth } from "@/features/auth/auth-context";
import { WorkList } from "./work-list";

export function StudentWorkPage({ own = false }: { own?: boolean }) {
  const params = useParams();
  const { user } = useAuth();
  const studentId = own ? undefined : params.studentId;
  const home = user?.role === "ADMIN" ? "/admin/dashboard" : "/mentor/dashboard";
  return (
    <section className="space-y-6">
      {own ? null : <BackLink to={home} label="Back to dashboard" />}
      <PageHero
        kicker={own ? "$ git status" : "$ git log --oneline student"}
        title={own ? "Your assignments" : "Student assignments"}
        description={own ? "Open a piece of work, finish it, and send it to your mentor." : "Overdue is shown from the due date. It is not stored on the assignment."}
      />
      <WorkList studentId={studentId} />
    </section>
  );
}
