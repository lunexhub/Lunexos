/**
 * Student auth service — mock implementation.
 * Email-based OTP login. Session stored in sessionStorage.
 * Demo code is always "123456".
 */

import { getCandidates, updateCandidate } from "./data";
import type { Candidate } from "./types";

const DEMO_OTP = "123456";
const SESSION_KEY = "student_session";

export interface StudentSession {
  candidateId: string;
  email: string;
  loggedInAt: string;
}

/** Look up a candidate by portal email (or main email). Returns candidate if portalEnabled. */
export async function lookupByEmail(email: string): Promise<Candidate | null> {
  const candidates = await getCandidates();
  const normalised = email.trim().toLowerCase();
  const match = candidates.find((c) => {
    if (!c.portalEnabled) return false;
    const portalEmail = (c.portalEmail ?? c.email ?? "").trim().toLowerCase();
    const mainEmail = (c.email ?? "").trim().toLowerCase();
    return portalEmail === normalised || mainEmail === normalised;
  });
  return match ?? null;
}

/** Send OTP to email. For demo: always succeeds if candidate exists. */
export async function sendOtp(email: string): Promise<{ success: boolean; message: string }> {
  const candidate = await lookupByEmail(email);
  if (!candidate) {
    return { success: false, message: "Email not found. Contact your administrator." };
  }
  // In production this would send a real email/SMS.
  return { success: true, message: `We've sent a 6-digit code to ${email}` };
}

/** Verify OTP. For demo: code must equal "123456". */
export async function verifyOtp(
  email: string,
  code: string
): Promise<{ success: boolean; session: StudentSession | null; message: string }> {
  if (code !== DEMO_OTP) {
    return { success: false, session: null, message: "Invalid code. Please try again." };
  }
  const candidate = await lookupByEmail(email);
  if (!candidate) {
    return { success: false, session: null, message: "Email not found." };
  }

  const session: StudentSession = {
    candidateId: candidate.id,
    email,
    loggedInAt: new Date().toISOString(),
  };

  // Persist to sessionStorage
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));

  // Update last portal login timestamp on the candidate record
  await updateCandidate(candidate.id, { lastPortalLogin: session.loggedInAt });

  return { success: true, session, message: "Verified!" };
}

/** Restore session from sessionStorage. */
export function getSession(): StudentSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StudentSession;
  } catch {
    return null;
  }
}

/** Clear session. */
export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}
