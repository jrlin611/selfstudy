import sys

from werkzeug.security import generate_password_hash

import config
from bootstrap_db import ensure_notes_database
from db import NotesDB

if not ensure_notes_database():
    sys.exit(1)

NOTES = [
    {
        "slug": "vim",
        "title": "Vim 速查笔记",
        "description": "启动、退出、移动、删除、复制粘贴与宏录制。",
        "category": "编辑器 / 工具",
        "course_link": "https://www.youtube.com/watch?v=IiwGbcd8S7I",
        "published_at": "2026-05-20",
        "blocks": [{"type": "heading", "level": 2, "text": "概述", "id": "overview"}],
    },
    {
        "slug": "linux-basic",
        "title": "Linux 常用命令",
        "description": "文件、权限、进程与管道。",
        "category": "Linux / 命令行",
        "published_at": "2026-05-18",
        "blocks": [{"type": "code", "language": "bash", "code": "ls -la\ncd ~"}],
    },
    {
        "slug": "python-basics",
        "title": "Python 基础语法",
        "description": "变量、控制流、函数与模块入门。",
        "category": "Python / 数据",
        "published_at": "2026-05-15",
        "blocks": [{"type": "code", "language": "python", "code": 'print("Hello")'}],
    },
]

db = NotesDB(config.DB_CONFIG)
db.init_db()
for n in NOTES:
    db.upsert_note(n)

admin_email = config.ADMIN_EMAIL
admin_pass = config.ADMIN_PASSWORD
existing = db.get_user_by_email(admin_email)
hashed = generate_password_hash(admin_pass)

conn = db.require_connection()
cur = conn.cursor()
if existing:
    cur.execute(
        """
        UPDATE users SET password=%s, role='admin', is_verified=1, is_paid=1, verify_token=NULL, name=%s
        WHERE email=%s
        """,
        (hashed, config.ADMIN_NAME, admin_email),
    )
else:
    cur.execute(
        """
        INSERT INTO users (email, password, name, role, is_verified, is_paid)
        VALUES (%s, %s, %s, 'admin', 1, 1)
        """,
        (admin_email, hashed, config.ADMIN_NAME),
    )
conn.commit()
cur.close()
conn.close()
print("Seed OK. Admin:", admin_email)
