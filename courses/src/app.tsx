import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useAuth } from "@/auth/auth-context";
import { Shell } from "@/components/shell";
import { Loading, MissingAccount } from "@/components/states";
import { AdminPage } from "@/pages/admin-page";
import { CatalogPage } from "@/pages/catalog-page";
import { CohortPage } from "@/pages/cohort-page";
import { CohortsPage } from "@/pages/cohorts-page";
import { FirstPasswordPage } from "@/pages/first-password-page";
import { JoinPage } from "@/pages/join-page";
import { LoginPage } from "@/pages/login-page";
import { ProfilePage } from "@/pages/profile-page";
import { ResetPasswordPage } from "@/pages/reset-password-page";
import { StudentPage } from "@/pages/student-page";
import { TopicPage } from "@/pages/topic-page";

function RequireAuth() {
  const { ready, person, signedIn, authError, signOut } = useAuth();
  if (!ready) return <Loading />;
  if (!person) {
    if (signedIn || authError) {
      return (
        <MissingAccount
          detail={authError ?? "Run courses/supabase/schema.sql in the Supabase SQL editor, then sign in again."}
          onSignOut={() => void signOut()}
        />
      );
    }
    return <Navigate to="/login" replace />;
  }
  if (person.mustChangePassword) return <FirstPasswordPage />;
  return <Outlet />;
}

function RequireAdmin() {
  const { person } = useAuth();
  if (person?.role !== "admin") return <Navigate to="/cohorts" replace />;
  return <Outlet />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/join/:token" element={<JoinPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Shell />}>
          <Route index element={<HomeRedirect />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="cohorts" element={<CohortsPage />} />
          <Route path="cohorts/:slug" element={<CohortPage />} />
          <Route path="cohorts/:slug/topics/:topicSlug" element={<TopicPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="admin" element={<AdminPage />} />
            <Route path="admin/catalog" element={<CatalogPage />} />
            <Route path="admin/students/:studentId" element={<StudentPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/cohorts" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}

function HomeRedirect() {
  const { person } = useAuth();
  return <Navigate to={person?.role === "admin" ? "/admin" : "/cohorts"} replace />;
}
