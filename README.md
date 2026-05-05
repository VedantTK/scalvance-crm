# NexusCRM — Production-Grade Multi-Tenant CRM SaaS

NexusCRM is a modern, high-performance, multi-tenant CRM SaaS designed for businesses to manage clients, finances, employees, and tasks with strict data isolation.

## 🚀 Features

- **Multi-Tenant Architecture**: Robust data isolation at the database level using `tenant_id`.
- **RBAC (Role-Based Access Control)**: Hierarchy-based roles (Superadmin, Admin, Manager, Employee).
- **Client Management**: CRM dashboard with categorization (Lead, Active, Inactive).
- **Finance Module**: Invoice tracking, revenue summaries, and payment status management.
- **Task Management**: Kanban board and list views with assignee and priority tracking.
- **Employee Management**: Manage team members and their access levels.
- **Scheduling System**: Interactive calendar for events and deadlines.
- **Security**: JWT-based authentication with refresh tokens and password hashing.
- **DevOps Ready**: Fully containerized with Docker and Postgres.
- **Themes**: Modern dark-purple aesthetic inspired by premium SaaS platforms.

## 🛠 Tech Stack

- **Backend**: FastAPI (Python), SQLAlchemy, PostgreSQL, Alembic, Pydantic.
- **Frontend**: Next.js 14 (TypeScript), Tailwind CSS, Lucide Icons, Recharts, React Hot Toast.
- **Infrastructure**: Docker, Docker Compose.

---

## 🚦 Getting Started

### Prerequisites

- Docker and Docker Compose installed.

### Fast Track (Docker Compose)

1. **Clone the repository** (if not already in the project folder).
2. **Setup environment variables**:
   ```bash
   cp .env.example .env
   ```
3. **Launch the services**:
   ```bash
   docker-compose up --build
   ```

The services will automatically:
- Start PostgreSQL.
- Run database migrations (`alembic upgrade head`).
- Seed the database with demo data (`seed.py`).
- Start the FastAPI backend on `http://localhost:8000`.
- Start the Next.js frontend on `http://localhost:3000`.

---

## 🔑 Demo Credentials

Once the setup is complete, you can log in with these pre-seeded accounts:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Superadmin** | `admin@acme.corp` | `Demo@1234` |
| **Manager** | `manager@acme.corp` | `Demo@1234` |
| **Employee** | `staff@acme.corp` | `Demo@1234` |

*Note: There are two tenants seeded: "Acme Corp" and "Globex Inc".*

---

## 📂 Project Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── models/       # SQLAlchemy models
│   │   ├── routers/      # API endpoints
│   │   ├── schemas/      # Pydantic validation
│   │   ├── utils/        # Auth, Backup, Security
│   │   └── main.py       # FastAPI Entrypoint
│   ├── alembic/          # Database migrations
│   ├── seed.py           # Demo data seeder
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/          # Next.js 14 App Router pages
│   │   ├── components/   # UI components (Sidebar, TopBar)
│   │   ├── lib/          # API Client & Auth Context
│   │   └── styles/       # Design system (globals.css)
│   └── Dockerfile
└── docker-compose.yml
```

---

## 💾 Backup & Restore

Backups are stored in the `./backups` directory on the host machine.

- **Create Backup**: Access the `/admin` panel as a Superadmin and click "Backup Now".
- **Restore**: Select a backup from the administrator panel and click "Restore".

---

## 📡 API Documentation

Once the backend is running, interactive API docs are available at:
- **Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Redoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## ⚖️ Multi-Tenancy Details

Data isolation is enforced via SQLAlchemy's `before_flush` or explicit filtering in routers. Every table (except `Tenant`) includes a `tenant_id`.
- Users can only see data belonging to their `tenant_id`.
- The `tenant_id` is extracted from the JWT token on every request.
