# LUNEXos Build Plan
### The complete A-Z guide for building LUNEXos from scratch to production

**Product:** LUNEXos  
**Domain:** lunexos.com  
**Tagline:** The operating system for organisations that train and place people  
**Last updated:** February 2026  
**Status:** Phase 6 — Polish and QA (in progress)

---

## What Is LUNEXos

LUNEXos is **the operating system for organisations that train and place people**. 
It is a universal, industry‑agnostic platform for any organisation that runs 
training programmes and moves people into roles locally or internationally.

At its core, LUNEXos is a **template‑driven data engine** that sits on top of a 
shared domain model. Every intake of information — whether from a CSV file, an 
online form, or a staff member typing into the system — flows through 
configurable templates and into a single source of truth for each Person, 
Organisation, Programme, PlacementPipeline, Document, Payment, and Activity.

LUNEXos is NOT built for one industry. It serves:
- Beauty and wellness placement agencies
- Nursing and healthcare training colleges
- Security and protection services companies
- Hospitality and catering placement schools
- Construction and artisan training organisations
- Domestic and household services agencies
- General staffing and recruitment firms

The platform adapts to any industry through configuration. Pipeline stages, 
document types, skill categories, finance labels, and all terminology come from 
the organisation's settings — never hardcoded. Multiple departments (training, 
recruitment, finance, management, compliance) work in the same workspace and 
share the same underlying records.

---

## Core Domain Model

LUNEXos has a **shared, industry‑agnostic domain model** so that training, 
recruitment, finance, management, and compliance teams all work on the same 
underlying records instead of separate systems.

Shared domain objects:
- Person
- Organisation
- Programme
- PlacementPipeline
- Document
- Payment
- Activity

- **Person**
  - A single profile for any human the organisation interacts with: applicant, 
    student, candidate, alum, staff, trainer, or contact person.
  - Core fields: identity, contact details, demographics, tags, status, and 
    audit timestamps.
  - Role‑specific views (e.g. "candidate profile", "student view") are just 
    different lenses on the same Person record.

- **Organisation**
  - External entities such as client employers, partner schools, agencies, or 
    vendors.
  - Used for placements (who is hiring), B2B relationships, and invoicing.

- **Programme**
  - Any structured learning or preparation path: beauty school course, nursing 
    diploma, security training, hospitality programme, short workshop, etc.
  - Connects Persons to cohorts, timetables, and certification outcomes.

- **PlacementPipeline**
  - A configurable sequence of stages describing how a Person moves from 
    prospect to placed (or from enquiry to enrolled).
  - Each organisation defines its own pipelines and stages via configuration, 
    but all pipelines reference the same Person and Organisation objects.

- **Document**
  - Any file or generated artefact associated with a Person, Organisation, or 
    Programme: passports, IDs, contracts, certificates, medicals, clearances, 
    policies, terms and conditions.
  - Includes type, status, expiry, storage reference, and links back into the 
    domain model.

- **Payment**
  - Records fees, instalments, refunds, and third‑party costs attached to 
    Persons, Organisations, Programmes, or Pipelines.
  - Supports reporting such as revenue per intake, cost per placement, and 
    outstanding balances.

- **Activity**
  - Timeline of important events: communications, notes, calls, tasks, stage 
    changes, document uploads, and financial actions.
  - Shared across modules so every team sees a single history for each Person 
    or Organisation.

This domain model is the foundation for all templates, forms, CSV imports, 
reports, and automations in LUNEXos.

---

## The Golden Rules

These rules apply for the entire build. Breaking any rule is not allowed.

**Rule 1 — No Supabase until Phase 6 is approved**
Not a single Supabase import, config file, client initialisation, or SDK 
reference anywhere in the codebase until the owner explicitly says so after 
Phase 6 sign-off.

**Rule 2 — Design comes from gold-recruit-main exactly**
- Background: #0A1628 deep navy
- Primary accent: #C9A84C gold
- Same card styles, button styles, typography, spacing
- No new design decisions without owner approval
- Inter font always

**Rule 3 — No hardcoded industry terms in components**
Never write "beauty school", "GCC", "Middle East", "nurse", "security guard" 
inside a component. All such text comes from IndustryConfig in org settings.

**Rule 4 — All data goes through the service layer**
Components import from DataContext or AuthContext only.
Contexts import from src/services only.
src/services imports from src/data (mock) for now.
When Supabase arrives only src/services changes. Zero component changes.

**Rule 5 — Everything says LUNEXos**
Logo, page titles, meta tags, README, toast messages, email subjects, 
error messages. Not NipperOS. Not LunaRecruit. LUNEXos.

---

## Tech Stack

Exact same as gold-recruit-main:

| Tool | Version |
|------|---------|
| Vite | 5.x |
| React | 18.x |
| TypeScript | 5.x |
| React Router | 6.x |
| TanStack Query | 5.x |
| Tailwind CSS | 3.x |
| shadcn/ui | latest |
| Radix UI | via shadcn |
| Recharts | latest |
| React Hook Form | latest |
| Zod | latest |
| date-fns | latest |
| DND Kit | latest |
| Lucide React | latest |
| Sonner | latest |

No Supabase. No backend SDK. No external API calls until Phase 6.

---

## Folder Structure

```
Recruitment Platform Project/
├── public/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── App.css
│   ├── vite-env.d.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppLayout.tsx
│   │   │   └── AppSidebar.tsx
│   │   ├── ui/              ← all 48 shadcn components
│   │   └── NavLink.tsx
│   ├── pages/
│   │   ├── Index.tsx
│   │   ├── SignIn.tsx
│   │   ├── SignUp.tsx
│   │   ├── Onboarding.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Candidates.tsx
│   │   ├── CandidateProfile.tsx
│   │   ├── Pipeline.tsx
│   │   ├── TrainingSchool.tsx
│   │   ├── Forms.tsx
│   │   ├── FormBuilder.tsx
│   │   ├── FillForm.tsx
│   │   ├── Finances.tsx
│   │   ├── Documents.tsx
│   │   ├── Communications.tsx
│   │   ├── Reports.tsx
│   │   ├── Settings.tsx
│   │   ├── CandidatePortal.tsx
│   │   └── NotFound.tsx
│   ├── context/
│   │   ├── AuthContext.tsx
│   │   └── DataContext.tsx
│   ├── services/
│   │   ├── types.ts
│   │   ├── auth.ts
│   │   ├── data.ts
│   │   └── index.ts
│   ├── data/
│   │   ├── mock-data.ts
│   │   └── mock-org-configs.ts
│   ├── hooks/
│   │   ├── use-toast.ts
│   │   └── use-mobile.tsx
│   └── lib/
│       └── utils.ts
├── index.html
├── package.json
├── tailwind.config.ts
├── postcss.config.js
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── components.json
├── LUNEXOS_BUILDPLAN.md   ← this file
└── README.md
```

---

## Routes

| Path | Page | Auth Required | Notes |
|------|------|--------------|-------|
| /signin | SignIn | No | Redirect to / if already signed in |
| /signup | SignUp | No | Redirect to / if already signed in |
| /onboarding | Onboarding | Yes | Redirect here if onboarding not complete |
| / | Dashboard | Yes + Onboarded | |
| /candidates | Candidates | Yes + Onboarded | People directory view over Person records |
| /candidates/:id | CandidateProfile | Yes + Onboarded | Full Person profile with placement, training, documents, and finance tabs |
| /pipeline | Pipeline | Yes + Onboarded | Stage‑based view of Placement Pipelines |
| /school | TrainingSchool | Yes + Onboarded | Industry‑agnostic Programmes & Cohorts view |
| /finances | Finances | Yes + Onboarded | Fees and costs linked to Persons, Organisations, Programmes, and Pipelines |
| /documents | Documents | Yes + Onboarded | Central document vault with expiry tracking |
| /forms | Forms | Yes + Onboarded | Management UI for template‑backed forms and CSV imports |
| /forms/new | FormBuilder | Yes + Onboarded | Template‑backed form builder (front‑end of Template Engine) |
| /forms/:id/edit | FormBuilder | Yes + Onboarded | Edit existing template‑backed form |
| /communications | Communications | Yes + Onboarded | |
| /reports | Reports | Yes + Onboarded | |
| /settings | Settings | Yes + Onboarded | |
| /portal | CandidatePortal | No | Public facing |
| /fill/:formId | FillForm | No | Public facing |
| * | NotFound | No | |

---

## Template Engine & Intake Channels

LUNEXos uses a **Template Engine** to standardise how data enters the system and 
lands on the core domain model. Templates are like smart, versioned spreadsheets 
that every intake channel reuses.

- **Templates**
  - A template is a reusable schema similar to a structured spreadsheet tab: it 
    defines sections and fields, validation rules, and where each answer is 
    stored in the domain model.
  - Fields are defined by type (text, number, date, select, multi‑select, 
    checkbox, file, repeater), validation, and a destination mapping such as 
    `Person.fullName`, `PlacementPipeline.stage`, `Document.type`, or 
    `Payment.amount`.
  - Templates are versioned (v1, v2, v3) so historic submissions always match 
    the template (and field mappings) they were created from.

- **Intake Channels**
  - **CSV / Excel import**
    - Wizard flow: upload → preview → map columns to template fields → validate 
      → import.
    - Users can skip columns, auto‑match by header name, and save mappings per 
      template and organisation for future imports.
  - **Public forms**
    - Each public form is generated from a template and exposed at `/fill/:formId`.
    - Supports branding, multi‑step layouts, helper text, and consent blocks, 
      but the underlying fields and mappings always come from the template.
  - **Back‑office entry**
    - Internal users capture data using admin views generated from the same 
      template, optimised for keyboard‑first data entry and quick search.

- **Processing Pipeline**
  - All three channels go through the same validation and mapping pipeline and 
    produce the same domain objects.
  - A single submission can update multiple entities at once (e.g. Person + 
    Programme enrollment + PlacementPipeline item + Documents + Finance entries).
  - Automations (notifications, tags, status changes, document generation) are 
    triggered based on template rules and field values, not hardcoded industry 
    logic.

- **Documents & Paper Replacement**
  - Templates can define which documents should be generated from submitted 
    data (e.g. offer letters, training agreements, consent forms, completion 
    certificates).
  - Generated documents are stored as Document records linked back to Person, 
    Organisation, Programme, or Pipeline entries, replacing most manual 
    printing and scanning.

---

## Template Destinations & Analytics

Every template must declare where its data "lands" and which parts of the 
system it should update. This keeps submissions discoverable and ensures 
analytics stay in sync.

- **Primary Destination**
  - Each template has a single primary record type:
    - `Person` — creates or updates a Person (candidate, student, contact).
    - `Organisation` — creates or updates a client, partner, or vendor.
    - `Programme` — updates a programme or cohort.
    - `Standalone dataset` — survey or checklist not attached to core records.
  - For Person/Organisation/Programme:
    - Matching strategy can be configured (e.g. email, phone, passport number) 
      to decide whether to create a new record or update an existing one.
    - Templates can attach default tags such as `source:intake-form` or 
      `cohort:jan-2026` for downstream filtering.

- **Related Updates**
  - Templates can also declare side‑effects:
    - **Placement Pipeline**
      - Choose pipeline and default stage for new submissions.
      - Moving stages via template updates contributes directly to pipeline 
        stats and history.
    - **Programme / Course Enrollment**
      - Enrol a Person into a specific programme or intake.
      - Used by TrainingSchool views and training reports.
    - **Documents**
      - Mark configured document types as `Uploaded`/`Verified` and attach a 
        PDF snapshot of the submission.
    - **Finance**
      - Optionally create fee/payment entries (fixed amount or read from a 
        price field) tagged with categories such as `tuition`, `registration`, 
        or `medical`.

- **Impact on Pages & Graphs**
  - **Dashboard**
    - Candidate counts, pipeline stage summaries, expiring documents, and 
      activity feed all derive from the domain model; any template that moves a 
      Person through stages or updates documents automatically updates these 
      graphs.
  - **TrainingSchool**
    - Enrolments and cohort metrics are driven by Programme enrollment records 
      created via templates.
  - **Finances**
    - Revenue charts and summaries read from Finance entries; when templates 
      create or update these entries, the Finances graphs update without extra 
      wiring.
  - **Reports**
    - Reports can filter by template, tag, programme, or pipeline, enabling 
      questions such as "How many people from Template X progressed to Stage Y" 
      or "Revenue from forms tagged `source:GCC` vs `source:Local`."

---

## Hybrid Forms & Submissions

LUNEXos forms and imports behave as **hybrid tools**: they can act like 
spreadsheet‑style submission tables while also updating or creating Person 
records (candidates, students, contacts) in the shared domain model.

- **Submissions as spreadsheet entries**
  - Each template‑backed form has a Submissions/Entries view where every row is 
    a submission tied to a specific template version, intake channel, and 
    timestamp.
  - Teams can filter, sort, and export these rows without immediately creating 
    new Person records; the form effectively becomes a smart, versioned 
    spreadsheet inside LUNEXos.

- **Updating existing Person profiles**
  - When a template's primary destination is `Person`, it can declare one or 
    more identifier mappings (e.g. a `candidateFieldKey` or match‑on rules 
    using email, phone, ID/passport number).
  - On submission — whether via public form, back‑office entry, or CSV import 
    into that form — the processing pipeline uses these mappings to try to find 
    an existing Person.
  - If a match is found, the Person is updated in place and, if configured, 
    their PlacementPipeline stage, Programme enrollments, Documents, and 
    Payments are also updated in a single pass.

- **Creating new Person profiles from a submission row**
  - From the Submissions/Entries view, each row can be promoted to a new Person 
    via an action such as "New candidate from this row".
  - The Template Engine maps answers from that row into Person fields using the 
    same destination mappings, assigns any default tags, and (optionally) 
    places the Person into a configured pipeline and starting stage.
  - The new Person appears immediately in the Candidates page, Pipeline views, 
    and any relevant training, documents, and finance modules.

- **CSV import on Forms / Entries**
  - CSV import at the form level uploads rows as submissions to that template: 
    upload → map columns to template fields → validate → import.
  - Column headers are normalised and auto‑matched to template fields, and 
    saved mappings can be reused per template and organisation.
  - After import, the same Person‑matching logic runs: some rows update existing 
    people directly; others remain as submissions until a user chooses to 
    create a new Person from a specific row.

  - **Implementation note (Phase B mock layer)**
    - Each form carries a `columnTemplateId` and individual fields can declare a `columnKey` pointing at a templet column; submissions keep these as lightweight metadata only.
    - When a submission is applied to a Person (or a new Person is created from a row), we record the originating form, `columnTemplateId`, and populated `columnKey` values on both the Submission and Candidate records for future CSV and analytics work.
    - Future CSV import/export for Candidates and form‑level imports will reuse this same `columnTemplateId` + `columnKey` model so that spreadsheet columns, form fields, and Person updates stay aligned without hardcoded industry logic.

- **CSV import on Candidates**
  - The Candidates page has its own **Import CSV** action dedicated to bulk 
    creating Person records from external spreadsheets.
  - Instead of mapping to template fields, this flow maps headers directly to 
    Person properties via header normalisation (e.g. "First name" → 
    `firstName`, "DOB" → `dateOfBirth`).
  - Each imported row becomes a new Person in the Candidates model; the default 
    PlacementPipeline and starting stage come from organisation configuration 
    or a sensible default such as `"New"`.

- **Source awareness**
  - Person records (and analytics) can distinguish between candidates created 
    via Candidates CSV import and those created/updated via Templates + 
    Submissions, enabling clear reporting and filters without hardcoded 
    industry logic.

---

## Industries Supported

Each industry has its own IndustryConfig defining pipeline stages, document 
types, skill categories, terminology, and starter templates for common 
workflows. Organisations can mix and customise these configurations to fit 
their specific model.

1. Beauty and Wellness Placement
2. Nursing and Healthcare Placement
3. Security and Protection Services
4. Hospitality and Catering Placement
5. Construction and Artisan Placement
6. Domestic and Household Services
7. General Staffing and Recruitment

---

## Data Architecture

```
Component
  ↓ imports from
Context (AuthContext / DataContext)
  ↓ imports from
Services (src/services/auth.ts / src/services/data.ts)
  ↓ imports from (now)
Mock Data (src/data/mock-data.ts)

  ↓ imports from (Phase 6 onwards)
Supabase (replaces mock data only — services interface stays the same)
```

This means when Supabase is added:
- Zero changes to any component
- Zero changes to any context
- Only src/services/auth.ts and src/services/data.ts are updated

---

## Page-by-Page Enhancement Plan

After Phase 6, the focus shifts to **Page‑level Enhancements** (Phase 7). 
We will work page by page, starting with the most critical and behaviourally 
complex screens, then iterating across the rest of the app.

- **Approach**
  - Start with the `Candidates` page as the primary "people directory" and 
    entry point into pipelines, training, documents, and finances.
  - Apply the same pattern later to Pipeline, TrainingSchool, Finances, Forms, 
    Documents, Communications, Reports, Settings, and the Dashboard, each 
    getting its own mini‑spec and acceptance criteria.
  - Keep the existing gold-recruit design system; enhancements are about 
    behaviour, filters, and data flows, not new visual design.

- **Candidates page — high‑level goals**
  - Treat `/candidates` as the directory over Person records (candidates, 
    students, contacts), tightly integrated with the Template Engine and 
    analytics.
  - Make CSV import/export first‑class, with clear mapping rules and 
    visibility of where each Person came from (Candidates import vs 
    Templates + Submissions).
  - Ensure that actions on a Person (stage changes, training enrolments, 
    documents, payments) are immediately reflected in the Dashboard, Pipeline, 
    TrainingSchool, Finances, and Reports.

### Candidates Page — Detailed Spec

**Purpose:** Person directory view over `Person` records (candidates/students), 
with filters, search, import/export, and hooks into pipelines, templates, and 
analytics.

- **Core UX and filters**
  - Global search across key Person fields (name, email, phone, tags).
  - Stage filter backed by PlacementPipeline stages from org configuration.
  - Destination/source filters (e.g. by pipeline, programme, template, or 
    origin such as "Candidates CSV" vs "Template submission").
  - Existing layout and visual design remain aligned with gold-recruit-main; 
    this phase only adjusts behaviour, data wiring, and copy where needed.

- **Import CSV (Candidates page)**
  - Entry point for bulk creating candidates from external spreadsheets (e.g. 
    legacy CRMs or training registers).
  - Mapping strategy based on header normalisation: headers like "First name", 
    "First_Name", or "candidate first name" are normalised and mapped to 
    `firstName`; "DOB"/"Date of birth" → `dateOfBirth`; "Phone" → `phone`, etc.
  - Wizard flow: upload → preview sample rows → map columns to Person fields → 
    validate → import.
  - Each valid row becomes a new `Person` in the Candidates model; duplicate 
    detection can use simple rules (e.g. same email/phone) but full matching is 
    still handled by the service layer.
  - Default PlacementPipeline and starting stage are taken from organisation 
    configuration, falling back to a sensible default such as `"New"`.

- **Export CSV (Candidates page)**
  - Exports the **currently filtered** candidate list so teams can work offline 
  - or share with external partners.
  - Export includes key fields: name, contact details, tags, current pipeline 
    stage, linked organisation (if any), high‑level training status, and basic 
    compliance/document status.
  - Export format is stable and re‑importable where reasonable (e.g. names and 
    contacts), but not expected to round‑trip full relational data.

- **Distinguishing candidate sources**
  - Each Person record carries metadata about its origin:
    - Created via **Candidates CSV import**.
    - Created/updated via **Templates + Submissions** (public form, 
      back‑office entry, or form‑level CSV import).
  - The Candidates page can surface this origin in a column or filter so ops 
  - teams can trust what came from where without hardcoded industry labels.

- **Clicking into a candidate**
  - Clicking a candidate opens the existing CandidateProfile view, which is a 
    lens over the shared Person record.
  - From this profile, users can see and update:
    - **Pipeline** — current stage, stage history, and which template/form 
      interactions moved the candidate.
    - **Training** — programmes and cohorts the Person is enrolled in, with 
      status and key dates.
    - **Documents** — required and uploaded documents, expiry status, and 
      compliance flags.
    - **Finances** — payments, fees, and balances linked to that Person.

- **Graphs, metrics, and analytics**
  - When new candidates are imported via Candidates CSV, global counts on the 
    Dashboard and Pipeline views update immediately (using the shared 
    PlacementPipeline and Person data).
  - When template destinations move candidates between stages or enrol them 
    into Programmes, the same underlying records change, so Dashboard and 
    Pipeline charts, TrainingSchool metrics, and relevant Reports update 
    automatically.
  - Page‑level metrics on `/candidates` (e.g. total in view, by stage, by 
    origin) are driven from the same analytics model to avoid duplicate 
    calculations.

---

## Build Phases

---

### PHASE 1 — Project Initialisation
**Status:** ✅ Complete

**Goal:** Running app showing dark navy screen with gold LUNEXos logo. 
Zero errors.

**What gets built:**
- Vite + React + TypeScript project scaffolded
- All dependencies installed at exact versions from gold-recruit-main
- Tailwind config and CSS variables copied exactly
- All 48 shadcn UI components copied
- All utility hooks copied
- React Router set up with all 16 routes as placeholders
- React Query provider set up
- index.html branded as LUNEXos
- README.md created

**Deliverable:** localhost shows dark navy + gold LUNEXos text, 
zero console errors, zero TypeScript errors.

**Approval required before Phase 2:** YES

---

### PHASE 2 — Service Layer and Mock Data
**Status:** ✅ Complete

**Goal:** Complete data architecture with all types, services, mock data, 
and industry configs. No UI changes.

**What gets built:**
- src/services/types.ts — all TypeScript interfaces
- src/services/auth.ts — mock auth functions
- src/services/data.ts — all data functions returning Promises
- src/services/index.ts — re-exports
- src/data/mock-data.ts — 12 candidates, courses, payments, etc.
- src/data/mock-org-configs.ts — 7 industry configurations
- src/context/AuthContext.tsx — consumes services/auth.ts only
- src/context/DataContext.tsx — consumes services/data.ts only

**Deliverable:** App still looks like Phase 1 but all types compile, 
all service functions exist, zero TypeScript errors.

**Approval required before Phase 3:** YES

---

### PHASE 3 — Authentication and Onboarding
**Status:** ✅ Complete

**Goal:** Complete Sign In, Sign Up, and 4-step Onboarding flow 
with route protection.

**What gets built:**
- SignIn page
- SignUp page with industry selector
- Onboarding page with 4 steps
- Route protection logic
- AuthContext enhanced with onboarding state

**Onboarding steps:**
1. Welcome — uses org name
2. Configure pipeline stages — rename, add, remove, reorder
3. Configure document types — add, remove, rename
4. Ready — summary and go to dashboard

**Deliverable:** Full auth flow working. Any email/password signs in. 
Route protection working. Onboarding genuinely updates org config.

**Approval required before Phase 4:** YES

---

### PHASE 4 — Dashboard and Navigation Shell
**Status:** ✅ Complete

**Goal:** AppLayout, AppSidebar, and full Dashboard page. 
The shell every other page will use.

**What gets built:**
- AppLayout with sidebar and main content area
- AppSidebar with navigation, user info, logout
- Dashboard page fully wired to DataContext
- Mobile responsive sidebar with hamburger menu

**Rules:**
- All labels come from IndustryConfig
- All data comes from DataContext / services
- No hardcoded industry terms

**Deliverable:** Dashboard showing all stats, charts, activity feed, 
alerts panel with mock data. Sidebar navigates between placeholder pages.

**Approval required before Phase 5:** YES

---

### PHASE 5 — All Pages
**Status:** ✅ Complete

**Goal:** Every page built, wired to services, loading/empty/error 
states handled, mobile responsive.

**Pages in order — each approved individually:**

- [x] 1. Candidates list
- [x] 2. Candidate profile (all tabs)
- [x] 3. Pipeline (kanban + list)
- [x] 4. Training School (industry agnostic)
- [x] 5. Finances
- [x] 6. Documents and expiry tracker
- [x] 7. Forms list
- [x] 8. Form builder
- [x] 9. Communications
- [x] 10. Reports
- [x] 11. Settings
- [x] 12. Candidate portal
- [x] 13. Fill form public page

**Per page requirements:**
- Copied from gold-recruit-main as base
- All hardcoded industry terms removed
- All data from DataContext / services
- Loading skeleton state
- Empty state with CTA
- Error state with retry
- Responsive at 375px, 768px, 1280px

**Approval required per page:** YES — each page approved before next starts

---

### PHASE 6 — Polish and QA
**Status:** 🔄 In progress

**Goal:** Production-ready frontend. No new features. Only fixes and polish.

**QA checklist:**
- [x] All data from services layer only
- [x] No component touches mock files directly (SignUp now uses getIndustryOptions via AuthContext)
- [x] Loading states on all async operations (SignUp industry dropdown, CandidatePortal, FillForm + retry)
- [x] Empty states on all lists
- [x] Error states with retry buttons (CandidatePortal, FillForm added; others already had)
- [ ] Responsive at 375px (manual check)
- [ ] Responsive at 768px (manual check)
- [ ] Responsive at 1280px (manual check)
- [ ] Zero console errors in normal use (manual check)
- [x] Zero TypeScript errors (run `npm run build`) — verified
- [x] Zero hardcoded industry terms in components (config data only)
- [x] All text says LUNEXos

**Deliverable:** An investor, customer, or engineer can sign up, 
onboard, and explore every module. Feels like a finished product.

**Supabase integration begins ONLY after this phase is signed off.**

---

### PHASE 7 — Page-level Enhancements
**Status:** ⬜ Not started

**Goal:** Go page by page (starting with `Candidates`) to refine behaviours, 
data flows, and analytics, without changing the underlying design system or 
introducing Supabase.

**What gets built (initial focus — Candidates page):**
- Candidates page behaves as the primary Person directory over the shared 
  domain model, with search and filters that fully respect pipelines, 
  templates, and source metadata.
- Candidates CSV **Import** and **Export** flows are standardised and documented 
  as described in the Candidates Page Detailed Spec (above), including header 
  normalisation and default pipeline stage behaviour.
- CandidateProfile interactions (stage changes, programme enrolments, document 
  updates, payments) are verified to immediately reflect in Dashboard, 
  Pipeline, TrainingSchool, Finances, and Reports metrics.

**What gets built (later in this phase):**
- Per‑page enhancement specs for Pipeline, TrainingSchool, Finances, Forms, 
  Reports, Documents, Communications, Settings, and Dashboard, following the 
  same pattern as Candidates (behaviour‑first, design‑preserving).

**In scope for Phase 7:**
- Behavioural tweaks, data wiring, validation, and analytics alignment.
- Making page‑level filters and actions aware of templates, sources, and 
  domain relationships.
- Changes inside the existing React + services layer only; mock data can be 
  extended where necessary.

**Out of scope for Phase 7:**
- Supabase or any real backend integration (still starts **after** Phase 6 
  sign‑off and separate from this phase).
- New visual design systems, layout overhauls, or navigation redesign.
- Breaking changes to the established service interfaces.

---

## Phase Status Tracker

| Phase | Name | Status | Approved |
|-------|------|--------|---------|
| 1 | Project Initialisation | ✅ Complete | ⬜ |
| 2 | Service Layer and Mock Data | ✅ Complete | ⬜ |
| 3 | Authentication and Onboarding | ✅ Complete | ⬜ |
| 4 | Dashboard and Navigation Shell | ✅ Complete | ⬜ |
| 5 | All Pages | ✅ Complete | ⬜ |
| 6 | Polish and QA | 🔄 In progress | ⬜ |
| 7 | Page-level Enhancements (Candidates first) | ⬜ Not started | ⬜ |

Status key:
⬜ Not started
🔄 In progress  
✅ Complete
🔒 Approved by owner

---

## Decisions Log

Use this section to record any decisions made during the build 
that deviate from or add to the original plan.

| Date | Decision | Reason | Approved by |
|------|----------|--------|------------|
| Feb 2026 | Phase 6 polish: ErrorBoundary, skip link, theme-color, README/value prop, responsive grids (Dashboard/Finances 375px), Sign out aria-label | Co-founder pass: production readiness, a11y, first impression, no console noise (mockData window removed). | — |

---

## Notes

- Source of reference design: gold-recruit-main in workspace
- **Before Phase 6 sign-off:** Run manual responsive check (375 / 768 / 1280px) and confirm zero console errors during full flow (sign up → onboarding → dashboard → key pages). Then mark Phase 6 approved; Supabase can start.
- This document is the single source of truth
- If anything is unclear, stop and ask before building
- When in doubt, check the golden rules at the top of this file

---

*LUNEXos — The operating system for organisations that train and place people*
*Built with intention. Designed to scale.*
