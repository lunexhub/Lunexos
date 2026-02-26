/**
 * Auth service — mock implementation.
 * Session in memory only. No Supabase. No localStorage.
 */

import type { User, Organisation, Session, OrganisationSettings } from "./types";
import { MOCK_INDUSTRY_CONFIGS, getIndustryConfigByKey } from "@/data/mock-org-configs";

let currentSession: Session | null = null;

function toPipelineStages(config: { name: string; colour: string; order: number }[]) {
  return config.map((s, i) => ({
    id: `stage-${i + 1}`,
    name: s.name,
    colour: s.colour,
    order: s.order,
  }));
}

function toDocumentTypes(config: { name: string; required: boolean; hasExpiry: boolean }[]) {
  return config.map((d, i) => ({
    id: `doc-${i + 1}`,
    name: d.name,
    required: d.required,
    hasExpiry: d.hasExpiry,
  }));
}

/** Any email/password signs in; returns session with user (name from email) and demo org (onboarding complete). */
export function signIn(email: string, _password: string): Promise<Session> {
  const config = MOCK_INDUSTRY_CONFIGS[0];
  const name = email.includes("@") ? email.slice(0, email.indexOf("@")).replace(/[._]/g, " ") : email;
  const displayName = name.length ? name.charAt(0).toUpperCase() + name.slice(1) : "User";
  const org: Organisation = {
    id: "org-mock",
    name: "Demo Organisation",
    industry: config.name,
    industryKey: config.key,
    onboardingComplete: true,
    settings: {
      pipelineStages: toPipelineStages(config.pipelineStages),
      documentTypes: toDocumentTypes(config.documentTypes),
      skillCategories: config.skillCategories,
      terminology: config.terminology,
      destinations: config.destinations,
    },
    createdAt: new Date().toISOString(),
  };
  const user: User = {
    id: `user-${Date.now()}`,
    name: displayName,
    email,
    role: "admin",
    organisationId: org.id,
  };
  currentSession = {
    user,
    organisation: org,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };
  return Promise.resolve(currentSession);
}

export interface SignUpInput {
  organisationName: string;
  yourName: string;
  email: string;
  password: string;
  industryKey: string;
}

export function signUp(input: SignUpInput): Promise<Session> {
  const config = getIndustryConfigByKey(input.industryKey) ?? MOCK_INDUSTRY_CONFIGS[0];
  const org: Organisation = {
    id: `org-${Date.now()}`,
    name: input.organisationName,
    industry: config.name,
    industryKey: config.key,
    onboardingComplete: false,
    settings: {
      pipelineStages: toPipelineStages(config.pipelineStages),
      documentTypes: toDocumentTypes(config.documentTypes),
      skillCategories: config.skillCategories,
      terminology: config.terminology,
      destinations: config.destinations,
    },
    createdAt: new Date().toISOString(),
  };
  const user: User = {
    id: `user-${Date.now()}`,
    name: input.yourName,
    email: input.email,
    role: "admin",
    organisationId: org.id,
  };
  currentSession = {
    user,
    organisation: org,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };
  return Promise.resolve(currentSession);
}

export function signOut(): Promise<void> {
  currentSession = null;
  return Promise.resolve();
}

export function getCurrentUser(): Promise<User | null> {
  return Promise.resolve(currentSession?.user ?? null);
}

export function getCurrentOrg(): Promise<Organisation | null> {
  return Promise.resolve(currentSession?.organisation ?? null);
}

export function updateOrgSettings(partial: Partial<OrganisationSettings>): Promise<Organisation> {
  if (!currentSession?.organisation) {
    return Promise.reject(new Error("Not signed in"));
  }
  const next = {
    ...currentSession.organisation,
    settings: { ...currentSession.organisation.settings, ...partial },
  };
  currentSession = { ...currentSession, organisation: next };
  return Promise.resolve(next);
}

export function setOnboardingComplete(complete: boolean): Promise<Organisation> {
  if (!currentSession?.organisation) {
    return Promise.reject(new Error("Not signed in"));
  }
  const next = { ...currentSession.organisation, onboardingComplete: complete };
  currentSession = { ...currentSession, organisation: next };
  return Promise.resolve(next);
}

/** Available industry options for sign-up (key + display name). Used by SignUp page only. */
export function getIndustryOptions(): Promise<{ key: string; name: string }[]> {
  return Promise.resolve(MOCK_INDUSTRY_CONFIGS.map((c) => ({ key: c.key, name: c.name })));
}
