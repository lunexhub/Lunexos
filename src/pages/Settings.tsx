import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Building2, Globe, Bell, GitBranch, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Settings() {
  const { organisation } = useAuth();
  const { theme, setTheme } = useTheme();
  const pipelineStages = organisation?.settings?.pipelineStages ?? [];
  const destinations = organisation?.settings?.destinations ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Organisation configuration
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Sun className="h-4 w-4" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Label className="text-sm font-medium text-foreground">Background</Label>
            <p className="text-xs text-muted-foreground">
              Choose a background that works for you. Text and borders stay readable in both.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 rounded-lg border-2 py-3 px-4 transition-colors",
                  theme === "light"
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground"
                )}
              >
                <Sun className="h-4 w-4" />
                <span className="text-sm font-medium">Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 rounded-lg border-2 py-3 px-4 transition-colors",
                  theme === "dark"
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground"
                )}
              >
                <Moon className="h-4 w-4" />
                <span className="text-sm font-medium">Dark</span>
              </button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Building2 className="h-4 w-4" /> Organisation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground">
                Organisation name
              </label>
              <Input
                defaultValue={organisation?.name ?? ""}
                className="bg-card border-border mt-1"
                readOnly
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Industry</label>
              <Input
                defaultValue={organisation?.industry ?? ""}
                className="bg-card border-border mt-1"
                readOnly
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Edit organisation and pipeline in onboarding or contact support.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Globe className="h-4 w-4" /> Destinations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {destinations.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No destinations configured.
                </p>
              ) : (
                destinations.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center rounded-md bg-gold/20 text-gold px-2 py-1 text-xs font-medium"
                  >
                    {d}
                  </span>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Bell className="h-4 w-4" /> Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              "Document expiry alerts (30 days)",
              "Payment overdue reminders",
              "Stage advancement",
              "New registration",
            ].map((item) => (
              <div
                key={item}
                className="flex items-center justify-between"
              >
                <span className="text-sm">{item}</span>
                <Switch defaultChecked />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-card lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <GitBranch className="h-4 w-4" /> Pipeline stages
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {pipelineStages.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No stages configured.
                </p>
              ) : (
                pipelineStages
                  .sort((a, b) => a.order - b.order)
                  .map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium text-white"
                      style={{ backgroundColor: s.colour }}
                    >
                      {s.name}
                    </span>
                  ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
