/**
 * Route guard for student portal pages.
 * Redirects to /student/login if no active student session.
 */

import { Navigate, Outlet } from "react-router-dom";
import { useStudentAuth } from "@/context/StudentAuthContext";

export function RequireStudentAuth() {
  const { session, isLoading } = useStudentAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading…</div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/student/login" replace />;
  }

  return <Outlet />;
}
