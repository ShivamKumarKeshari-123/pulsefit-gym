"""
PulseFit Gym - Full-Stack Backend Server
Powered by Python 3 & SQLite3 (Zero External Dependencies)
Provides RESTful APIs + Static Frontend Hosting on http://localhost:3000
"""

import os
import sys
import json
import sqlite3
import mimetypes
from urllib.parse import urlparse, parse_qs
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from datetime import datetime

PORT = int(os.environ.get("PORT", 3000))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("DB_PATH", os.path.join(BASE_DIR, "pulsefit.db"))


def init_db():
    """Initialize SQLite database with required tables and seed data."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Bookings / Leads table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT,
            goal TEXT,
            preferred_time TEXT,
            class_name TEXT DEFAULT '7-Day VIP Pass',
            coach TEXT DEFAULT 'Assigned on Arrival',
            status TEXT DEFAULT 'Confirmed',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Classes timetable table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS classes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            day TEXT NOT NULL,
            time TEXT NOT NULL,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            intensity TEXT NOT NULL,
            intensity_count INTEGER DEFAULT 3,
            trainer TEXT NOT NULL,
            trainer_role TEXT,
            trainer_img TEXT,
            studio TEXT NOT NULL,
            spots_left INTEGER NOT NULL,
            total_spots INTEGER NOT NULL
        )
    """)

    # Newsletter subscribers table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS newsletter (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Seed classes if empty
    cursor.execute("SELECT COUNT(*) FROM classes")
    if cursor.fetchone()[0] == 0:
        seed_classes = [
            ('Monday', '06:30 AM - 07:30 AM', 'Dawn Patrol HIIT & Core', 'HIIT', 'Extreme', 3, 'Marcus Vance', 'Head Conditioning Coach', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', 'Studio Alpha (Main Turf)', 4, 20),
            ('Monday', '09:00 AM - 10:15 AM', 'Barbell Mastery & Powerlifting', 'Strength', 'High', 3, 'Elena Rostova', 'Olympic Weightlifting Specialist', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80', 'Iron Vault Zone', 2, 12),
            ('Monday', '05:30 PM - 06:30 PM', 'Rumble Boxing & Striking', 'Boxing', 'Very High', 3, 'Darius Thorne', 'Pro Striking & MMA Coach', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', 'Combat Arena', 6, 18),
            ('Tuesday', '07:00 AM - 08:00 AM', 'Velocity Spin & Endurance', 'Cycling', 'High', 2, 'Sarah Lin', 'Endurance Performance Lead', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80', 'Pulse Cycle Lab', 5, 24),
            ('Tuesday', '12:00 PM - 01:00 PM', 'Dynamic Functional Movement', 'Functional', 'Moderate', 2, 'Marcus Vance', 'Head Conditioning Coach', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', 'Turf Performance Lab', 8, 16),
            ('Tuesday', '06:00 PM - 07:00 PM', 'Metabolic Inferno Circuit', 'HIIT', 'Extreme', 3, 'Elena Rostova', 'Olympic Weightlifting Specialist', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80', 'Studio Alpha', 1, 20),
            ('Wednesday', '06:30 AM - 07:30 AM', 'Heavy Duty Hypertrophy', 'Strength', 'High', 3, 'Elena Rostova', 'Olympic Weightlifting Specialist', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80', 'Iron Vault Zone', 3, 14),
            ('Wednesday', '05:30 PM - 06:30 PM', 'Championship Fight Conditioning', 'Boxing', 'Very High', 3, 'Darius Thorne', 'Pro Striking Coach', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', 'Combat Arena', 7, 18),
            ('Thursday', '07:30 AM - 08:30 AM', 'Athletic Reformer & Core Alignment', 'Pilates', 'Moderate', 2, 'Sarah Lin', 'Mobility & Recovery Lead', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80', 'Zenith Studio', 4, 10),
            ('Thursday', '06:15 PM - 07:15 PM', 'Tabata Burnout Assault', 'HIIT', 'Extreme', 3, 'Marcus Vance', 'Head Conditioning Coach', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', 'Studio Alpha', 2, 20),
            ('Friday', '06:30 AM - 07:30 AM', 'Full Body Iron Grind', 'Strength', 'High', 3, 'Elena Rostova', 'Strength Coach', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80', 'Iron Vault Zone', 5, 15),
            ('Friday', '05:00 PM - 06:00 PM', 'Friday Night Fight Club & Padwork', 'Boxing', 'Extreme', 3, 'Darius Thorne', 'Pro Striking Coach', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', 'Combat Arena', 3, 20),
            ('Saturday', '09:00 AM - 10:30 AM', 'Super-Saturday Team WOD', 'Functional', 'Extreme', 3, 'Marcus Vance', 'Head Conditioning Coach', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', 'Main Turf Arena', 3, 30),
            ('Sunday', '10:00 AM - 11:15 AM', 'Active Recovery & Guided Mobility', 'Pilates', 'Low', 1, 'Sarah Lin', 'Mobility & Recovery Lead', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80', 'Zenith Studio', 6, 16)
        ]
        cursor.executemany("""
            INSERT INTO classes (day, time, title, category, intensity, intensity_count, trainer, trainer_role, trainer_img, studio, spots_left, total_spots)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, seed_classes)

    # Seed sample booking if empty
    cursor.execute("SELECT COUNT(*) FROM bookings")
    if cursor.fetchone()[0] == 0:
        cursor.execute("""
            INSERT INTO bookings (name, email, phone, goal, preferred_time, class_name, coach, status)
            VALUES ('Vikram Malhotra', 'vikram.m@example.com', '+91 98765 43210', 'Hypertrophy & Strength', 'Morning (06:00 AM - 09:00 AM)', 'Barbell Mastery & Powerlifting', 'Elena Rostova', 'Confirmed')
        """)

    conn.commit()
    conn.close()
    print(f"[DB] Initialized SQLite database at {DB_PATH}")


class PulseFitHandler(BaseHTTPRequestHandler):
    """Custom HTTP Request Handler serving REST APIs and static frontend assets."""

    def _send_json(self, data, status=200):
        response_bytes = json.dumps(data, indent=2).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(response_bytes)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(response_bytes)

    def _read_json_body(self):
        content_length = int(self.headers.get('Content-Length', 0))
        if content_length > 0:
            body = self.rfile.read(content_length).decode('utf-8')
            try:
                return json.loads(body)
            except Exception:
                return {}
        return {}

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        # API Routes
        if path == '/api/health':
            self._send_json({
                "status": "online",
                "service": "PulseFit High-Performance Gym API",
                "database": "SQLite3 Connected",
                "timestamp": datetime.now().isoformat()
            })
            return

        elif path == '/api/stats':
            conn = sqlite3.connect(DB_PATH)
            c = conn.cursor()
            c.execute("SELECT COUNT(*) FROM bookings")
            total_bookings = c.fetchone()[0]
            c.execute("SELECT COUNT(*) FROM classes")
            total_classes = c.fetchone()[0]
            c.execute("SELECT COUNT(*) FROM newsletter")
            total_subs = c.fetchone()[0]
            c.execute("SELECT SUM(spots_left) FROM classes")
            spots_left = c.fetchone()[0] or 0
            conn.close()

            self._send_json({
                "total_bookings": total_bookings,
                "total_classes": total_classes,
                "newsletter_subscribers": total_subs,
                "open_spots": spots_left,
                "active_members": 2548,
                "system_status": "Operational"
            })
            return

        elif path == '/api/classes':
            day_filter = query.get('day', [None])[0]
            cat_filter = query.get('category', [None])[0]

            conn = sqlite3.connect(DB_PATH)
            conn.row_factory = sqlite3.Row
            c = conn.cursor()

            query_sql = "SELECT * FROM classes WHERE 1=1"
            params = []
            if day_filter and day_filter != 'All':
                query_sql += " AND day = ?"
                params.append(day_filter)
            if cat_filter and cat_filter != 'All':
                query_sql += " AND category = ?"
                params.append(cat_filter)
            query_sql += " ORDER BY id ASC"

            c.execute(query_sql, params)
            rows = [dict(row) for row in c.fetchall()]
            conn.close()

            self._send_json({"classes": rows, "count": len(rows)})
            return

        elif path == '/api/bookings':
            conn = sqlite3.connect(DB_PATH)
            conn.row_factory = sqlite3.Row
            c = conn.cursor()
            c.execute("SELECT * FROM bookings ORDER BY id DESC")
            bookings = [dict(row) for row in c.fetchall()]
            conn.close()
            self._send_json({"bookings": bookings, "count": len(bookings)})
            return

        # Static File Serving
        self.serve_static_file(path)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        body = self._read_json_body()

        if path == '/api/bookings':
            name = body.get('name', '').strip()
            email = body.get('email', '').strip()
            phone = body.get('phone', '').strip()
            goal = body.get('goal', 'General Fitness').strip()
            preferred_time = body.get('preferred_time', 'Morning').strip()
            class_name = body.get('class_name', '7-Day VIP Pass').strip()
            coach = body.get('coach', 'Assigned on Arrival').strip()

            if not name or not email:
                self._send_json({"error": "Name and email are required."}, status=400)
                return

            conn = sqlite3.connect(DB_PATH)
            c = conn.cursor()

            c.execute("""
                INSERT INTO bookings (name, email, phone, goal, preferred_time, class_name, coach, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'Confirmed')
            """, (name, email, phone, goal, preferred_time, class_name, coach))
            booking_id = c.lastrowid

            # Decrement spots in class if specific class booked
            if class_name and class_name != '7-Day VIP Pass':
                c.execute("""
                    UPDATE classes 
                    SET spots_left = MAX(0, spots_left - 1)
                    WHERE title = ?
                """, (class_name,))

            conn.commit()
            conn.close()

            self._send_json({
                "success": True,
                "message": f"Congratulations {name}! Your booking has been registered in the PulseFit database.",
                "booking": {
                    "id": booking_id,
                    "name": name,
                    "email": email,
                    "class_name": class_name,
                    "coach": coach,
                    "status": "Confirmed"
                }
            }, status=201)
            return

        elif path == '/api/newsletter':
            email = body.get('email', '').strip()
            if not email or '@' not in email:
                self._send_json({"error": "Valid email address is required."}, status=400)
                return

            try:
                conn = sqlite3.connect(DB_PATH)
                c = conn.cursor()
                c.execute("INSERT INTO newsletter (email) VALUES (?)", (email,))
                conn.commit()
                conn.close()
                self._send_json({"success": True, "message": "Subscribed successfully to PulseFit VIP Weekly!"})
            except sqlite3.IntegrityError:
                self._send_json({"success": True, "message": "You are already subscribed to PulseFit VIP Weekly!"})
            return

        elif path == '/api/calculator':
            # Server-side BMI & Macro calculation API
            weight_kg = float(body.get('weight_kg', 75))
            height_cm = float(body.get('height_cm', 178))
            age = int(body.get('age', 25))
            gender = body.get('gender', 'male')
            activity = float(body.get('activity', 1.375))

            height_m = height_cm / 100
            bmi = round(weight_kg / (height_m * height_m), 1)

            # BMR Mifflin-St Jeor
            bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + (5 if gender == 'male' else -161)
            tdee = round(bmr * activity)

            self._send_json({
                "bmi": bmi,
                "tdee": tdee,
                "bmr": round(bmr),
                "cutting_calories": tdee - 500,
                "bulking_calories": tdee + 350,
                "protein_grams": round(weight_kg * 2.0),
                "timestamp": datetime.now().isoformat()
            })
            return

        self._send_json({"error": "Not Found"}, status=404)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path.startswith('/api/bookings/'):
            try:
                booking_id = int(path.split('/')[-1])
                conn = sqlite3.connect(DB_PATH)
                c = conn.cursor()
                c.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
                conn.commit()
                conn.close()
                self._send_json({"success": True, "message": f"Booking #{booking_id} cancelled."})
            except Exception as e:
                self._send_json({"error": str(e)}, status=400)
            return

        self._send_json({"error": "Not Found"}, status=404)

    def serve_static_file(self, path):
        if path == '/' or path == '':
            path = '/index.html'

        # Remove leading slash and reject hidden/backend files
        clean_path = path.lstrip('/')
        parts = [p for p in clean_path.replace('\\', '/').split('/') if p]
        blocked_exts = {'.py', '.pyc', '.db', '.sqlite', '.sqlite3', '.yaml', '.yml'}
        blocked_names = {'requirements.txt', 'procfile'}
        ext = os.path.splitext(clean_path)[1].lower()
        if (
            any(part.startswith('.') for part in parts)
            or ext in blocked_exts
            or clean_path.lower() in blocked_names
        ):
            self.send_error(403, "Forbidden")
            return

        abs_base = os.path.abspath(BASE_DIR)
        file_path = os.path.abspath(os.path.join(abs_base, clean_path))

        # Security check: prevent directory traversal
        if os.path.commonpath([abs_base, file_path]) != abs_base:
            self.send_error(403, "Forbidden")
            return

        if os.path.isfile(file_path):
            content_type, _ = mimetypes.guess_type(file_path)
            if not content_type:
                content_type = 'application/octet-stream'

            try:
                with open(file_path, 'rb') as f:
                    content = f.read()
                self.send_response(200)
                self.send_header('Content-Type', content_type)
                self.send_header('Content-Length', str(len(content)))
                self.end_headers()
                self.wfile.write(content)
            except Exception as e:
                self.send_error(500, f"Error reading file: {e}")
        else:
            self.send_error(404, "File Not Found")

    def log_message(self, format, *args):
        # Keep console output clean
        sys.stderr.write(f"[{datetime.now().strftime('%H:%M:%S')}] {format % args}\n")


def run():
    try:
        if hasattr(sys.stdout, 'reconfigure'):
            sys.stdout.reconfigure(encoding='utf-8')
        if hasattr(sys.stderr, 'reconfigure'):
            sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

    init_db()
    server_address = ('', PORT)
    httpd = ThreadingHTTPServer(server_address, PulseFitHandler)
    httpd.daemon_threads = True
    print("=" * 60)
    print(f"[PulseFit] Full-Stack Gym Server running on http://0.0.0.0:{PORT}")
    print("[PulseFit] REST API Endpoints:")
    print("   - GET    /api/health")
    print("   - GET    /api/stats")
    print("   - GET    /api/classes")
    print("   - POST   /api/bookings")
    print("   - GET    /api/bookings  (Admin Live Leads)")
    print("   - POST   /api/newsletter")
    print("   - POST   /api/calculator")
    print("=" * 60)
    httpd.serve_forever()


if __name__ == '__main__':
    run()
