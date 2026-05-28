import json
from datetime import datetime, timedelta

import mysql.connector
from mysql.connector import Error


class NotesDB:
    def __init__(self, config):
        self.config = config

    def create_db_connection(self):
        try:
            return mysql.connector.connect(**self.config)
        except Error as e:
            print(f"MySQL connect error: {e}")
            return None

    def require_connection(self):
        conn = self.create_db_connection()
        if not conn:
            db = self.config.get("database", "?")
            raise RuntimeError(f"Cannot connect MySQL database `{db}`")
        return conn

    def init_db(self):
        conn = self.create_db_connection()
        if not conn:
            return
        cur = conn.cursor()
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                name VARCHAR(100) DEFAULT NULL,
                role VARCHAR(10) DEFAULT 'user',
                is_verified TINYINT(1) DEFAULT 0,
                verify_token VARCHAR(255) DEFAULT NULL,
                reset_token VARCHAR(255) DEFAULT NULL,
                reset_token_expire_at DATETIME DEFAULT NULL,
                is_paid TINYINT(1) DEFAULT 0,
                paid_at DATETIME DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS notes (
                id INT AUTO_INCREMENT PRIMARY KEY,
                slug VARCHAR(255) UNIQUE NOT NULL,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                category VARCHAR(100) NOT NULL,
                status VARCHAR(20) DEFAULT 'draft',
                blocks LONGTEXT NOT NULL,
                course_link VARCHAR(512) DEFAULT NULL,
                published_at DATE DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS comments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                note_id INT NOT NULL,
                user_id INT NOT NULL,
                parent_id INT DEFAULT NULL,
                content TEXT NOT NULL,
                is_hidden TINYINT(1) DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS payment_orders (
                id INT AUTO_INCREMENT PRIMARY KEY,
                order_no VARCHAR(64) UNIQUE NOT NULL,
                user_id INT NOT NULL,
                amount DECIMAL(10,2) NOT NULL,
                subject VARCHAR(255) NOT NULL,
                status VARCHAR(20) DEFAULT 'created',
                provider VARCHAR(20) DEFAULT 'mock',
                paid_at DATETIME DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        # Backward compatible migration for existing databases.
        try:
            cur.execute("ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) DEFAULT NULL")
        except Error:
            pass
        try:
            cur.execute(
                "ALTER TABLE users ADD COLUMN reset_token_expire_at DATETIME DEFAULT NULL"
            )
        except Error:
            pass
        try:
            cur.execute("ALTER TABLE comments ADD COLUMN parent_id INT DEFAULT NULL")
        except Error:
            pass
        try:
            cur.execute(
                "ALTER TABLE comments ADD CONSTRAINT fk_comments_parent_id FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE"
            )
        except Error:
            pass
        conn.commit()
        cur.close()
        conn.close()

    def get_user_by_email(self, email):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT * FROM users WHERE email=%s", (email,))
        row = cur.fetchone()
        cur.close()
        conn.close()
        return row

    def get_user_by_id(self, user_id):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT * FROM users WHERE id=%s", (user_id,))
        row = cur.fetchone()
        cur.close()
        conn.close()
        return row

    def create_user(self, email, password_hash, name, verify_token):
        conn = self.require_connection()
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO users (email, password, name, role, is_verified, verify_token)
            VALUES (%s, %s, %s, 'user', 0, %s)
            """,
            (email, password_hash, name, verify_token),
        )
        conn.commit()
        uid = cur.lastrowid
        cur.close()
        conn.close()
        return uid

    def verify_user_by_token(self, token):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute(
            "SELECT * FROM users WHERE verify_token=%s AND is_verified=0",
            (token,),
        )
        user = cur.fetchone()
        if not user:
            cur.close()
            conn.close()
            return False
        cur.execute(
            "UPDATE users SET is_verified=1, verify_token=NULL WHERE id=%s",
            (user["id"],),
        )
        conn.commit()
        cur.close()
        conn.close()
        return True

    def update_verify_token(self, user_id, token):
        conn = self.require_connection()
        cur = conn.cursor()
        cur.execute("UPDATE users SET verify_token=%s WHERE id=%s", (token, user_id))
        conn.commit()
        cur.close()
        conn.close()

    def update_reset_token(self, user_id, token, expire_minutes=30):
        conn = self.require_connection()
        cur = conn.cursor()
        expire_at = datetime.utcnow() + timedelta(minutes=expire_minutes)
        cur.execute(
            "UPDATE users SET reset_token=%s, reset_token_expire_at=%s WHERE id=%s",
            (token, expire_at, user_id),
        )
        conn.commit()
        cur.close()
        conn.close()

    def get_user_by_reset_token(self, token):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute(
            """
            SELECT * FROM users
            WHERE reset_token=%s
              AND reset_token_expire_at IS NOT NULL
              AND reset_token_expire_at > %s
            """,
            (token, datetime.utcnow()),
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        return row

    def reset_user_password(self, user_id, new_password_hash):
        conn = self.require_connection()
        cur = conn.cursor()
        cur.execute(
            """
            UPDATE users
            SET password=%s, reset_token=NULL, reset_token_expire_at=NULL
            WHERE id=%s
            """,
            (new_password_hash, user_id),
        )
        conn.commit()
        cur.close()
        conn.close()

    def get_entitlement(self, user_id):
        user = self.get_user_by_id(user_id)
        if not user:
            return None
        return {
            "email": user["email"],
            "name": user.get("name"),
            "role": user.get("role"),
            "is_paid": bool(user.get("is_paid")) or user.get("role") == "admin",
            "is_verified": bool(user.get("is_verified")),
        }

    def is_user_paid(self, user_id):
        ent = self.get_entitlement(user_id)
        return bool(ent and ent["is_paid"])

    def create_payment_order(self, order_no, user_id, amount, subject):
        conn = self.require_connection()
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO payment_orders (order_no, user_id, amount, subject, status, provider)
            VALUES (%s, %s, %s, %s, 'created', 'mock')
            """,
            (order_no, user_id, amount, subject),
        )
        conn.commit()
        cur.close()
        conn.close()

    def mark_order_paid(self, order_no, user_id):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute(
            "SELECT * FROM payment_orders WHERE order_no=%s AND user_id=%s",
            (order_no, user_id),
        )
        order = cur.fetchone()
        if not order:
            cur.close()
            conn.close()
            return False
        if order["status"] == "paid":
            cur.close()
            conn.close()
            return True
        cur.execute(
            "UPDATE payment_orders SET status='paid', paid_at=%s WHERE order_no=%s",
            (datetime.utcnow(), order_no),
        )
        cur.execute(
            "UPDATE users SET is_paid=1, paid_at=%s WHERE id=%s",
            (datetime.utcnow(), user_id),
        )
        conn.commit()
        cur.close()
        conn.close()
        return True

    def list_published_notes(self, q=None, category=None):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        sql = "SELECT id, slug, title, description, category, published_at, blocks FROM notes WHERE status='published'"
        params = []
        if category:
            sql += " AND category=%s"
            params.append(category)
        if q:
            sql += " AND (LOWER(title) LIKE %s OR LOWER(description) LIKE %s OR LOWER(blocks) LIKE %s)"
            like = f"%{q.lower()}%"
            params.extend([like, like, like])
        sql += " ORDER BY published_at DESC"
        cur.execute(sql, params)
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return rows

    def get_note_by_slug(self, slug):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT * FROM notes WHERE slug=%s AND status='published'", (slug,))
        row = cur.fetchone()
        cur.close()
        conn.close()
        return row

    def get_note_by_id(self, note_id):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT * FROM notes WHERE id=%s AND status='published'", (note_id,))
        row = cur.fetchone()
        cur.close()
        conn.close()
        return row

    def upsert_note(self, note):
        conn = self.require_connection()
        cur = conn.cursor()
        blocks = json.dumps(note["blocks"], ensure_ascii=False)
        cur.execute(
            """
            INSERT INTO notes (slug, title, description, category, status, blocks, course_link, published_at)
            VALUES (%s, %s, %s, %s, 'published', %s, %s, %s)
            ON DUPLICATE KEY UPDATE
              title=VALUES(title), description=VALUES(description), category=VALUES(category),
              blocks=VALUES(blocks), course_link=VALUES(course_link), published_at=VALUES(published_at)
            """,
            (
                note["slug"],
                note["title"],
                note["description"],
                note["category"],
                blocks,
                note.get("course_link"),
                note.get("published_at"),
            ),
        )
        conn.commit()
        cur.close()
        conn.close()

    def list_comments(self, note_id):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute(
            """
            SELECT c.id, c.content, c.created_at, c.parent_id,
                   u.name, u.email,
                   pu.name AS parent_user_name, pu.email AS parent_user_email
            FROM comments c JOIN users u ON c.user_id = u.id
            LEFT JOIN comments pc ON c.parent_id = pc.id
            LEFT JOIN users pu ON pc.user_id = pu.id
            WHERE c.note_id=%s AND c.is_hidden=0
            ORDER BY c.created_at ASC
            """,
            (note_id,),
        )
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return rows

    def get_comment_by_id(self, comment_id):
        conn = self.require_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT * FROM comments WHERE id=%s", (comment_id,))
        row = cur.fetchone()
        cur.close()
        conn.close()
        return row

    def create_comment(self, note_id, user_id, content, parent_id=None):
        conn = self.require_connection()
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO comments (note_id, user_id, parent_id, content) VALUES (%s,%s,%s,%s)",
            (note_id, user_id, parent_id, content),
        )
        conn.commit()
        cid = cur.lastrowid
        cur.close()
        conn.close()
        return cid

    def delete_comment_by_id(self, comment_id):
        conn = self.require_connection()
        cur = conn.cursor()
        cur.execute("DELETE FROM comments WHERE id=%s", (comment_id,))
        affected = cur.rowcount
        conn.commit()
        cur.close()
        conn.close()
        return affected > 0
