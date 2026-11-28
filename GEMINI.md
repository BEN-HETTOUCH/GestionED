# GED Frontend: Electronic Document Management (React)

## Project
Frontend of a GED (Gestion Électronique des Documents) web app. Backend is Laravel (built by teammates),
so this frontend must work NOW with a mock API and later switch to the real API by changing one env var.
UI language: French. Code, comments and variable names: English.

## Stack (do not add other major libraries without asking)
React 18 + Vite (JavaScript/JSX), React Router v6, Tailwind CSS, Framer Motion, TanStack Query, Axios,
React Hook Form + Zod, react-dropzone, react-pdf, Recharts, lucide-react, sonner (toasts), MSW (mock API).
Auth state: Context API. No Redux.

## Roles (exact values)
- `super_admin`: does everything, creates departments and department admins, sees all documents,
  validates uploads of department admins, approves/rejects cross-department access requests, sees global audit.
- `admin_dept`: manages ONLY their department: creates employees, validates employees' documents,
  grants TEMPORARY access (view/edit/delete + expiry date) to employees, gets notified on every modification.
  Cannot see other departments' documents unless super_admin approves a cross-department request.
- `employe`: uploads documents (pending validation), sees only documents granted to them,
  edits only with temporary permission.

## Business rules the UI must reflect
1. Every upload needs validation from the level above (employe -> admin_dept -> super_admin). Status `pending` until validated.
2. Access for employees is temporary: always show an expiry badge ("expire dans 3 jours", red when < 3 days).
3. Every modification creates a NEW version with status `pending`; the old version stays `official`
   until the admin accepts, rejects (reason required) or reverts.
4. Departments are isolated. Cross-department access = a request that super_admin approves or rejects.

## Statuses (exact values)
Document: `draft`, `pending`, `validated`, `rejected`, `archived`
Version: `pending`, `official`, `rejected`, `superseded`

## Design system (STRICT, keep it consistent everywhere)
- Feel: modern premium SaaS (think Linear / Notion / Vercel): clean, airy, confident, professional.
- Font: "Plus Jakarta Sans" (headings) + "Inter" (body), loaded via Google Fonts.
- Colors via Tailwind theme tokens (CSS variables), never hard-coded hex in components:
  primary indigo (#4F46E5 family), accent emerald, warning amber, danger rose, neutrals slate.
  Subtle gradient on primary buttons and hero cards.
- Shapes: rounded-xl/2xl, soft layered shadows, 1px subtle borders, generous spacing (8px grid).
- Dark mode (class strategy) with a toggle; both themes must look polished.
- Subtle glassmorphism only on navbar/modals (backdrop-blur), nothing heavy.
- Icons: lucide-react only. Status badges: colored dot + soft background.

## Animation rules (Framer Motion)
- Page transitions: fade + 8px slide, 250ms.
- Lists/cards/tables: staggered entrance (40ms between items).
- Buttons/cards: hover lift (translateY -2px + shadow), press scale 0.98.
- Modals/drawers: spring animation with blurred backdrop. Sidebar collapse: animated width.
- Dashboard numbers: animated count-up. Loading: skeleton shimmer, never a bare spinner on pages.
- Notification bell: small shake when a new notification arrives.
- Respect `prefers-reduced-motion`. Animations must never block interaction or feel slow (max 300ms).

## Code rules
- Folder structure: src/{api,components/{ui,layout,documents,folders,validation,access,notifications},pages/{auth,shared,admin-dept,super-admin},hooks,context,routes,utils,constants,mocks}
- Every data screen has 3 states: loading (skeleton), empty (EmptyState with illustration/icon + CTA), error (retry).
- Frontend only hides/shows UI by role (utils/can.js); real security is the backend's job.
- All API calls go through src/api/*.js using one axios instance. `VITE_USE_MOCK=true` enables MSW. `VITE_API_URL` is the real base URL.
- API response shape: { data, message, errors }.
- Components small and reusable; no file over ~250 lines. Accessible (labels, focus rings, keyboard nav).
- Never use dangerouslySetInnerHTML. Do not store sensitive data in localStorage beyond the token (isolated in one auth util).
- After each task: make sure `npm run build` passes, and summarize what you created.