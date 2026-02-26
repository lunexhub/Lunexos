/**
 * Student portal login — email entry page.
 * Route: /student/login
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useStudentAuth } from "@/context/StudentAuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, ArrowRight, Loader2 } from "lucide-react";

export default function StudentLogin() {
  const navigate = useNavigate();
  const { session, isLoading, sendOtp, error } = useStudentAuth();
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // If already logged in, redirect to dashboard
  useEffect(() => {
    if (!isLoading && session) {
      navigate("/student/dashboard", { replace: true });
    }
  }, [session, isLoading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setLocalError("Please enter your email address.");
      return;
    }
    setLocalError(null);
    setSending(true);
    try {
      const result = await sendOtp(trimmed);
      if (result.success) {
        // Navigate to verify page with email in state
        navigate("/student/verify", { state: { email: trimmed } });
      } else {
        setLocalError(result.message);
      }
    } finally {
      setSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading…</div>
      </div>
    );
  }

  if (session) return null;

  const displayError = localError ?? error;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border bg-card shadow-card">
        <CardHeader className="space-y-1 text-center">
          <div className="w-12 h-12 rounded-full gradient-gold flex items-center justify-center text-lg font-bold text-primary-foreground mx-auto mb-3">
            LX
          </div>
          <CardTitle className="text-2xl font-bold">Student Portal</CardTitle>
          <CardDescription>Sign in with your email to access your portal</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {displayError && (
              <div className="rounded-md bg-destructive/10 text-destructive text-sm p-3">
                {displayError}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="student-email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="student-email"
                  type="email"
                  placeholder="student@example.com"
                  className="pl-9"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setLocalError(null);
                  }}
                  autoFocus
                  disabled={sending}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Demo: Use any portal-enabled email (e.g. <span className="font-mono">lerato.moloi@gmail.com</span>). Code is always <span className="font-mono font-bold">123456</span>.
            </p>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full gap-2" disabled={sending}>
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending code…
                </>
              ) : (
                <>
                  Send Code
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
