# LunexOS

**The operating system for placement organisations.**

LunexOS is a universal placement and training management platform for any organisation that trains people and places them in jobs — locally or internationally. One product, any industry: beauty and wellness, nursing and healthcare, security, hospitality, construction, domestic services, or general staffing.

---

## Who it’s for

- Placement agencies and training schools  
- HR and operations teams that run pipelines, documents, and finances  
- Organisations that need one configurable system instead of industry-specific tools  

---

## What you get

- **Dashboard** — Pipeline funnel, revenue, alerts, activity feed  
- **Candidates** — List, filters, profiles with documents and payments  
- **Pipeline** — Kanban and list views, configurable stages  
- **Training school** — Courses and batches (industry-agnostic)  
- **Finances** — Payments, fees, outstanding amounts  
- **Documents** — Uploads and expiry tracking  
- **Forms** — Build and share forms; public fill link for candidates  
- **Communications** — In-app messaging  
- **Reports** — Charts and exports  
- **Settings** — Org name, pipeline stages, document types, terminology  

Everything is driven by your organisation’s config (pipeline stages, document types, labels). No hardcoded industry terms.

---

## Tech stack

- Vite 5, React 18, TypeScript 5  
- React Router 6, TanStack Query 5  
- Tailwind CSS 3, shadcn/ui (Radix UI)  
- React Hook Form, Zod, date-fns, Recharts, DND Kit, Lucide React, Sonner  

---

## Setup

```bash
npm install
npm run dev
```

Open **http://localhost:8080**

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests |

---

## Build plan and rules

See **LUNEXOS_BUILDPLAN.md** for the full build plan, phases, golden rules, and QA checklist.  
Supabase integration starts only after Phase 6 (Polish and QA) is signed off.

---

## Deploy to Vercel

1. Push the repo to GitHub
2. Import the repo in [Vercel](https://vercel.com/new)
3. Vercel auto-detects Vite — no extra config needed
4. `vercel.json` handles SPA client-side routing rewrites

---

*LunexOS — Built with intention. Designed to scale.*
