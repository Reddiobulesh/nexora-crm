# NEXORA CRM — Advanced Customer Relationship Management

Full-stack enterprise CRM platform built with the MERN stack (MongoDB, Express.js, React, Node.js), Tailwind CSS, Framer Motion, Recharts, Nodemailer, Node-cron, and Socket.IO.

## Project Structure

```text
advanced-crm/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   ├── charts/
│   │   │   └── forms/
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   ├── admin/
│   │   │   ├── sales/
│   │   │   ├── marketing/
│   │   │   ├── leads/
│   │   │   ├── customers/
│   │   │   ├── pipeline/
│   │   │   ├── deals/
│   │   │   ├── products/
│   │   │   ├── followups/
│   │   │   ├── campaigns/
│   │   │   ├── activities/
│   │   │   ├── reports/
│   │   │   ├── support/
│   │   │   ├── automation/
│   │   │   └── settings/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── jobs/
│   ├── utils/
│   ├── .env.example
│   ├── server.js
│   └── package.json
├── .gitignore
└── README.md
```

## Getting Started (Windows PowerShell)

### 1. Client
```powershell
cd client
npm install
npm run dev
```

### 2. Server
```powershell
cd server
npm install
npm run dev
```

Configure `server/.env` based on `server/.env.example` (set `MONGO_URI`, `JWT_SECRET`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_TEST_MODE=false` for live Gmail SMTP delivery).

---

## Default Approved Accounts (All Dashboards)

All logins require **real-time backend authentication** (MongoDB + JWT). Selecting **Admin** on `/login` pre-fills the default Administrator email/password (`admin@nexoracrm.com` / `Nexora@123`) for immediate sign-in (with an async Sign-In Alert email, or optional **Email OTP Login**). Sales Executive, Marketing Manager, and Customer logins enforce **2-Step Email OTP Verification** or **Passwordless Email OTP Login**, and newly created accounts via `/register` or `/portal/register` require **Email OTP verification** AND **Admin Approval** (`Employees -> Login Access Approvals`) before sign-in is allowed.

| Dashboard Role | Name | Email | Password | Portal Path |
| :--- | :--- | :--- | :--- | :--- |
| **Admin (Primary)** | Reddi Obulesh | `reddiobulesh@gmail.com` | `Nexora@123` | `/admin/dashboard` |
| **Admin (Seeded)** | Elena Vance | `admin@nexoracrm.com` | `Nexora@123` | `/admin/dashboard` |
| **Sales Executive** | Marcus Sterling | `sales@nexoracrm.com` | `Nexora@123` | `/sales/dashboard` |
| **Sales Executive** | Hannah Brooks | `hannah.brooks@nexoracrm.com` | `Nexora@123` | `/sales/dashboard` |
| **Sales Executive** | Devon Patel | `devon.patel@nexoracrm.com` | `Nexora@123` | `/sales/dashboard` |
| **Marketing Manager** | Priya Nair | `marketing@nexoracrm.com` | `Nexora@123` | `/marketing/dashboard` |
| **Customer Portal** | Rachel Abbott | `customer@nexoracrm.com` | `Customer@123` | `/portal/dashboard` |

> **Note on Email Routing**: In live mode (`EMAIL_TEST_MODE=false`), emails to any real external address go directly to that recipient's inbox. Placeholder `@nexoracrm.com` demo accounts automatically redirect to your configured `SMTP_USER` inbox (`reddiobulesh@gmail.com`) so OTPs, approvals, enquiries, deals, appointments, tickets, and announcements can be tested across all roles cleanly.

---

## Security & Real-Time Email Features

- **Real-Time Authentication Only**: Unauthenticated demo bypasses are disabled. Every session issues a verified JWT token stored in `localStorage` (when **Remember me** is checked) or `sessionStorage` (when unchecked).
- **Show / Hide Password**: Eye toggle on all Login, Registration, Reset Password, and Change Password forms.
- **2-Step Login Verification + OTP Login**: Sign in with **Password + Email OTP** or **Passwordless Email OTP Login**, followed by a real-time **Verified Sign-In Security Alert** email.
- **Registration Email OTP + Admin Approval**: Staff (`/register`) and Customer (`/portal/register`) sign-ups send a 6-digit registration OTP to the user AND alert Administrators by email & live notification. Admins approve or reject access in `/employees`.
- **Announcements & Email Broadcasts**: Admins publish priority announcements in `/announcements` targeting Staff, Customers, or Everyone—pushing live Socket.IO notifications and emailing approved recipients.
- **Theme & UI Effects**: Dark/Light mode toggle, 5 interactive accent themes, interactive cursor highlight glow, scroll-to-top button, and Framer Motion transitions across all 4 dashboards.
