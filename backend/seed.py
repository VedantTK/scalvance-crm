"""
Seed script to populate demo data for development and testing.
Run: python seed.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import uuid
from datetime import datetime, date, timedelta
from app.database import SessionLocal, engine
from app.models import *
from app.utils.security import hash_password


def seed():
    db = SessionLocal()
    try:
        print("🌱 Seeding database...")

        # Helper to avoid duplicates
        def get_or_create_tenant(domain, **kwargs):
            obj = db.query(Tenant).filter_by(domain=domain).first()
            if not obj:
                obj = Tenant(domain=domain, **kwargs)
                db.add(obj)
                db.flush()
            return obj

        def get_or_create_user(email, **kwargs):
            obj = db.query(User).filter_by(email=email).first()
            if not obj:
                obj = User(email=email, **kwargs)
                db.add(obj)
            return obj

        def get_or_create_group(name, tenant_id):
            obj = db.query(Group).filter_by(name=name, tenant_id=tenant_id).first()
            if not obj:
                obj = Group(id=str(uuid.uuid4()), name=name, tenant_id=tenant_id)
                db.add(obj)
                db.flush()
            return obj

        # === SUPER ADMIN TENANT ===
        super_tenant = get_or_create_tenant(
            domain="platform.admin",
            id=str(uuid.uuid4()),
            name="Platform Admin",
            plan=TenantPlan.enterprise,
            is_active=True,
            max_users=999,
        )

        super_admin = get_or_create_user(
            email="superadmin@crm.io",
            id=str(uuid.uuid4()),
            tenant_id=super_tenant.id,
            hashed_password=hash_password("SuperAdmin@123"),
            full_name="Super Admin",
            role=UserRole.superadmin,
        )

        # === DEMO TENANT 1: Acme Corp ===
        tenant1 = get_or_create_tenant(
            domain="acme.corp",
            id=str(uuid.uuid4()),
            name="Acme Corporation",
            plan=TenantPlan.pro,
            is_active=True,
            max_users=50,
        )

        # Groups for Acme Corp
        group_sales = get_or_create_group("Sales", tenant1.id)
        group_hr = get_or_create_group("HR", tenant1.id)
        group_finance = get_or_create_group("Finance", tenant1.id)
        group_marketing = get_or_create_group("Marketing", tenant1.id)

        admin1 = get_or_create_user(
            email="admin@acme.corp",
            id=str(uuid.uuid4()),
            tenant_id=tenant1.id,
            hashed_password=hash_password("Demo@1234"),
            full_name="Alice Johnson",
            role=UserRole.admin,
            phone="+1-555-0101",
        )
        manager1 = get_or_create_user(
            email="manager@acme.corp",
            id=str(uuid.uuid4()),
            tenant_id=tenant1.id,
            group_id=group_sales.id,
            hashed_password=hash_password("Demo@1234"),
            full_name="Bob Smith",
            role=UserRole.manager,
            phone="+1-555-0102",
        )
        emp1 = get_or_create_user(
            email="emp1@acme.corp",
            id=str(uuid.uuid4()),
            tenant_id=tenant1.id,
            group_id=group_sales.id,
            hashed_password=hash_password("Demo@1234"),
            full_name="Carol Davis",
            role=UserRole.employee,
            phone="+1-555-0103",
        )
        db.flush()

        # Clients for Tenant 1
        clients_data = [
            {"name": "Tech Innovators Ltd", "email": "contact@techinnovators.com", "phone": "+1-555-1001", "company": "Tech Innovators Ltd", "status": ClientStatus.active},
            {"name": "Global Solutions Inc", "email": "hello@globalsolutions.com", "phone": "+1-555-1002", "company": "Global Solutions Inc", "status": ClientStatus.active},
            {"name": "NextGen Startup", "email": "info@nextgen.io", "phone": "+1-555-1003", "company": "NextGen Startup", "status": ClientStatus.lead},
            {"name": "Legacy Systems Corp", "email": "support@legacy.com", "phone": "+1-555-1004", "company": "Legacy Systems Corp", "status": ClientStatus.inactive},
            {"name": "DataFlow Analytics", "email": "sales@dataflow.ai", "phone": "+1-555-1005", "company": "DataFlow Analytics", "status": ClientStatus.lead},
        ]
        client_objs = []
        for cd in clients_data:
            c = Client(id=str(uuid.uuid4()), tenant_id=tenant1.id, **cd)
            db.add(c)
            client_objs.append(c)
        db.flush()

        # Payments for Tenant 1
        payments_data = [
            {"client_id": client_objs[0].id, "invoice_number": "INV-001", "amount": 12500.00, "status": PaymentStatus.paid, "due_date": date.today() - timedelta(days=30), "paid_date": date.today() - timedelta(days=28), "currency": "USD"},
            {"client_id": client_objs[1].id, "invoice_number": "INV-002", "amount": 8750.00, "status": PaymentStatus.paid, "due_date": date.today() - timedelta(days=15), "paid_date": date.today() - timedelta(days=12), "currency": "USD"},
            {"client_id": client_objs[0].id, "invoice_number": "INV-003", "amount": 15000.00, "status": PaymentStatus.pending, "due_date": date.today() + timedelta(days=14), "currency": "USD"},
            {"client_id": client_objs[2].id, "invoice_number": "INV-004", "amount": 3200.00, "status": PaymentStatus.overdue, "due_date": date.today() - timedelta(days=10), "currency": "USD"},
            {"client_id": client_objs[3].id, "invoice_number": "INV-005", "amount": 5500.00, "status": PaymentStatus.pending, "due_date": date.today() + timedelta(days=7), "currency": "USD"},
        ]
        for pd_data in payments_data:
            p = Payment(id=str(uuid.uuid4()), tenant_id=tenant1.id, **pd_data)
            db.add(p)

        # Tasks for Tenant 1
        tasks_data = [
            {"title": "Follow up with Tech Innovators", "description": "Send product proposal", "assignee_id": emp1.id, "client_id": client_objs[0].id, "status": TaskStatus.pending, "priority": TaskPriority.high, "due_date": date.today() + timedelta(days=3)},
            {"title": "Prepare Q2 report", "description": "Quarterly revenue analysis", "assignee_id": manager1.id, "status": TaskStatus.in_progress, "priority": TaskPriority.medium, "due_date": date.today() + timedelta(days=7)},
            {"title": "Onboarding call with NextGen", "description": "Walk through platform features", "assignee_id": emp1.id, "client_id": client_objs[2].id, "status": TaskStatus.completed, "priority": TaskPriority.high, "due_date": date.today() - timedelta(days=1)},
            {"title": "Update client contracts", "description": "Renew annual contracts", "assignee_id": admin1.id, "client_id": client_objs[1].id, "status": TaskStatus.pending, "priority": TaskPriority.urgent, "due_date": date.today() + timedelta(days=2)},
            {"title": "Demo DataFlow Analytics", "description": "Schedule product demo", "assignee_id": emp1.id, "client_id": client_objs[4].id, "status": TaskStatus.pending, "priority": TaskPriority.medium, "due_date": date.today() + timedelta(days=5)},
        ]
        task_objs = []
        for td in tasks_data:
            t = Task(id=str(uuid.uuid4()), tenant_id=tenant1.id, **td)
            db.add(t)
            task_objs.append(t)
        db.flush()

        # Schedules for Tenant 1
        schedules_data = [
            {"task_id": task_objs[0].id, "user_id": emp1.id, "title": "Zoom call - Tech Innovators", "start_time": datetime.now() + timedelta(days=1, hours=2), "end_time": datetime.now() + timedelta(days=1, hours=3), "reminder": True},
            {"user_id": manager1.id, "title": "Q2 Planning Meeting", "start_time": datetime.now() + timedelta(days=2, hours=9), "end_time": datetime.now() + timedelta(days=2, hours=10), "reminder": True},
            {"task_id": task_objs[3].id, "user_id": admin1.id, "title": "Contract Review", "start_time": datetime.now() + timedelta(hours=4), "end_time": datetime.now() + timedelta(hours=5), "reminder": False},
        ]
        for sd in schedules_data:
            s = Schedule(id=str(uuid.uuid4()), tenant_id=tenant1.id, **sd)
            db.add(s)

        # === DEMO TENANT 2: Bright Digital ===
        tenant2 = get_or_create_tenant(
            domain="bright.digital",
            id=str(uuid.uuid4()),
            name="Bright Digital Agency",
            plan=TenantPlan.starter,
            is_active=True,
            max_users=10,
        )

        admin2 = get_or_create_user(
            email="admin@bright.digital",
            id=str(uuid.uuid4()),
            tenant_id=tenant2.id,
            hashed_password=hash_password("Demo@1234"),
            full_name="David Park",
            role=UserRole.admin,
        )

        db.commit()
        print("✅ Seed complete!")
        print("\n📋 Demo Credentials:")
        print("  Super Admin: superadmin@crm.io / SuperAdmin@123")
        print("  Admin (Acme): admin@acme.corp / Demo@1234")
        print("  Manager (Acme): manager@acme.corp / Demo@1234")
        print("  Employee (Acme): emp1@acme.corp / Demo@1234")
        print("  Admin (Bright): admin@bright.digital / Demo@1234")

    except Exception as e:
        db.rollback()
        print(f"❌ Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
