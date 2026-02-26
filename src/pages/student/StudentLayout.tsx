/**
 * Shared layout for all authenticated student portal pages.
 * Provides a header with student info and logout button.
 */

import { Outlet, useNavigate, NavLink } from "react-router-dom";
import { useStudentAuth } from "@/context/StudentAuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, LayoutDashboard, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export default function StudentLayout() {
  const { candidate, logout } = useStudentAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/student/login", { replace: true });
  };

  const c = candidate;
  const initials = c
    ? `${(c.firstName?.[0] ?? "").toUpperCase()}${(c.lastName?.[0] ?? "").toUpperCase()}` || "??"
    : "??";

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full gradient-gold flex items-center justify-center text-xs font-bold text-primary-foreground shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {c ? `${c.firstName} ${c.lastName}` : "Student Portal"}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {c?.destination ? `📍 ${c.destination}` : "LunexOS Student Portal"}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto flex items-center gap-1 px-4">
          <NavLink
            to="/student/dashboard"
            className={({ isActive }) =>
              cn(
                "flex items-center gap-2 px-3 py-2.5 text-sm font-medium border-b-2 transition-colors",
                isActive
                  ? "border-gold text-gold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )
            }
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </NavLink>
          <NavLink
            to="/student/documents"
            className={({ isActive }) =>
              cn(
                "flex items-center gap-2 px-3 py-2.5 text-sm font-medium border-b-2 transition-colors",
                isActive
                  ? "border-gold text-gold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )
            }
          >
            <FileText className="h-4 w-4" />
            Documents
          </NavLink>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
