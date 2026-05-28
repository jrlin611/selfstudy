import json

from flask import jsonify, request

from db import NotesDB


class HandleNotes(NotesDB):
    def _iter_block_texts(self, blocks):
        for b in blocks or []:
            btype = b.get("type")
            if btype in ("heading", "paragraph"):
                t = (b.get("text") or "").strip()
                if t:
                    yield t
            elif btype == "list":
                for it in b.get("items") or []:
                    t = str(it).strip()
                    if t:
                        yield t
            elif btype == "code":
                t = (b.get("code") or "").strip()
                if t:
                    yield t
            elif btype == "toggle":
                title = (b.get("title") or "").strip()
                if title:
                    yield title
                yield from self._iter_block_texts(b.get("children") or [])

    def _make_snippet(self, text, q):
        if not text:
            return None
        ql = (q or "").strip().lower()
        if not ql:
            return None
        lower = text.lower()
        idx = lower.find(ql)
        if idx < 0:
            return None
        start = max(0, idx - 36)
        end = min(len(text), idx + len(ql) + 56)
        snippet = text[start:end].strip()
        if start > 0:
            snippet = "..." + snippet
        if end < len(text):
            snippet = snippet + "..."
        return snippet

    def _find_match_snippet(self, blocks_raw, q):
        if not q or not blocks_raw:
            return None
        try:
            blocks = json.loads(blocks_raw)
        except Exception:
            return None
        for text in self._iter_block_texts(blocks):
            snippet = self._make_snippet(text, q)
            if snippet:
                return snippet
        return None

    def list_notes(self):
        q = request.args.get("q")
        category = request.args.get("category")
        rows = self.list_published_notes(q=q, category=category or None)
        return jsonify(
            [
                {
                    "id": str(r["id"]),
                    "slug": r["slug"],
                    "title": r["title"],
                    "description": r["description"] or "",
                    "category": r["category"],
                    "publishedAt": r["published_at"].isoformat() if r["published_at"] else "",
                    "matchSnippet": self._find_match_snippet(r.get("blocks"), q),
                }
                for r in rows
            ]
        ), 200

    def get_note(self, slug, user_id=None, can_access=False):
        row = self.get_note_by_slug(slug)
        if not row:
            return jsonify({"error": "笔记不存在"}), 404

        preview = {
            "id": str(row["id"]),
            "slug": row["slug"],
            "title": row["title"],
            "description": row["description"] or "",
            "category": row["category"],
            "courseLink": row.get("course_link"),
            "publishedAt": row["published_at"].isoformat() if row["published_at"] else "",
            "hasAccess": can_access,
        }

        if not can_access:
            return jsonify({**preview, "blocks": []}), 200

        return jsonify({**preview, "blocks": json.loads(row["blocks"])}), 200
