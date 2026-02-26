import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { AppSidebar } from "./AppSidebar";
import { Outlet } from "react-router-dom";
import { Bell, Moon, Sun } from "lucide-react";

export default function AppLayout() {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full min-w-0">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-h-screen min-w-0">
          <header className="h-14 border-b border-border flex items-center justify-between px-4 bg-card/50 backdrop-blur-sm sticky top-0 z-10 shrink-0">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <button type="button" className="relative p-2 rounded-lg hover:bg-accent transition-colors" aria-label="Notifications">
                <Bell className="h-4 w-4 text-muted-foreground" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-destructive" />
              </button>
              <AppHeaderUser />
            </div>
          </header>
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>
          <main id="main-content" className="flex-1 p-4 md:p-6 overflow-auto overflow-x-hidden min-w-0" role="main">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

function AppHeaderUser() {
  const { user, signOut } = useAuth();
  const initials = user?.name
    ?.split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() ?? "?";

  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-full gradient-gold flex items-center justify-center text-xs font-bold text-primary-foreground">
        {initials}
      </div>
      <span className="text-sm text-muted-foreground hidden sm:block">{user?.name ?? "User"}</span>
      <button
        type="button"
        onClick={() => signOut()}
        className="text-xs text-muted-foreground hover:text-foreground hidden sm:inline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded"
        aria-label="Sign out"
      >
        Sign out
      </button>
    </div>
  );
}
