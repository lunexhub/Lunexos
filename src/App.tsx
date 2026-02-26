import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { DataProvider } from "@/context/DataContext";
import { StudentAuthProvider } from "@/context/StudentAuthContext";
import { RequireAuth } from "@/components/RequireAuth";
import { RequireStudentAuth } from "@/components/student/RequireStudentAuth";
import AppLayout from "@/components/layout/AppLayout";

const SignIn = lazy(() => import("@/pages/SignIn"));
const SignUp = lazy(() => import("@/pages/SignUp"));
const Onboarding = lazy(() => import("@/pages/Onboarding"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Candidates = lazy(() => import("@/pages/Candidates"));
const CandidateProfile = lazy(() => import("@/pages/CandidateProfile"));
const Pipeline = lazy(() => import("@/pages/Pipeline"));
const Templates = lazy(() => import("@/pages/Templates"));
const Forms = lazy(() => import("@/pages/Forms"));
const FormBuilder = lazy(() => import("@/pages/FormBuilder"));
const FormEntries = lazy(() => import("@/pages/FormEntries"));
const FillForm = lazy(() => import("@/pages/FillForm"));
const Finances = lazy(() => import("@/pages/Finances"));
const Documents = lazy(() => import("@/pages/Documents"));
const Settings = lazy(() => import("@/pages/Settings"));
const NotFound = lazy(() => import("@/pages/NotFound"));

// Student portal pages
const StudentLogin = lazy(() => import("@/pages/student/StudentLogin"));
const StudentVerify = lazy(() => import("@/pages/student/StudentVerify"));
const StudentLayout = lazy(() => import("@/pages/student/StudentLayout"));
const StudentDashboard = lazy(() => import("@/pages/student/StudentDashboard"));
const StudentDocuments = lazy(() => import("@/pages/student/StudentDocuments"));

function PageFallback() {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <div className="text-muted-foreground text-sm">Loading…</div>
    </div>
  );
}

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <DataProvider>
          <StudentAuthProvider>
          <Routes>
            <Route
              path="/signin"
              element={
                <Suspense fallback={<PageFallback />}>
                  <SignIn />
                </Suspense>
              }
            />
            <Route
              path="/signup"
              element={
                <Suspense fallback={<PageFallback />}>
                  <SignUp />
                </Suspense>
              }
            />
            <Route
              path="/onboarding"
              element={
                <Suspense fallback={<PageFallback />}>
                  <Onboarding />
                </Suspense>
              }
            />
            <Route
              path="/fill/:formId"
              element={
                <Suspense fallback={<PageFallback />}>
                  <FillForm />
                </Suspense>
              }
            />
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route
                  path="/"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <Dashboard />
                    </Suspense>
                  }
                />
                <Route
                  path="/candidates"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <Candidates />
                    </Suspense>
                  }
                />
                <Route
                  path="/candidates/:id"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <CandidateProfile />
                    </Suspense>
                  }
                />
                <Route
                  path="/pipeline"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <Pipeline />
                    </Suspense>
                  }
                />
                <Route
                  path="/templates"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <Templates />
                    </Suspense>
                  }
                />
                <Route
                  path="/finances"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <Finances />
                    </Suspense>
                  }
                />
                <Route
                  path="/documents"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <Documents />
                    </Suspense>
                  }
                />
                <Route
                  path="/forms"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <Forms />
                    </Suspense>
                  }
                />
                <Route
                  path="/forms/new"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <FormBuilder />
                    </Suspense>
                  }
                />
                <Route
                  path="/forms/:id/edit"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <FormBuilder />
                    </Suspense>
                  }
                />
                <Route
                  path="/forms/:id/entries"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <FormEntries />
                    </Suspense>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <Settings />
                    </Suspense>
                  }
                />
              </Route>
            </Route>
            {/* ── Student portal routes ── */}
            <Route
              path="/student/login"
              element={
                <Suspense fallback={<PageFallback />}>
                  <StudentLogin />
                </Suspense>
              }
            />
            <Route
              path="/student/verify"
              element={
                <Suspense fallback={<PageFallback />}>
                  <StudentVerify />
                </Suspense>
              }
            />
            <Route element={<RequireStudentAuth />}>
              <Route
                element={
                  <Suspense fallback={<PageFallback />}>
                    <StudentLayout />
                  </Suspense>
                }
              >
                <Route
                  path="/student/dashboard"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <StudentDashboard />
                    </Suspense>
                  }
                />
                <Route
                  path="/student/documents"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <StudentDocuments />
                    </Suspense>
                  }
                />
              </Route>
            </Route>

            <Route
              path="*"
              element={
                <Suspense fallback={<PageFallback />}>
                  <NotFound />
                </Suspense>
              }
            />
          </Routes>
          </StudentAuthProvider>
        </DataProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
