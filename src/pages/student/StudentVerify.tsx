/**
 * Student portal OTP verification page.
 * Route: /student/verify
 */

import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useStudentAuth } from "@/context/StudentAuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";

const CODE_LENGTH = 6;

export default function StudentVerify() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, isLoading, verifyOtp, error } = useStudentAuth();

  const email = (location.state as { email?: string } | null)?.email ?? "";

  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [verifying, setVerifying] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // If already logged in, redirect
  useEffect(() => {
    if (!isLoading && session) {
      navigate("/student/dashboard", { replace: true });
    }
  }, [session, isLoading, navigate]);

  // If no email was passed, go back to login
  if (!email) {
    return <Navigate to="/student/login" replace />;
  }

  const handleDigitChange = (index: number, value: string) => {
    // Only allow single digit
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    setLocalError(null);

    // Auto-advance to next input
    if (digit && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;
    const next = [...digits];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    // Focus the input after the last pasted digit
    const focusIdx = Math.min(pasted.length, CODE_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const code = digits.join("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < CODE_LENGTH) {
      setLocalError("Please enter the full 6-digit code.");
      return;
    }
    setLocalError(null);
    setVerifying(true);
    try {
      const result = await verifyOtp(email, code);
      if (result.success) {
        navigate("/student/dashboard", { replace: true });
      } else {
        setLocalError(result.message);
        setDigits(Array(CODE_LENGTH).fill(""));
        inputRefs.current[0]?.focus();
      }
    } finally {
      setVerifying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading…</div>
      </div>
    );
  }

  const displayError = localError ?? error;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border bg-card shadow-card">
        <CardHeader className="space-y-1 text-center">
          <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="h-6 w-6 text-gold" />
          </div>
          <CardTitle className="text-2xl font-bold">Enter Verification Code</CardTitle>
          <CardDescription>
            We sent a code to:<br />
            <span className="font-medium text-foreground">{email}</span>
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {displayError && (
              <div className="rounded-md bg-destructive/10 text-destructive text-sm p-3">
                {displayError}
              </div>
            )}

            {/* OTP digit inputs */}
            <div className="flex items-center justify-center gap-2" onPaste={handlePaste}>
              {digits.map((digit, i) => (
                <Input
                  key={i}
                  ref={(el) => { inputRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  className="w-11 h-12 text-center text-lg font-bold bg-accent border-border focus:border-gold"
                  disabled={verifying}
                  autoFocus={i === 0}
                />
              ))}
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Demo code: <span className="font-mono font-bold text-gold">123456</span>
            </p>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button type="submit" className="w-full gap-2" disabled={verifying || code.length < CODE_LENGTH}>
              {verifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying…
                </>
              ) : (
                "Verify & Continue"
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-2 text-muted-foreground"
              onClick={() => navigate("/student/login")}
              disabled={verifying}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Use a different email
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
