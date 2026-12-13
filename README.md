# NEXORA CRM — Advanced Multi-Role CRM & Customer Portal

Full-stack enterprise Customer Relationship Management platform built with the **MERN Stack** (**MongoDB Atlas**, **Express.js**, **React 19**, **Node.js**), **Tailwind CSS v4**, **Framer Motion**, **Recharts**, **Nodemailer (Gmail SMTP)**, and **Socket.IO**.

Designed with **4 isolated, role-based dashboards** (**Administrator**, **Sales Executive**, **Marketing Manager**, and **Customer Portal**), real-time database & Socket.IO synchronization, 6-digit Email OTP verification, Admin login access approvals, automated event emails across every module, and a responsive dark/light interface across mobile, tablet, and desktop screens.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, React Router DOM 7, Tailwind CSS v4, Framer Motion, Recharts, Lucide React, Axios, Socket.IO Client |
| **Backend** | Node.js (ESM), Express.js, Mongoose, MongoDB Atlas, Socket.IO, Nodemailer (IPv4 TLS), Multer, Express-Validator, Helmet, Express-Rate-Limit |
| **Security & Auth** | JWT (`jsonwebtoken`), Bcrypt password hashing (`bcryptjs`), SHA-256 hashed 6-digit Email OTPs, Admin Approval Gate, RBAC middleware |

---

## Project Structure

```text
nexora-crm/
├── client/
│   ├── public/
│   └── src/
│       ├── assets/            # Brand logo & CRM vector visual artwork
│       ├── components/
│       │   ├── auth/          # Responsive AuthShowcase (60fps Canvas loop + CRM preview reel)
│       │   ├── charts/        # Recharts visualizations (Revenue, Funnel, Leads, Campaigns)
│       │   ├── common/        # KpiCard, Modal, ConfirmDialog, PasswordInput, ThemeToggle, ColorThemePicker, CommandPalette, ScrollToTopButton
│       │   ├── layout/        # AppLayout, Sidebar, Header, Footer
│       │   └── portal/        # CustomerLayout, CustomerSidebar, CustomerHeader, CustomerProtectedRoute
│       ├── config/            # Role-scoped sidebar navigation & route metadata
│       ├── context/           # AuthContext, CustomerAuthContext, CrmContext (Socket.IO sync), ThemeContext, ToastContext
│       ├── data/              # Seed constants, pipeline stages, product/campaign defaults
│       ├── pages/
│       │   ├── activities/    # Customer Interactions & timeline
│       │   ├── admin/         # AdminDashboard, EmployeesPage (+ Login Approvals panel)
│       │   ├── announcements/ # Announcements & Email Broadcasts (Staff & Customer views)
│       │   ├── auth/          # LoginPage (4-role selector), RegisterPage, ForgotPasswordPage, ResetPasswordPage, UnauthorizedPage
│       │   ├── automation/    # Workflow automation triggers
│       │   ├── campaigns/     # Email Campaigns, Templates, Segments, Analytics & Email Delivery Logs
│       │   ├── customers/     # CustomersPage & CustomerProfilePage (Customer 360°)
│       │   ├── deals/         # DealsPage & DealDetailsPage
│       │   ├── followups/     # FollowupsPage (Tasks, Calls & Portal Appointments)
│       │   ├── leads/         # LeadsPage & LeadDetailsPage
│       │   ├── marketing/     # MarketingDashboard
│       │   ├── pipeline/      # Drag-and-drop Kanban PipelinePage
│       │   ├── portal/        # 11 Customer Portal pages (Overview, Profile, Enquiries, Deals, Appointments, Activities, Tickets, Notifications, Documents, Settings + Auth)
│       │   ├── products/      # Products & Services catalog
│       │   ├── reports/       # Sales Reports & CSV export
│       │   ├── sales/         # SalesDashboard
│       │   ├── settings/      # SettingsPage (Editable Profile, Change Password, SMTP, Permissions, Audit Logs) & NotificationsPage
│       │   └── support/       # Support Tickets queue & resolution notes
│       ├── routes/            # AppRoutes.jsx & ProtectedRoute.jsx
│       ├── services/          # Axios instances (api.js & customerApi.js)
│       ├── utils/             # authStorage.js, exportUtils.js, notificationLinks.js
│       ├── index.css          # Tailwind v4 theme variables, dark mode, cursor block glow & bottom-to-top animations
│       └── vite.config.js     # Proxy (/api & /socket.io -> 127.0.0.1:5001)
├── server/
│   ├── config/                # db.js (MongoDB Atlas SRV DNS + Mongoose connection)
│   ├── controllers/           # crmSyncController.js, customerAuthController.js, customerPortalController.js
│   ├── middleware/            # authMiddleware.js, uploadMiddleware.js (Multer), validateMiddleware.js
│   ├── models/                # User, CustomerAccount, Customer, Lead, Deal, Task, Ticket, Activity, Document, Notification, Announcement, EmailLog
│   ├── routes/                # crmRoutes.js, customerAuthRoutes.js, customerPortalRoutes.js
│   ├── services/              # emailService.js (IPv4-resolved Gmail SMTP + HTML templates + EmailLog)
│   ├── uploads/               # Customer Portal downloadable documents
│   ├── utils/                 # otpHelper.js & seedDatabase.js (auto-seeds all 4 roles & Sales starter workspaces)
│   └── server.js              # Express + Socket.IO entrypoint
├── .gitignore
└── README.md
```

---

## Getting Started (Windows PowerShell)

### 1. Environment Setup
Create `server/.env` from `server/.env.example`:
```env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/nexora_crm?compressors=zlib&retryWrites=true&w=majority
JWT_SECRET=your_strong_jwt_secret
JWT_EXPIRES_IN=7d
EMAIL_TEST_MODE=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_gmail@gmail.com
SMTP_PASS=your_gmail_16_char_app_password
EMAIL_FROM="NEXORA CRM <your_gmail@gmail.com>"
```
*(Optional)* Create `client/.env` from `client/.env.example`:
```env
VITE_API_URL=/api
VITE_SOCKET_URL=http://127.0.0.1:5001
VITE_APP_NAME=NEXORA CRM
VITE_APP_VERSION=1.0.0
```

### 2. Install & Run Backend (`server/`)
```powershell
cd server
npm install
npm run dev
```

### 3. Install & Run Frontend (`client/`)
```powershell
cd client
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## Default Approved Accounts (4 Dashboards)

All logins authenticate against MongoDB Atlas and issue JWT sessions.
- Selecting **Admin** on `/login` pre-fills default Admin credentials for direct sign-in (with an async Sign-In Security Alert email, plus optional **Email OTP Login**).
- **Sales Executive**, **Marketing Manager**, and **Customer Portal** require **Password + 2-Step Email OTP Verification** or **Passwordless Email OTP Login**.
- Newly registered accounts via `/register` or `/portal/register` require **6-digit Email OTP verification** AND **Admin Approval** (`/employees`) before sign-in is permitted.

| Dashboard Role | Name | Email | Password | Dashboard Route |
| :--- | :--- | :--- | :--- | :--- |
| **Admin (Primary)** | Reddi Obulesh | `reddiobulesh@gmail.com` | `Nexora@123` | `/admin/dashboard` |
| **Admin (Default)** | Elena Vance | `admin@nexoracrm.com` | `Nexora@123` | `/admin/dashboard` |
| **Sales Executive** | Marcus Sterling | `sales@nexoracrm.com` | `Nexora@123` | `/sales/dashboard` |
| **Sales Executive** | Hannah Brooks | `hannah.brooks@nexoracrm.com` | `Nexora@123` | `/sales/dashboard` |
| **Sales Executive** | Devon Patel | `devon.patel@nexoracrm.com` | `Nexora@123` | `/sales/dashboard` |
| **Marketing Manager** | Priya Nair | `marketing@nexoracrm.com` | `Nexora@123` | `/marketing/dashboard` |
| **Customer Portal** | Rachel Abbott | `customer@nexoracrm.com` | `Customer@123` | `/portal/dashboard` |

> **Email Routing Note:** In live mode (`EMAIL_TEST_MODE=false`), emails to any real external address deliver directly to that recipient's inbox. Placeholder `@nexoracrm.com` / `@nexoracrm.local` demo addresses automatically redirect to `SMTP_USER` so OTPs, approvals, enquiries, deals, appointments, tickets, and announcements can be tested across all roles cleanly.

---

## Features & Modules Overview

### Authentication, Security & Emails
- **Password + OTP / Email OTP Login**: Supports both 2-step Password + Email OTP verification and passwordless 6-digit Email OTP login (`POST /api/auth/send-login-otp` / `verify-login-otp`).
- **Registration + Admin Approval Gate**: Staff (`/register`) and Customer (`/portal/register`) sign-ups email a 6-digit registration OTP to the user and alert Administrators via email + live notification. Admins approve or reject access in `/employees`.
- **Forgot & Reset Password**: SHA-256 hashed 1-hour reset links delivered over Gmail SMTP, plus post-reset confirmation emails.
- **Remember Me & Show/Hide Password**: Persists sessions in `localStorage` when checked or `sessionStorage` when unchecked (`authStorage.js`), with `Eye`/`EyeOff` toggles on every password field.
- **Automated Event Emails Across Actions**: Real-time emails dispatch to Customers, Leads, assigned Sales Representatives, Marketing Managers, and Admins across Registrations, Approvals, Sign-In Alerts, Lead Assignments/Conversions, Deal Stages, Tasks/Appointments, Support Tickets, Campaigns, and Announcements.

### All 4 Dashboards & Pages
- **4 Interactive Dashboards**:
  - **Admin Dashboard (`/admin/dashboard`)**: Company-wide KPIs, revenue chart, conversion funnel, rep leaderboard, system activities, and follow-ups.
  - **Sales Executive Dashboard (`/sales/dashboard`)**: Assigned leads/customers/deals, quota attainment, Today's Tasks checklist, deal closing reminders, and lead priority overview *(auto-populates starter data for newly approved Sales Executives)*.
  - **Marketing Manager Dashboard (`/marketing/dashboard`)**: Marketing lead velocity, delivery/open/CTR/ROI KPIs, audience segments, and campaign tracking.
  - **Customer Portal Dashboard (`/portal/dashboard`)**: Total/active enquiries, open deals, upcoming appointments, support tickets, assigned Sales Rep card, and live notifications.
- **15 Internal Staff CRM Pages**:
  1. `Lead Management` (`/leads`, `/leads/:id`) — Full CRUD, bulk assign, duplicate detection, and 1-click **Convert to Customer + Deal**.
  2. `Customer Management` (`/customers`, `/customers/:id`) — Full CRUD & Customer 360° profile view.
  3. `Sales Pipeline` (`/pipeline`) — Interactive 6-stage Kanban board (`New Lead` → `Qualified` → `Proposal` → `Negotiation` → `Won` / `Lost`).
  4. `Deals & Opportunities` (`/deals`, `/deals/:id`) — Proposal values, probabilities, and live Customer Portal deal sync.
  5. `Products & Services` (`/products`) — Catalog pricing, SKU, and availability management.
  6. `Follow-up Management` (`/followups`) — Calls, tasks, reminders, and synced Customer Portal appointments.
  7. `Email Campaigns` (`/campaigns`) — Campaign builder, templates, segments, analytics charts, quick SMTP test, and live MongoDB `EmailLog` delivery table.
  8. `Customer Interactions` (`/activities`) — Chronological interaction logging.
  9. `Sales Reports` (`/reports`) — Analytics charts & CSV data export.
  10. `Employee Management` (`/employees`) — Admin Employee CRUD + **Login Access Approvals** queue.
  11. `Support Tickets` (`/support`) — Ticket lifecycle (`Open` → `In Progress` → `Resolved` → `Closed`) with customer email & portal sync.
  12. `Automation` (`/automation`) — Toggleable workflow triggers.
  13. `Notifications` (`/notifications`) — Category-filtered alerts that mark read and route straight to the linked module.
  14. `Announcements` (`/announcements`) — Admin broadcasts (`Normal`, `Important`, `Urgent`) pushed via Socket.IO & Gmail SMTP.
  15. `Settings & Profile` (`/settings`) — Editable personal profile (`PUT /api/auth/profile`), change password (`PUT /api/auth/change-password`), light/dark mode, SMTP test, RBAC matrix, and audit logs.
- **11 Customer Portal Pages (`/portal/*`)**:
  `Overview`, `My Profile`, `My Enquiries`, `My Deals`, `My Appointments`, `My Activities`, `Support Tickets`, `Notifications`, `Announcements`, `Documents` (upload/download), and `Account Settings`.
- **UI & Responsiveness**:
  - Light/Dark mode toggle, 5 live accent color themes, cursor hover highlighting, bottom-to-top staggered animations, `Ctrl+K` Command Palette, clickable dashboard cards & notification routing, animated login showcase (`AuthShowcase`), and responsive mobile/tablet/desktop layouts.

---

## REST API Summary

### Staff Auth, Profile & Admin Endpoints (`/api`)
- `POST /api/auth/register` · `POST /api/auth/verify-registration-otp`
- `POST /api/auth/login` · `POST /api/auth/send-login-otp` · `POST /api/auth/verify-login-otp`
- `POST /api/auth/forgot-password` · `POST /api/auth/reset-password`
- `GET /api/auth/me` · `PUT /api/auth/profile` · `PUT /api/auth/change-password`
- `GET /api/admin/approvals` · `PUT /api/admin/approvals/:type/:id`
- `GET /api/announcements` · `POST /api/announcements` · `DELETE /api/announcements/:id`

### Synced CRM & Email Endpoints (`/api`)
- `GET /api/crm/sync`
- CRUD: `/api/leads` (`bulk-assign`, `:id/convert`), `/api/customers`, `/api/deals`, `/api/tasks`, `/api/tickets`, `/api/activities`, `/api/users`
- `PUT /api/notifications/read-all` · `PUT /api/notifications/:id/read`
- `POST /api/email/send-test` · `POST /api/campaigns/dispatch` · `GET /api/email-logs`

### Customer Portal Auth & Portal Endpoints (`/api/customer`)
- `POST /api/customer/auth/register` · `POST /api/customer/auth/verify-registration-otp`
- `POST /api/customer/auth/login` · `POST /api/customer/auth/send-login-otp` · `POST /api/customer/auth/verify-login-otp`
- `POST /api/customer/auth/forgot-password` · `POST /api/customer/auth/reset-password` · `GET /api/customer/auth/me`
- `GET /api/customer/dashboard` · `PUT /api/customer/profile` · `PUT /api/customer/change-password`
- `GET/POST /api/customer/enquiries` · `GET /api/customer/deals` · `GET/POST/PUT /api/customer/appointments`
- `GET /api/customer/activities` · `GET/POST /api/customer/tickets` (`:id/feedback`)
- `GET /api/customer/notifications` · `GET /api/customer/announcements` · `GET/POST/DELETE /api/customer/documents`
