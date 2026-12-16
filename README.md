# NetPulse NMS — Full Stack Network Management System

A complete, production-ready **Network Management System (NMS)** built with **React, Tailwind CSS, Recharts, Lucide Icons, Node.js, Express.js, MongoDB, Mongoose, and JWT Authentication**.

---

## Project Structure

```text
network-management-system/
├── backend/
│   ├── config/             # MongoDB connection & embedded dev fallback
│   ├── controllers/        # Business logic for auth, devices, routers, switches, IPs, monitoring, alerts, reports, users, settings
│   ├── middleware/         # JWT auth, RBAC role authorization, validation, centralized error handling
│   ├── models/             # Mongoose schemas (User, Device, Router, Switch, NetworkInterface, IpAddress, NetworkTraffic, Alert, Report, SystemSetting)
│   ├── routes/             # REST API route definitions
│   ├── utils/              # Database seeder, JWT token generator, live telemetry engine
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/     # Reusable Layout, Sidebar, StatCard, StatusBadge, Modal, ProtectedRoute, ErrorBanner, LoadingSpinner
    │   ├── context/        # AuthContext (JWT session + RBAC), ThemeContext (Light/Dark mode)
    │   ├── pages/          # Login, Register, ForgotPassword, Dashboard, Devices, Routers, Switches, Monitoring, IPAM, Topology, Alerts, Reports, Users, Settings
    │   ├── services/       # Axios API client with token interceptors
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── .env
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## Default Login Accounts (Seeded Automatically)

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@netpulse.io` | `Password123!` | Full access including User Management, Device/Router/Switch CRUD, Settings |
| **Network Admin** | `netadmin@netpulse.io` | `Password123!` | Infrastructure CRUD, Alerts, Reports, System Thresholds |
| **Regular User** | `user@netpulse.io` | `Password123!` | Read-only monitoring, topology, reports export, personal settings |

---

## Setup & Installation

### Prerequisites
- **Node.js** v18+
- **MongoDB** (Local `mongod` on port `27017` or MongoDB Atlas URI).  
  *Note: In development, if no local MongoDB daemon is running and `USE_MEMORY_DB_FALLBACK=true` is set in `backend/.env`, the backend automatically starts an embedded `MongoMemoryServer` instance and seeds sample data so you can run immediately.*

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
The API runs on `http://localhost:5000`.  
To manually re-seed the database:
```bash
npm run seed
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The React dashboard runs on `http://localhost:5173`.

---

## REST API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/change-password`
- **Dashboard**: `GET /api/dashboard`
- **Devices**: `GET/POST /api/devices`, `GET/PUT/DELETE /api/devices/:id`, `POST /api/devices/:id/ping`, `GET /api/devices/topology`
- **Routers & Interfaces**: `GET/POST /api/routers`, `GET/PUT/DELETE /api/routers/:id`, `POST /api/routers/:id/interfaces`, `PUT/DELETE /api/routers/:id/interfaces/:ifaceId`
- **Switches & VLANs**: `GET/POST /api/switches`, `GET/PUT/DELETE /api/switches/:id`, `PUT /api/switches/:id/ports/:portNumber`, `POST/DELETE /api/switches/:id/vlans`
- **IP Management**: `GET/POST /api/ips`, `PUT/DELETE /api/ips/:id`
- **Monitoring**: `GET /api/monitoring`, `POST /api/monitoring/sample`
- **Alerts**: `GET/POST /api/alerts`, `PUT /api/alerts/:id/acknowledge`, `PUT /api/alerts/:id/resolve`, `PUT /api/alerts/acknowledge-all`, `DELETE /api/alerts/:id`
- **Reports**: `GET /api/reports`, `GET /api/reports/:id`, `POST /api/reports/generate`, `DELETE /api/reports/:id`
- **Users**: `GET/POST /api/users`, `GET/PUT/DELETE /api/users/:id`
- **Settings**: `GET/PUT /api/settings`
