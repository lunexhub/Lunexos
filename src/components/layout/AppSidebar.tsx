import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  GitBranch,
  FileText,
  DollarSign,
  FolderOpen,
  Settings,
  LogOut,
  LayoutTemplate,
  Eye,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const { user, organisation, signOut } = useAuth();
  const terminology = organisation?.settings?.terminology;
  const candidatePlural = terminology?.candidatePlural ?? "Candidates";
  const pipelineLabel = terminology?.pipeline ?? "Pipeline";
  const courseLabel = terminology?.coursePlural ?? "Training";

  const navItems = [
    { title: "Dashboard", url: "/", icon: LayoutDashboard },
    { title: candidatePlural, url: "/candidates", icon: Users },
    { title: pipelineLabel, url: "/pipeline", icon: GitBranch },
    { title: "Forms", url: "/forms", icon: FileText },
    { title: "Templates", url: "/templates", icon: LayoutTemplate },
    { title: "Finances", url: "/finances", icon: DollarSign },
    { title: "Documents", url: "/documents", icon: FolderOpen },
    { title: "Settings", url: "/settings", icon: Settings },
  ];

  const initials = user?.name
    ?.split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() ?? "?";

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar">
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg gradient-gold flex items-center justify-center font-bold text-sm text-primary-foreground">
            LX
          </div>
          <div>
            <h1 className="text-sm font-bold text-sidebar-accent-foreground tracking-wide">LunexOS</h1>
            <p className="text-[10px] text-sidebar-foreground">Placement operations</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-2 py-3">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200",
                          isActive
                            ? "bg-sidebar-accent text-sidebar-link-active font-medium"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        )
                      }
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-2 rounded-lg text-sidebar-foreground text-sm">
          <div className="w-8 h-8 rounded-full gradient-gold flex items-center justify-center text-xs font-bold text-primary-foreground shrink-0">
            {initials}
          </div>
          <span className="truncate flex-1">{user?.name ?? "User"}</span>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <a href="/student/login" target="_blank" rel="noopener noreferrer">
                <Eye className="h-4 w-4 shrink-0" />
                <span>Student View</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => signOut()} className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
