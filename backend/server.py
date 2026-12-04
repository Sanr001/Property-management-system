import json
import math
import os
import sqlite3
import uuid
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend"))
DB_PATH = os.path.join(BASE_DIR, "property_management.db")

RESOURCE_CONFIG = {
    "properties": {
        "fields": ["name", "location", "total_units", "status"],
        "required": ["name", "location", "total_units"],
        "defaults": {"status": "Active"},
        "label": "Property",
        "name_field": "name",
    },
    "tenants": {
        "fields": ["name", "phone", "email", "password", "property_id", "property_name", "monthly_rent", "status"],
        "required": ["name", "phone", "email", "property_name", "monthly_rent"],
        "defaults": {"password": "tenant123", "property_id": None, "status": "Active"},
        "label": "Tenant",
        "name_field": "name",
    },
    "tenancies": {
        "fields": [
            "tenant_id",
            "tenant_name",
            "property_id",
            "property_name",
            "unit_number",
            "start_date",
            "end_date",
            "monthly_rent",
            "status",
        ],
        "required": ["tenant_name", "property_name", "unit_number", "start_date", "monthly_rent"],
        "defaults": {"tenant_id": None, "property_id": None, "end_date": "", "status": "Active"},
        "label": "Tenancy",
        "name_field": "tenant_name",
    },
    "payments": {
        "fields": [
            "tenant_id",
            "tenant_name",
            "property_name",
            "amount",
            "payment_month",
            "method",
            "status",
            "payment_date",
        ],
        "required": ["tenant_name", "amount", "payment_month"],
        "defaults": {
            "tenant_id": None,
            "property_name": "",
            "method": "Bank Transfer",
            "status": "Paid",
            "payment_date": "",
        },
        "label": "Payment",
        "name_field": "tenant_name",
    },
    "utilities": {
        "fields": [
            "property_name",
            "unit_number",
            "tenant_name",
            "utility_type",
            "billing_month",
            "previous_reading",
            "current_reading",
            "consumption",
            "rate_per_unit",
            "amount",
            "status",
            "method",
            "payment_date",
        ],
        "required": [
            "property_name",
            "unit_number",
            "tenant_name",
            "utility_type",
            "billing_month",
            "previous_reading",
            "current_reading",
            "rate_per_unit",
        ],
        "defaults": {
            "consumption": 0,
            "amount": 0,
            "status": "Pending",
            "method": "",
            "payment_date": "",
        },
        "label": "Utility Bill",
        "name_field": "utility_type",
    },
    "staff": {
        "fields": ["name", "role", "specialty", "phone", "email", "assigned_property", "status"],
        "required": ["name", "role", "phone"],
        "defaults": {
            "specialty": "General",
            "email": "",
            "assigned_property": "All Properties",
            "status": "Available",
        },
        "label": "Staff/Technician",
        "name_field": "name",
    },
    "maintenance": {
        "fields": [
            "title",
            "description",
            "property_name",
            "unit_number",
            "tenant_name",
            "priority",
            "staff_id",
            "assigned_staff",
            "status",
        ],
        "required": ["title", "property_name"],
        "defaults": {
            "description": "",
            "unit_number": "",
            "tenant_name": "",
            "priority": "Medium",
            "staff_id": None,
            "assigned_staff": "Unassigned",
            "status": "Open",
        },
        "label": "Maintenance Request",
        "name_field": "title",
    },
    "notices": {
        "fields": ["title", "target", "priority", "message"],
        "required": ["title", "message"],
        "defaults": {"target": "All Tenants", "priority": "Normal"},
        "label": "Notice",
        "name_field": "title",
    },
}


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def now_str():
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def today_str():
    return datetime.now().strftime("%Y-%m-%d")


def log_activity(conn, action, details):
    conn.execute(
        "INSERT INTO activities (action, details, created_at) VALUES (?, ?, ?)",
        (action, details, now_str()),
    )


def init_db():
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS properties (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                location TEXT NOT NULL,
                total_units INTEGER NOT NULL DEFAULT 1,
                status TEXT NOT NULL DEFAULT 'Active',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS tenants (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                email TEXT DEFAULT '',
                password TEXT NOT NULL DEFAULT 'tenant123',
                property_id INTEGER,
                property_name TEXT NOT NULL,
                monthly_rent REAL NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'Active',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS tenancies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tenant_id INTEGER,
                tenant_name TEXT NOT NULL,
                property_id INTEGER,
                property_name TEXT NOT NULL,
                unit_number TEXT NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT DEFAULT '',
                monthly_rent REAL NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'Active',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS payments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tenant_id INTEGER,
                tenant_name TEXT NOT NULL,
                property_name TEXT DEFAULT '',
                amount REAL NOT NULL DEFAULT 0,
                payment_month TEXT NOT NULL,
                method TEXT NOT NULL DEFAULT 'Bank Transfer',
                status TEXT NOT NULL DEFAULT 'Paid',
                payment_date TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS utilities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                property_name TEXT NOT NULL,
                unit_number TEXT NOT NULL,
                tenant_name TEXT NOT NULL,
                utility_type TEXT NOT NULL,
                billing_month TEXT NOT NULL,
                previous_reading REAL NOT NULL DEFAULT 0,
                current_reading REAL NOT NULL DEFAULT 0,
                consumption REAL NOT NULL DEFAULT 0,
                rate_per_unit REAL NOT NULL DEFAULT 0,
                amount REAL NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'Pending',
                method TEXT NOT NULL DEFAULT '',
                payment_date TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS staff (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                specialty TEXT DEFAULT 'General',
                phone TEXT NOT NULL,
                email TEXT DEFAULT '',
                assigned_property TEXT DEFAULT 'All Properties',
                status TEXT NOT NULL DEFAULT 'Available',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS maintenance (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT DEFAULT '',
                property_name TEXT NOT NULL,
                unit_number TEXT DEFAULT '',
                tenant_name TEXT DEFAULT '',
                priority TEXT NOT NULL DEFAULT 'Medium',
                staff_id INTEGER,
                assigned_staff TEXT DEFAULT 'Unassigned',
                status TEXT NOT NULL DEFAULT 'Open',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS notices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                target TEXT NOT NULL DEFAULT 'All Tenants',
                priority TEXT NOT NULL DEFAULT 'Normal',
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS activities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                action TEXT NOT NULL,
                details TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )

        cols = [r["name"] for r in conn.execute("PRAGMA table_info(tenants)").fetchall()]
        if "password" not in cols:
            conn.execute("ALTER TABLE tenants ADD COLUMN password TEXT NOT NULL DEFAULT 'tenant123'")

        count = conn.execute("SELECT COUNT(*) FROM properties").fetchone()[0]
        if count == 0:
            seed_data(conn)


def seed_data(conn):
    ts = now_str()
    today = today_str()

    conn.executemany(
        "INSERT INTO properties (name, location, total_units, status, created_at) VALUES (?, ?, ?, ?, ?)",
        [
            ("Green View Apartment", "Dhaka", 12, "Active", ts),
            ("Lake View Residence", "Uttara", 10, "Active", ts),
            ("Maple Heights", "Banani", 8, "Active", ts),
        ],
    )

    conn.executemany(
        "INSERT INTO tenants (name, phone, email, password, property_id, property_name, monthly_rent, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            ("Rahim Ahmed", "01711-234567", "rahim@example.com", "tenant123", 1, "Green View Apartment", 15000, "Active", ts),
            ("Karim Hasan", "01812-345678", "karim@example.com", "tenant123", 2, "Lake View Residence", 18000, "Active", ts),
            ("Nusrat Jahan", "01913-456789", "nusrat@example.com", "tenant123", 3, "Maple Heights", 22000, "Active", ts),
        ],
    )

    conn.executemany(
        "INSERT INTO tenancies (tenant_id, tenant_name, property_id, property_name, unit_number, start_date, end_date, monthly_rent, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (1, "Rahim Ahmed", 1, "Green View Apartment", "A-201", "2026-01-01", "2026-12-31", 15000, "Active", ts),
            (2, "Karim Hasan", 2, "Lake View Residence", "B-104", "2026-02-01", "2027-01-31", 18000, "Active", ts),
            (3, "Nusrat Jahan", 3, "Maple Heights", "C-302", "2026-03-01", "2027-02-28", 22000, "Active", ts),
        ],
    )

    conn.executemany(
        "INSERT INTO payments (tenant_id, tenant_name, property_name, amount, payment_month, method, status, payment_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (1, "Rahim Ahmed", "Green View Apartment", 15000, "December 2026", "bKash", "Paid", today, ts),
            (2, "Karim Hasan", "Lake View Residence", 18000, "December 2026", "Bank Transfer", "Paid", today, ts),
            (3, "Nusrat Jahan", "Maple Heights", 22000, "December 2026", "Cash", "Pending", today, ts),
        ],
    )

    conn.executemany(
        "INSERT INTO utilities (property_name, unit_number, tenant_name, utility_type, billing_month, previous_reading, current_reading, consumption, rate_per_unit, amount, status, method, payment_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            ("Green View Apartment", "A-201", "Rahim Ahmed", "Electricity", "December 2026", 1020, 1185, 165, 10.5, 1732.5, "Paid", "bKash", today, ts),
            ("Lake View Residence", "B-104", "Karim Hasan", "Water", "December 2026", 320, 336, 16, 45, 720, "Pending", "", "", ts),
        ],
    )

    conn.executemany(
        "INSERT INTO staff (name, role, specialty, phone, email, assigned_property, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
            ("Kamal Uddin", "Technician", "Plumbing & Water", "01755-112233", "kamal.tech@tenanthub.local", "Green View Apartment", "Busy", ts),
            ("Tariqul Islam", "Technician", "Electrical & HVAC", "01855-445566", "tariq.tech@tenanthub.local", "Lake View Residence", "Available", ts),
            ("Sajjad Hossain", "Staff", "Building Caretaker", "01955-778899", "sajjad.staff@tenanthub.local", "All Properties", "Available", ts),
            ("Mizanur Rahman", "Technician", "Carpentry & Locks", "01655-990011", "mizan.tech@tenanthub.local", "Maple Heights", "On Leave", ts),
        ],
    )

    conn.executemany(
        "INSERT INTO maintenance (title, description, property_name, unit_number, tenant_name, priority, staff_id, assigned_staff, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            ("Kitchen Pipe Leak", "Water dripping under the kitchen sink cabinet.", "Green View Apartment", "A-201", "Rahim Ahmed", "High", 1, "Kamal Uddin", "In Progress", ts),
            ("AC Cooling Issue", "Living room split AC not cooling properly.", "Lake View Residence", "B-104", "Karim Hasan", "Medium", 2, "Tariqul Islam", "Open", ts),
        ],
    )

    conn.executemany(
        "INSERT INTO notices (title, target, priority, message, created_at) VALUES (?, ?, ?, ?, ?)",
        [
            ("Water Tank Cleaning", "Green View Apartment", "Important", "Scheduled overhead water tank cleaning this Friday from 10:00 AM to 1:00 PM.", ts),
            ("Monthly Rent Reminder", "All Tenants", "Normal", "Please clear your monthly rent before the 10th of each month.", ts),
        ],
    )

    conn.executemany(
        "INSERT INTO activities (action, details, created_at) VALUES (?, ?, ?)",
        [
            ("System Initialized", "Loaded default properties, tenants, staff, and maintenance records.", ts),
            ("Payment Recorded", "Received Tk 18,000 from Karim Hasan (Lake View Residence).", ts),
            ("Technician Assigned", "Assigned Kamal Uddin to Kitchen Pipe Leak at Green View Apartment.", ts),
        ],
    )


def normalize_utility_record(record):
    for field in RESOURCE_CONFIG["utilities"]["required"]:
        if record.get(field) is None or str(record[field]).strip() == "":
            return f"Field '{field}' is required"

    utility_types = {"Electricity", "Water", "Gas", "Internet", "Other"}
    if record.get("utility_type") not in utility_types:
        return "Select a valid utility type"

    if record.get("status", "Pending") not in {"Pending", "Paid"}:
        return "Utility bill status must be Pending or Paid"

    try:
        previous = float(record["previous_reading"])
        current = float(record["current_reading"])
        rate = float(record["rate_per_unit"])
    except (TypeError, ValueError):
        return "Meter readings and rate must be valid numbers"

    if not all(math.isfinite(value) for value in (previous, current, rate)):
        return "Meter readings and rate must be finite numbers"
    if previous < 0 or current < 0 or rate < 0:
        return "Meter readings and rate cannot be negative"
    if current < previous:
        return "Current meter reading cannot be less than the previous reading"

    payment_date = str(record.get("payment_date") or "").strip()
    if payment_date:
        try:
            datetime.strptime(payment_date, "%Y-%m-%d")
        except ValueError:
            return "Payment date must be a valid date"
    elif record.get("status") == "Paid":
        payment_date = today_str()

    consumption = round(current - previous, 3)
    record["previous_reading"] = previous
    record["current_reading"] = current
    record["consumption"] = consumption
    record["rate_per_unit"] = rate
    record["amount"] = round(consumption * rate, 2)
    record["status"] = record.get("status") or "Pending"
    record["method"] = str(record.get("method") or "")
    record["payment_date"] = payment_date
    return None


class PropertyAPIHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=FRONTEND_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def send_json(self, status_code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        length = int(self.headers.get("Content-Length", 0) or 0)
        if length == 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if not path.startswith("/api/"):
            if path == "/":
                self.path = "/index.html"
            return super().do_GET()

        parts = [p for p in path.split("/") if p]
        # parts[0] == 'api'
        if len(parts) == 2 and parts[1] == "health":
            return self.send_json(200, {"status": "ok"})

        if len(parts) == 2 and parts[1] == "dashboard":
            return self.handle_dashboard()

        if len(parts) == 2 and parts[1] == "activities":
            with get_db() as conn:
                rows = conn.execute("SELECT * FROM activities ORDER BY id DESC LIMIT 15").fetchall()
                return self.send_json(200, [dict(r) for r in rows])

        if len(parts) >= 2 and parts[1] in RESOURCE_CONFIG:
            resource = parts[1]
            with get_db() as conn:
                if len(parts) == 2:
                    rows = conn.execute(f"SELECT * FROM {resource} ORDER BY id DESC").fetchall()
                    return self.send_json(200, [dict(r) for r in rows])
                if len(parts) == 3 and parts[2].isdigit():
                    row = conn.execute(f"SELECT * FROM {resource} WHERE id = ?", (int(parts[2]),)).fetchone()
                    if not row:
                        return self.send_json(404, {"error": f"{RESOURCE_CONFIG[resource]['label']} not found"})
                    return self.send_json(200, dict(row))

        return self.send_json(404, {"error": "Endpoint not found"})

    def do_POST(self):
        parsed = urlparse(self.path)
        parts = [p for p in parsed.path.split("/") if p]

        if len(parts) == 3 and parts[0] == "api" and parts[1] == "auth":
            if parts[2] == "login":
                return self.handle_login()
            if parts[2] == "admin-login":
                return self.handle_login(forced_type="admin")
            if parts[2] == "tenant-login":
                return self.handle_login(forced_type="tenant")
            if parts[2] == "logout":
                return self.send_json(200, {"message": "Logged out"})

        if len(parts) == 2 and parts[0] == "api" and parts[1] in RESOURCE_CONFIG:
            return self.handle_create(parts[1])

        return self.send_json(404, {"error": "Endpoint not found"})

    def do_PUT(self):
        parsed = urlparse(self.path)
        parts = [p for p in parsed.path.split("/") if p]

        if len(parts) == 3 and parts[0] == "api" and parts[1] in RESOURCE_CONFIG and parts[2].isdigit():
            return self.handle_update(parts[1], int(parts[2]))

        return self.send_json(404, {"error": "Endpoint not found"})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        parts = [p for p in parsed.path.split("/") if p]

        if len(parts) == 3 and parts[0] == "api" and parts[1] in RESOURCE_CONFIG and parts[2].isdigit():
            return self.handle_delete(parts[1], int(parts[2]))

        return self.send_json(404, {"error": "Endpoint not found"})

    def handle_login(self, forced_type=None):
        try:
            data = self.read_json_body()
        except json.JSONDecodeError:
            return self.send_json(400, {"error": "Invalid JSON body"})

        email = str(data.get("email", "")).strip()
        password = str(data.get("password", ""))
        login_type = forced_type or str(data.get("login_type", "admin")).strip().lower()
        if login_type not in ("admin", "tenant"):
            login_type = "admin"

        if not email or not password:
            return self.send_json(400, {"error": "Email and password are required"})

        if login_type == "tenant":
            with get_db() as conn:
                tenant = conn.execute(
                    "SELECT id, name, property_name, email, password, status FROM tenants WHERE LOWER(email) = LOWER(?)",
                    (email,),
                ).fetchone()
            if not tenant:
                return self.send_json(
                    401,
                    {"error": "No tenant account found for this email. Only registered tenants can sign in."},
                )
            if tenant["status"] != "Active":
                return self.send_json(
                    403,
                    {"error": "This tenant account is inactive. Please contact the administrator."},
                )
            if password != (tenant["password"] or ""):
                return self.send_json(
                    401,
                    {"error": "Incorrect password for this tenant account."},
                )
            return self.send_json(
                200,
                {
                    "token": str(uuid.uuid4()),
                    "user": {
                        "id": tenant["id"],
                        "name": tenant["name"],
                        "email": tenant["email"],
                        "role": "Tenant",
                        "login_type": "tenant",
                        "property_name": tenant["property_name"],
                        "permissions": ["utilities", "maintenance", "notices"],
                    },
                },
            )

        if email.lower() != "sanr2001@gmail.com":
            return self.send_json(401, {"error": "Unauthorized administrator email."})
        if password != "admin123":
            return self.send_json(401, {"error": "Incorrect administrator password."})

        return self.send_json(
            200,
            {
                "token": str(uuid.uuid4()),
                "user": {
                    "name": "Property Owner",
                    "email": "sanr2001@gmail.com",
                    "role": "Administrator",
                    "login_type": "admin",
                    "permissions": [
                        "dashboard",
                        "properties",
                        "tenants",
                        "tenancies",
                        "payments",
                        "utilities",
                        "maintenance",
                        "staff",
                        "notices",
                    ],
                },
            },
        )

    def handle_dashboard(self):
        with get_db() as conn:
            total_properties = conn.execute("SELECT COUNT(*) FROM properties").fetchone()[0]
            total_tenants = conn.execute("SELECT COUNT(*) FROM tenants WHERE status = 'Active'").fetchone()[0]
            rent_collected = conn.execute(
                "SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'Paid'"
            ).fetchone()[0]
            outstanding_rent = conn.execute(
                "SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'Pending'"
            ).fetchone()[0]
            open_maintenance = conn.execute(
                "SELECT COUNT(*) FROM maintenance WHERE status != 'Completed'"
            ).fetchone()[0]
            available_staff = conn.execute(
                "SELECT COUNT(*) FROM staff WHERE status = 'Available'"
            ).fetchone()[0]
            total_staff = conn.execute("SELECT COUNT(*) FROM staff").fetchone()[0]
            activities = conn.execute("SELECT * FROM activities ORDER BY id DESC LIMIT 8").fetchall()

        return self.send_json(
            200,
            {
                "total_properties": total_properties,
                "total_tenants": total_tenants,
                "rent_collected": rent_collected,
                "outstanding_rent": outstanding_rent,
                "open_maintenance": open_maintenance,
                "available_staff": available_staff,
                "total_staff": total_staff,
                "activities": [dict(a) for a in activities],
            },
        )

    def handle_create(self, resource):
        try:
            data = self.read_json_body()
        except json.JSONDecodeError:
            return self.send_json(400, {"error": "Invalid JSON body"})

        cfg = RESOURCE_CONFIG[resource]
        for req in cfg["required"]:
            val = data.get(req)
            if val is None or str(val).strip() == "":
                return self.send_json(400, {"error": f"Field '{req}' is required"})

        record = {}
        for field in cfg["fields"]:
            if field in data and data[field] is not None and str(data[field]).strip() != "":
                record[field] = data[field]
            elif field in cfg["defaults"]:
                record[field] = cfg["defaults"][field]
            else:
                record[field] = ""

        if resource == "payments" and not record.get("payment_date"):
            record["payment_date"] = today_str()
        if resource == "utilities":
            error = normalize_utility_record(record)
            if error:
                return self.send_json(400, {"error": error})

        record["created_at"] = now_str()

        cols = ", ".join(record.keys())
        placeholders = ", ".join("?" for _ in record)
        with get_db() as conn:
            cur = conn.execute(
                f"INSERT INTO {resource} ({cols}) VALUES ({placeholders})",
                list(record.values()),
            )
            new_id = cur.lastrowid
            item_name = record.get(cfg["name_field"], f"#{new_id}")
            log_activity(conn, f"{cfg['label']} Added", f"Created {cfg['label'].lower()}: {item_name}.")
            row = conn.execute(f"SELECT * FROM {resource} WHERE id = ?", (new_id,)).fetchone()
        return self.send_json(201, dict(row))

    def handle_update(self, resource, item_id):
        try:
            data = self.read_json_body()
        except json.JSONDecodeError:
            return self.send_json(400, {"error": "Invalid JSON body"})

        cfg = RESOURCE_CONFIG[resource]
        updates = {}
        for field in cfg["fields"]:
            if field in data:
                if field == "password" and str(data[field]).strip() == "":
                    continue
                updates[field] = data[field]

        with get_db() as conn:
            existing = conn.execute(f"SELECT * FROM {resource} WHERE id = ?", (item_id,)).fetchone()
            if not existing:
                return self.send_json(404, {"error": f"{cfg['label']} not found"})

            if resource == "utilities":
                merged = dict(existing)
                merged.update(updates)
                error = normalize_utility_record(merged)
                if error:
                    return self.send_json(400, {"error": error})
                updates = {
                    field: merged[field]
                    for field in cfg["fields"]
                    if field in merged and merged[field] != existing[field]
                }

            if not updates:
                return self.send_json(400, {"error": "No valid fields provided for update"})

            set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
            conn.execute(
                f"UPDATE {resource} SET {set_clause} WHERE id = ?",
                [*updates.values(), item_id],
            )
            row = conn.execute(f"SELECT * FROM {resource} WHERE id = ?", (item_id,)).fetchone()
            item_name = row[cfg["name_field"]] if cfg["name_field"] in row.keys() else f"#{item_id}"
            log_activity(conn, f"{cfg['label']} Updated", f"Updated {cfg['label'].lower()}: {item_name}.")
        return self.send_json(200, dict(row))

    def handle_delete(self, resource, item_id):
        cfg = RESOURCE_CONFIG[resource]
        with get_db() as conn:
            existing = conn.execute(f"SELECT * FROM {resource} WHERE id = ?", (item_id,)).fetchone()
            if not existing:
                return self.send_json(404, {"error": f"{cfg['label']} not found"})

            item_name = existing[cfg["name_field"]] if cfg["name_field"] in existing.keys() else f"#{item_id}"
            conn.execute(f"DELETE FROM {resource} WHERE id = ?", (item_id,))
            log_activity(conn, f"{cfg['label']} Removed", f"Deleted {cfg['label'].lower()}: {item_name}.")
        return self.send_json(200, {"deleted": True, "id": item_id})


def run(port=8000):
    init_db()
    server = ThreadingHTTPServer(("0.0.0.0", port), PropertyAPIHandler)
    print(f"TenantHub REST API & Web Server running at http://0.0.0.0:{port} (local: http://127.0.0.1:{port})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
        server.server_close()


if __name__ == "__main__":
    import sys
    env_port = os.environ.get("PORT")
    if len(sys.argv) > 1 and sys.argv[1].isdigit():
        port = int(sys.argv[1])
    elif env_port and env_port.isdigit():
        port = int(env_port)
    else:
        port = 8000
    run(port=port)
