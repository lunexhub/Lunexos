/**
 * Student auth context — manages student portal session.
 * Uses sessionStorage via services/studentAuth.
 */

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, type ReactNode } from "react";
import * as studentAuth from "@/services/studentAuth";
import type { Candidate } from "@/services/types";
import { getCandidateById } from "@/services/data";

interface StudentAuthContextType {
  /** The logged-in candidate record (null while loading or not authenticated). */
  candidate: Candidate | null;
  /** Session metadata (candidateId, email, loggedInAt). */
  session: studentAuth.StudentSession | null;
  isLoading: boolean;
  error: string | null;
  /** Step 1: send OTP to email. */
  sendOtp: (email: string) => Promise<{ success: boolean; message: string }>;
  /** Step 2: verify OTP code. */
  verifyOtp: (email: string, code: string) => Promise<{ success: boolean; message: string }>;
  /** Log out and clear session. */
  logout: () => void;
  /** Refresh candidate data from the data service. */
  refreshCandidate: () => Promise<void>;
}

const StudentAuthContext = createContext<StudentAuthContextType | undefined>(undefined);

export function StudentAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<studentAuth.StudentSession | null>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // On mount: try to restore session from sessionStorage
  useEffect(() => {
    const existing = studentAuth.getSession();
    if (existing) {
      setSession(existing);
      getCandidateById(existing.candidateId).then((c) => {
        setCandidate(c);
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }
  }, []);

  const sendOtp = useCallback(async (email: string) => {
    setError(null);
    const result = await studentAuth.sendOtp(email);
    if (!result.success) {
      setError(result.message);
    }
    return result;
  }, []);

  const verifyOtp = useCallback(async (email: string, code: string) => {
    setError(null);
    const result = await studentAuth.verifyOtp(email, code);
    if (result.success && result.session) {
      setSession(result.session);
      const c = await getCandidateById(result.session.candidateId);
      setCandidate(c);
    } else {
      setError(result.message);
    }
    return { success: result.success, message: result.message };
  }, []);

  const logout = useCallback(() => {
    studentAuth.clearSession();
    setSession(null);
    setCandidate(null);
    setError(null);
  }, []);

  const refreshCandidate = useCallback(async () => {
    if (!session) return;
    const c = await getCandidateById(session.candidateId);
    setCandidate(c);
  }, [session]);

  const value = useMemo<StudentAuthContextType>(
    () => ({
      candidate,
      session,
      isLoading,
      error,
      sendOtp,
      verifyOtp,
      logout,
      refreshCandidate,
    }),
    [candidate, session, isLoading, error, sendOtp, verifyOtp, logout, refreshCandidate]
  );

  return <StudentAuthContext.Provider value={value}>{children}</StudentAuthContext.Provider>;
}

export function useStudentAuth() {
  const ctx = useContext(StudentAuthContext);
  if (ctx === undefined) throw new Error("useStudentAuth must be used within StudentAuthProvider");
  return ctx;
}
