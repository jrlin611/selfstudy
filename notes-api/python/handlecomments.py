from datetime import datetime

from flask import jsonify, request

from db import NotesDB


class HandleComments(NotesDB):
    def list_for_note(self, note_id):
        rows = super().list_comments(note_id)
        return jsonify(
            [
                {
                    "id": str(r["id"]),
                    "noteId": str(note_id),
                    "parentId": str(r["parent_id"]) if r.get("parent_id") else None,
                    "content": r["content"],
                    "createdAt": r["created_at"].isoformat(),
                    "userName": r["name"] or r["email"].split("@")[0],
                    "replyToUserName": (
                        r["parent_user_name"]
                        or (r["parent_user_email"].split("@")[0] if r.get("parent_user_email") else None)
                    ),
                }
                for r in rows
            ]
        ), 200

    def add_comment(self, note_id, user_id):
        data = request.get_json() or {}
        content = (data.get("content") or "").strip()
        parent_id = data.get("parentId")
        if not content:
            return jsonify({"error": "留言内容不能为空"}), 400
        if len(content) > 1000:
            return jsonify({"error": "留言过长"}), 400

        note = self.get_note_by_id(note_id)
        if not note:
            return jsonify({"error": "笔记不存在"}), 404

        parent_comment = None
        reply_to_user_name = None
        if parent_id not in (None, ""):
            try:
                parent_id = int(parent_id)
            except ValueError:
                return jsonify({"error": "parentId 无效"}), 400
            parent_comment = self.get_comment_by_id(parent_id)
            if not parent_comment or int(parent_comment["note_id"]) != int(note_id):
                return jsonify({"error": "回复目标不存在"}), 404
            if parent_comment.get("parent_id"):
                return jsonify({"error": "仅支持二级评论，不能回复子评论"}), 400
            parent_user = self.get_user_by_id(parent_comment["user_id"])
            if parent_user:
                reply_to_user_name = parent_user.get("name") or parent_user["email"].split("@")[0]
        else:
            parent_id = None

        cid = super().create_comment(note_id, user_id, content, parent_id=parent_id)
        user = self.get_user_by_id(user_id)
        user_name = "用户"
        if user:
            user_name = user.get("name") or user["email"].split("@")[0]

        return jsonify(
            {
                "id": str(cid),
                "noteId": str(note_id),
                "parentId": str(parent_id) if parent_id else None,
                "content": content,
                "createdAt": datetime.utcnow().isoformat() + "Z",
                "userName": user_name,
                "replyToUserName": reply_to_user_name,
            }
        ), 201

    def delete_comment(self, comment_id, user_id):
        comment = self.get_comment_by_id(comment_id)
        if not comment:
            return jsonify({"error": "留言不存在"}), 404

        req_user = self.get_user_by_id(user_id)
        is_admin = bool(req_user and req_user.get("role") == "admin")
        if int(comment["user_id"]) != int(user_id) and not is_admin:
            return jsonify({"error": "无权限删除该留言"}), 403

        ok = self.delete_comment_by_id(comment_id)
        if not ok:
            return jsonify({"error": "删除失败"}), 500
        return jsonify({"ok": True, "deletedId": str(comment_id)}), 200
