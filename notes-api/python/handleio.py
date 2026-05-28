import datetime

import jwt
from flask import jsonify, redirect, request
from werkzeug.security import check_password_hash, generate_password_hash

import config
from db import NotesDB
from sen_email_test import generate_verify_token, send_email


class HandleIO(NotesDB):
    def __init__(self, app, db_config):
        super().__init__(db_config)
        self.app = app

    def _build_url(self, base_url, path):
        return f"{base_url.rstrip('/')}/{path.lstrip('/')}"

    def signup(self):
        data = request.get_json() or {}
        email = (data.get("email") or "").strip().lower()
        password = data.get("password") or ""
        name = (data.get("name") or "").strip() or None

        if not email or not password:
            return jsonify({"error": "邮箱和密码必填"}), 400
        if len(password) < 8:
            return jsonify({"error": "密码至少 8 位"}), 400
        if self.get_user_by_email(email):
            return jsonify({"error": "该邮箱已注册"}), 400

        verify_token = generate_verify_token()
        self.create_user(email, generate_password_hash(password), name, verify_token)

        verify_url = self._build_url(
            config.BACKEND_PUBLIC_BASE_URL, f"/api/verify_email?token={verify_token}"
        )
        body = f"请点击以下链接完成邮箱验证：\n{verify_url}\n如果不是你本人操作，请忽略此邮件。"
        try:
            send_email(config.EMAIL_VERIFY_SUBJECT, body, email)
        except Exception as e:
            print(f"send_email failed: {e}")
            if config.ALLOW_DEV_VERIFY_URL:
                return jsonify(
                    {
                        "message": "注册成功（邮件发送失败，开发环境请用下方链接验证）",
                        "dev_verify_url": verify_url,
                    }
                ), 200
            return jsonify({"error": "邮件发送失败"}), 500

        return jsonify({"message": "注册成功，请查收验证邮件并点击链接完成验证！"}), 200

    def login(self):
        data = request.get_json() or {}
        email = (data.get("email") or "").strip().lower()
        password = data.get("password") or ""

        if not email or not password:
            return jsonify({"error": "邮箱和密码必填"}), 400

        user = self.get_user_by_email(email)
        if not user:
            return jsonify({"error": "该邮箱未注册，请先注册", "code": "not_registered"}), 404
        if not check_password_hash(user["password"], password):
            return jsonify({"error": "密码错误，请重试", "code": "wrong_password"}), 401
        if not user.get("is_verified"):
            return jsonify({"error": "请先完成邮箱验证！", "code": "email_not_verified"}), 403

        token = jwt.encode(
            {
                "user_id": user["id"],
                "email": user["email"],
                "role": user["role"],
                "exp": datetime.datetime.utcnow()
                + datetime.timedelta(hours=config.JWT_EXPIRE_HOURS),
            },
            self.app.config["SECRET_KEY"],
            algorithm="HS256",
        )
        ent = self.get_entitlement(user["id"])
        return jsonify(
            {
                "token": token,
                "role": user["role"],
                "is_paid": ent["is_paid"],
                "email": user["email"],
                "name": user.get("name"),
                "message": "Login successful",
            }
        ), 200

    def verify_email(self):
        token = request.args.get("token")
        if not token:
            return jsonify({"error": "Missing token"}), 400
        ok = self.verify_user_by_token(token)
        if not ok:
            return redirect(config.VERIFY_FAIL_URL, code=302)
        return redirect(config.VERIFY_SUCCESS_URL, code=302)

    def resend_verification(self):
        data = request.get_json() or {}
        email = (data.get("email") or "").strip().lower()
        if not email:
            return jsonify({"error": "邮箱必填"}), 400

        user = self.get_user_by_email(email)
        if not user:
            return jsonify({"message": "若该邮箱已注册，验证邮件将发送到您的邮箱"}), 200
        if user.get("is_verified"):
            return jsonify({"message": "该邮箱已完成验证，请直接登录"}), 200

        verify_token = generate_verify_token()
        self.update_verify_token(user["id"], verify_token)
        verify_url = self._build_url(
            config.BACKEND_PUBLIC_BASE_URL, f"/api/verify_email?token={verify_token}"
        )
        try:
            send_email(config.EMAIL_VERIFY_SUBJECT, f"请点击以下链接完成邮箱验证：\n{verify_url}\n", email)
        except Exception as e:
            print(f"resend email failed: {e}")
            payload = {"error": "邮件发送失败"}
            if config.ALLOW_DEV_VERIFY_URL:
                payload["dev_verify_url"] = verify_url
            return jsonify(payload), 503

        return jsonify({"message": "验证邮件已发送，请查收邮箱"}), 200

    def forgot_password(self):
        data = request.get_json() or {}
        email = (data.get("email") or "").strip().lower()
        generic_msg = "若该邮箱已注册，重置密码邮件将发送到您的邮箱"
        if not email:
            return jsonify({"message": generic_msg}), 200

        user = self.get_user_by_email(email)
        if not user:
            return jsonify({"message": generic_msg}), 200

        reset_token = generate_verify_token()
        self.update_reset_token(
            user["id"], reset_token, expire_minutes=config.PASSWORD_RESET_EXPIRE_MINUTES
        )
        reset_url = self._build_url(
            config.PASSWORD_RESET_URL, f"?token={reset_token}"
        )
        body = (
            f"请点击以下链接重置密码（{config.PASSWORD_RESET_EXPIRE_MINUTES}分钟内有效）：\n"
            f"{reset_url}\n"
            "如果不是你本人操作，请忽略此邮件。"
        )

        try:
            send_email(config.PASSWORD_RESET_SUBJECT, body, email)
        except Exception as e:
            print(f"send reset email failed: {e}")
            payload = {"message": generic_msg}
            if config.ALLOW_DEV_VERIFY_URL:
                payload["dev_reset_url"] = reset_url
            return jsonify(payload), 200

        return jsonify({"message": generic_msg}), 200

    def reset_password(self):
        data = request.get_json() or {}
        token = (data.get("token") or "").strip()
        new_password = data.get("password") or ""

        if not token:
            return jsonify({"error": "缺少 token"}), 400
        if len(new_password) < 8:
            return jsonify({"error": "密码至少 8 位"}), 400

        user = self.get_user_by_reset_token(token)
        if not user:
            return jsonify({"error": "重置链接无效或已过期"}), 400

        self.reset_user_password(user["id"], generate_password_hash(new_password))
        return jsonify({"message": "密码重置成功，请使用新密码登录"}), 200

    def entitlement(self):
        from util import get_user_id_from_token

        try:
            user_id = get_user_id_from_token(request, self.app)
        except Exception as e:
            return jsonify({"error": str(e)}), 401

        ent = self.get_entitlement(user_id)
        if not ent:
            return jsonify({"error": "用户不存在"}), 404

        return jsonify(
            {
                "logged_in": True,
                "can_access_all_notes": ent["is_paid"],
                "role": ent["role"],
                "is_paid": ent["is_paid"],
                "email": ent["email"],
                "name": ent["name"],
            }
        ), 200
