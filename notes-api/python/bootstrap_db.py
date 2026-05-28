import sys

import mysql.connector
from mysql.connector import Error

import config


def ensure_notes_database() -> bool:
    db_name = config.MYSQL_DB
    try:
        conn = mysql.connector.connect(
            host=config.MYSQL_HOST,
            user=config.MYSQL_USER,
            password=config.MYSQL_PASSWORD,
        )
        cur = conn.cursor()
        cur.execute(
            f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
        conn.commit()
        cur.close()
        conn.close()
        print(f"[mysql] database {db_name} ready")
        return True
    except Error as e:
        print(f"[mysql] cannot create/access `{db_name}`: {e}")
        print("Run once as admin:")
        print("  sudo mysql < ../../scripts/init_mysql.sql")
        return False


if __name__ == "__main__":
    sys.exit(0 if ensure_notes_database() else 1)
