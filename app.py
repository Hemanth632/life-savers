"""Life Savers local demonstration application. Run with Python 3.10+."""
from __future__ import annotations

import argparse
import json
import sqlite3
from contextlib import closing
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
GROUPS = ("A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Not specified")


def connect(path):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


def initialize(path):
    with closing(connect(path)) as db, db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS donors (
          id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL,
          blood_group TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS centers (
          id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL,
          address TEXT NOT NULL, hours TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS recipients (
          id INTEGER PRIMARY KEY, label TEXT NOT NULL, city TEXT NOT NULL,
          hospital TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS requests (
          id INTEGER PRIMARY KEY, hospital TEXT NOT NULL, city TEXT NOT NULL,
          blood_group TEXT NOT NULL, units INTEGER NOT NULL,
          status TEXT NOT NULL, created_at TEXT NOT NULL,
          recipient_id INTEGER REFERENCES recipients(id));
        CREATE TABLE IF NOT EXISTS appointments (
          id INTEGER PRIMARY KEY, donor_id INTEGER NOT NULL REFERENCES donors(id),
          center_id INTEGER NOT NULL REFERENCES centers(id), day TEXT NOT NULL,
          time TEXT NOT NULL, status TEXT NOT NULL);
        """)
        if db.execute("SELECT COUNT(*) FROM centers").fetchone()[0]:
            return
        today = date.today()
        db.executemany("INSERT INTO centers VALUES (?, ?, ?, ?, ?)", [
            (1, "Central Donation Centre", "Chennai", "12 Community Road, Central District", "Mon–Sat · 9:00 AM–5:00 PM"),
            (2, "Marina Community Blood Bank", "Chennai", "48 Seaside Avenue, Marina District", "Mon–Fri · 8:30 AM–4:30 PM"),
            (3, "Greenfield Donation Centre", "Bengaluru", "7 Park Road, Greenfield District", "Mon–Sat · 9:00 AM–6:00 PM"),
            (4, "Riverbank Blood Centre", "Coimbatore", "21 River Road, Riverside District", "Mon–Fri · 9:00 AM–5:00 PM"),
        ])
        db.executemany("INSERT INTO donors VALUES (?, ?, ?, ?, ?)", [
            (i, name, city, group, str(today - timedelta(days=20-i)))
            for i, (name, city, group) in enumerate([
                ("Aanya R.", "Chennai", "O+"), ("Arjun M.", "Chennai", "A+"),
                ("Meera S.", "Bengaluru", "B+"), ("Kabir D.", "Chennai", "AB+"),
                ("Diya K.", "Coimbatore", "O−"), ("Rohan P.", "Bengaluru", "A+"),
                ("Nisha V.", "Chennai", "B−"), ("Ishaan T.", "Coimbatore", "O+"),
            ], 1)
        ])
        db.executemany("INSERT INTO recipients VALUES (?, ?, ?, ?, ?)", [
            (1, "Case LS-001", "Chennai", "City General Hospital", str(today)),
            (2, "Case LS-002", "Bengaluru", "Sunrise Medical Centre", str(today - timedelta(days=1))),
        ])
        db.executemany("INSERT INTO requests VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
            (1, "City General Hospital", "Chennai", "O+", 4, "Open", str(today), 1),
            (2, "Sunrise Medical Centre", "Bengaluru", "A+", 2, "Open", str(today - timedelta(days=1)), 2),
            (3, "Parkside Hospital", "Coimbatore", "B+", 3, "Open", str(today - timedelta(days=2)), None),
            (4, "Harbour Hospital", "Chennai", "AB+", 2, "Fulfilled", str(today - timedelta(days=5)), None),
        ])
        db.executemany("INSERT INTO appointments VALUES (?, ?, ?, ?, ?, ?)", [
            (1, 1, 1, str(today + timedelta(days=1)), "10:30", "Scheduled"),
            (2, 3, 3, str(today + timedelta(days=2)), "14:00", "Scheduled"),
            (3, 2, 2, str(today + timedelta(days=3)), "11:00", "Scheduled"),
            (4, 1, 2, str(today - timedelta(days=35)), "09:30", "Completed"),
            (5, 4, 1, str(today - timedelta(days=42)), "10:00", "Completed"),
        ])


def snapshot(path):
    with closing(connect(path)) as db:
        return {table: [dict(row) for row in db.execute(f"SELECT * FROM {table} ORDER BY id")]
                for table in ("donors", "recipients", "centers", "requests", "appointments")}


def required_text(data, key, limit=100):
    value = data.get(key)
    if not isinstance(value, str) or not value.strip() or len(value.strip()) > limit:
        raise ValueError(f"Enter a valid {key.replace('_', ' ')}.")
    return value.strip()


def group_value(data):
    value = data.get("blood_group")
    if value not in GROUPS:
        raise ValueError("Choose a listed blood group.")
    return value


def write_record(path, method, parts, data):
    with closing(connect(path)) as db, db:
        if method == "POST" and parts == ["donors"]:
            cur = db.execute("INSERT INTO donors (name,city,blood_group,created_at) VALUES (?,?,?,?)",
                             (required_text(data, "name", 60), required_text(data, "city", 60),
                              group_value(data), str(date.today())))
        elif method == "POST" and parts == ["recipients"]:
            cur = db.execute("INSERT INTO recipients (label,city,hospital,created_at) VALUES (?,?,?,?)",
                             (required_text(data, "label", 60), required_text(data, "city", 60),
                              required_text(data, "hospital"), str(date.today())))
        elif method == "POST" and parts == ["requests"]:
            units = data.get("units")
            if type(units) is not int or not 1 <= units <= 100:
                raise ValueError("Units must be a whole number from 1 to 100.")
            recipient = data.get("recipient_id")
            if recipient is not None and (type(recipient) is not int or not db.execute(
                    "SELECT 1 FROM recipients WHERE id=?", (recipient,)).fetchone()):
                raise ValueError("Choose an existing recipient record.")
            cur = db.execute("INSERT INTO requests (hospital,city,blood_group,units,status,created_at,recipient_id) VALUES (?,?,?,?,?,?,?)",
                             (required_text(data, "hospital"), required_text(data, "city", 60),
                              group_value(data), units, "Open", str(date.today()), recipient))
        elif method == "POST" and parts == ["appointments"]:
            donor, center = data.get("donor_id"), data.get("center_id")
            if type(donor) is not int or not db.execute("SELECT 1 FROM donors WHERE id=?", (donor,)).fetchone():
                raise ValueError("Choose an existing donor.")
            if type(center) is not int or not db.execute("SELECT 1 FROM centers WHERE id=?", (center,)).fetchone():
                raise ValueError("Choose an existing center.")
            day, time = required_text(data, "day", 10), required_text(data, "time", 5)
            try:
                moment = datetime.strptime(day + " " + time, "%Y-%m-%d %H:%M")
            except ValueError:
                raise ValueError("Choose a valid date and time.") from None
            if moment <= datetime.now():
                raise ValueError("Choose a future appointment.")
            if db.execute("SELECT 1 FROM appointments WHERE donor_id=? AND day=? AND time=? AND status='Scheduled'",
                          (donor, day, time)).fetchone():
                raise ValueError("This donor already has an appointment at that time.")
            cur = db.execute("INSERT INTO appointments (donor_id,center_id,day,time,status) VALUES (?,?,?,?,?)",
                             (donor, center, day, time, "Scheduled"))
        elif method == "PATCH" and len(parts) == 2 and parts[0] in ("requests", "appointments"):
            table, raw_id = parts
            if not raw_id.isdecimal():
                raise ValueError("Invalid record.")
            record = db.execute(f"SELECT status FROM {table} WHERE id=?", (int(raw_id),)).fetchone()
            if not record:
                raise ValueError("Record not found.")
            status = data.get("status")
            allowed = {"Open": ("Fulfilled", "Closed")} if table == "requests" else {"Scheduled": ("Completed", "Cancelled")}
            if status not in allowed.get(record["status"], ()):
                raise ValueError("That status change is not available.")
            db.execute(f"UPDATE {table} SET status=? WHERE id=?", (status, int(raw_id)))
            return {"id": int(raw_id)}
        else:
            raise ValueError("Unknown operation.")
        return {"id": cur.lastrowid}


class Handler(BaseHTTPRequestHandler):
    database = ROOT / "life-savers.sqlite3"
    assets = {"/": ("index.html", "text/html; charset=utf-8"),
              "/app.js": ("app.js", "text/javascript; charset=utf-8"),
              "/styles.css": ("styles.css", "text/css; charset=utf-8")}

    def send_data(self, status, body, content_type):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, status, data):
        self.send_data(status, json.dumps(data, ensure_ascii=False).encode(), "application/json; charset=utf-8")

    def do_GET(self):
        route = urlsplit(self.path).path
        if route == "/api/state":
            self.send_json(200, snapshot(self.database))
        elif route in self.assets:
            filename, mime = self.assets[route]
            self.send_data(200, (ROOT / "static" / filename).read_bytes(), mime)
        else:
            self.send_json(404, {"error": "Page not found."})

    def mutate(self, method):
        route = urlsplit(self.path).path
        if not route.startswith("/api/"):
            self.send_json(404, {"error": "Page not found."})
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 16384:
                raise ValueError("Invalid request size.")
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError("Invalid form data.")
            result = write_record(self.database, method, route[5:].split("/"), data)
            self.send_json(201 if method == "POST" else 200, result)
        except (ValueError, UnicodeError) as exc:
            self.send_json(400, {"error": str(exc)})

    def do_POST(self):
        self.mutate("POST")

    def do_PATCH(self):
        self.mutate("PATCH")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--database", type=Path, default=ROOT / "life-savers.sqlite3")
    args = parser.parse_args()
    initialize(args.database)
    Handler.database = args.database
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"Life Savers is running at http://127.0.0.1:{server.server_port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
