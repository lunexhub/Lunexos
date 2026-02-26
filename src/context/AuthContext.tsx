/**
 * Auth context — consumes services/auth only.
 */

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, type ReactNode } from "react";
import * as authService from "@/services/auth";
import type { User, Organisation, Session } from "@/services/types";

interface AuthContextType {
  user: User | null;
  organisation: Organisation | null;
  isLoading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: authService.SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
  updateOrgSettings: (partial: Parameters<typeof authService.updateOrgSettings>[0]) => Promise<void>;
  setOnboardingComplete: (complete: boolean) => Promise<void>;
  getIndustryOptions: () => Promise<{ key: string; name: string }[]>;
  isOnboarded: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [organisation, setOrganisation] = useState<Organisation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [u, o] = await Promise.all([authService.getCurrentUser(), authService.getCurrentOrg()]);
      setUser(u);
      setOrganisation(o);
    } catch {
      setUser(null);
      setOrganisation(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      setError(null);
      try {
        const session = await authService.signIn(email, password);
        setUser(session.user);
        setOrganisation(session.organisation);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Sign in failed");
        throw e;
      }
    },
    []
  );

  const signUp = useCallback(
    async (input: authService.SignUpInput) => {
      setError(null);
      try {
        const session = await authService.signUp(input);
        setUser(session.user);
        setOrganisation(session.organisation);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Sign up failed");
        throw e;
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
    setOrganisation(null);
    setError(null);
  }, []);

  const updateOrgSettings = useCallback(
    async (partial: Parameters<typeof authService.updateOrgSettings>[0]) => {
      const updated = await authService.updateOrgSettings(partial);
      setOrganisation(updated);
    },
    []
  );

  const setOnboardingComplete = useCallback(async (complete: boolean) => {
    const updated = await authService.setOnboardingComplete(complete);
    setOrganisation(updated);
  }, []);

  const getIndustryOptions = useCallback(() => authService.getIndustryOptions(), []);

  const isOnboarded = organisation?.onboardingComplete ?? false;

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      organisation,
      isLoading,
      error,
      signIn,
      signUp,
      signOut,
      updateOrgSettings,
      setOnboardingComplete,
      getIndustryOptions,
      isOnboarded,
    }),
    [
      user,
      organisation,
      isLoading,
      error,
      signIn,
      signUp,
      signOut,
      updateOrgSettings,
      setOnboardingComplete,
      getIndustryOptions,
      isOnboarded,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
