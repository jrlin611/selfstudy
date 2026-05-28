import argparse
import html
import json
import re
import shutil
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse

def _norm(text: str) -> str:
    s = html.unescape(text or "")
    s = re.sub(r"\s+", " ", s).strip()
    return s


def _norm_code(text: str) -> str:
    s = html.unescape(text or "")
    s = s.replace("\r\n", "\n").replace("\r", "\n")
    return s.strip("\n")


def _slugify(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r"[^a-z0-9\u4e00-\u9fff]+", "-", s)
    s = re.sub(r"-{2,}", "-", s).strip("-")
    return s or "note"


def _infer_description(blocks: list[dict], fallback: str) -> str:
    def walk(items):
        for b in items:
            btype = b.get("type")
            if btype == "paragraph":
                txt = _norm(b.get("text", ""))
                if txt:
                    return txt
            if btype == "list":
                arr = b.get("items") or []
                if arr:
                    txt = _norm(str(arr[0]))
                    if txt:
                        return txt
            if btype == "toggle":
                title = _norm(b.get("title", ""))
                if title:
                    return title
                found = walk(b.get("children") or [])
                if found:
                    return found
        return ""

    desc = walk(blocks)
    if not desc:
        return fallback
    return desc[:160]


def _sql_quote(value) -> str:
    if value is None:
        return "NULL"
    s = str(value)
    s = s.replace("\\", "\\\\").replace("'", "\\'")
    return f"'{s}'"


def build_upsert_sql(note: dict) -> str:
    blocks_json = json.dumps(note["blocks"], ensure_ascii=False)
    values = {
        "slug": _sql_quote(note["slug"]),
        "title": _sql_quote(note["title"]),
        "description": _sql_quote(note["description"]),
        "category": _sql_quote(note["category"]),
        "blocks": _sql_quote(blocks_json),
        "course_link": _sql_quote(note.get("course_link")) if note.get("course_link") else "NULL",
        "published_at": _sql_quote(note.get("published_at")) if note.get("published_at") else "NULL",
    }
    return f"""
INSERT INTO notes (slug, title, description, category, status, blocks, course_link, published_at)
VALUES ({values["slug"]}, {values["title"]}, {values["description"]}, {values["category"]}, 'published', {values["blocks"]}, {values["course_link"]}, {values["published_at"]})
ON DUPLICATE KEY UPDATE
  title=VALUES(title),
  description=VALUES(description),
  category=VALUES(category),
  status='published',
  blocks=VALUES(blocks),
  course_link=VALUES(course_link),
  published_at=VALUES(published_at);
""".strip()


class NotionHtmlToBlocksParser(HTMLParser):
    def __init__(self, image_resolver=None):
        super().__init__(convert_charrefs=True)
        self.blocks = []
        self.title = ""
        self.course_link = None
        self.image_resolver = image_resolver

        self._capture = None
        self._buffer = []
        self._in_pre = False
        self._list_buffer = []
        self._details_stack = []
        self._in_a = False
        self._a_href = None
        self._code_language = "text"
        self._in_figure_image = False

    def _add_block(self, block):
        if self._details_stack:
            self._details_stack[-1]["children"].append(block)
        else:
            self.blocks.append(block)

    def _flush_list(self):
        if not self._list_buffer:
            return
        self._add_block({"type": "list", "style": "bulleted", "items": self._list_buffer[:]})
        self._list_buffer = []

    def handle_starttag(self, tag, attrs):
        attrs_d = dict(attrs or [])
        if tag == "br" and self._capture:
            self._buffer.append("\n" if self._capture == "code" else " ")
            return
        if tag == "figure":
            css_class = attrs_d.get("class", "")
            self._in_figure_image = "image" in css_class.split()
            return
        if tag == "img" and self._in_figure_image:
            src = attrs_d.get("src")
            if src:
                resolved = self.image_resolver(src) if self.image_resolver else src
                self._flush_list()
                self._add_block({"type": "image", "src": resolved, "alt": ""})
            return
        if tag == "pre":
            self._in_pre = True
        elif tag == "code" and self._in_pre:
            self._capture = "code"
            self._buffer = []
            css_class = attrs_d.get("class", "")
            m = re.search(r"language-([a-zA-Z0-9_+-]+)", css_class)
            self._code_language = (m.group(1).lower() if m else "text")
        elif tag in ("h1", "h2", "h3", "p", "li", "summary"):
            self._capture = tag
            self._buffer = []
        elif tag == "details":
            self._flush_list()
            self._details_stack.append({"summary": "", "children": []})
        elif tag == "a":
            self._in_a = True
            self._a_href = attrs_d.get("href")

    def handle_endtag(self, tag):
        if tag == "a":
            self._in_a = False
            self._a_href = None
            return
        if tag == "figure":
            self._in_figure_image = False
            return

        if tag == "pre":
            self._in_pre = False
            return

        if self._capture is None:
            if tag == "details" and self._details_stack:
                self._flush_list()
                d = self._details_stack.pop()
                title = _norm(d["summary"]) or "Toggle"
                self._add_block({"type": "toggle", "title": title, "children": d["children"]})
            return

        capture = self._capture
        if capture == "code":
            text = _norm_code("".join(self._buffer))
        else:
            text = _norm("".join(self._buffer))

        if tag == capture:
            if capture == "h1":
                if not self.title and text:
                    self.title = text
            elif capture in ("h2", "h3"):
                self._flush_list()
                if text:
                    level = 2 if capture == "h2" else 3
                    self._add_block({"type": "heading", "level": level, "text": text})
            elif capture == "p":
                self._flush_list()
                if text:
                    self._add_block({"type": "paragraph", "text": text})
            elif capture == "li":
                if text:
                    self._list_buffer.append(text)
            elif capture == "code":
                self._flush_list()
                if text:
                    self._add_block(
                        {"type": "code", "language": self._code_language, "code": text}
                    )
            elif capture == "summary":
                if self._details_stack:
                    self._details_stack[-1]["summary"] = text

            self._capture = None
            self._buffer = []

        if tag == "details" and self._details_stack:
            self._flush_list()
            d = self._details_stack.pop()
            title = _norm(d["summary"]) or "Toggle"
            self._add_block({"type": "toggle", "title": title, "children": d["children"]})

    def handle_data(self, data):
        if self._capture:
            self._buffer.append(data)

    def handle_entityref(self, name):
        if self._capture:
            self._buffer.append(f"&{name};")

    def handle_charref(self, name):
        if self._capture:
            self._buffer.append(f"&#{name};")

    def close(self):
        super().close()
        self._flush_list()


def parse_html(path: Path):
    text = path.read_text(encoding="utf-8", errors="ignore")
    parser = NotionHtmlToBlocksParser()
    parser.feed(text)
    parser.close()

    if not parser.title:
        m = re.search(r"<title>(.*?)</title>", text, flags=re.IGNORECASE | re.DOTALL)
        parser.title = _norm(m.group(1)) if m else path.stem

    if not parser.course_link:
        m = re.search(r"https?://[^\s\"'<>]+", text)
        parser.course_link = m.group(0) if m else None

    return parser.title, parser.blocks, parser.course_link


def _build_image_resolver(html_path: Path, slug: str):
    workspace = html_path.parent.parent
    public_dir = workspace / "notes-web" / "public" / "imported" / slug
    public_dir.mkdir(parents=True, exist_ok=True)
    cache = {}

    def resolve(src: str) -> str:
        raw = (src or "").strip()
        if not raw:
            return raw
        parsed = urlparse(raw)
        if parsed.scheme in ("http", "https"):
            return raw

        rel_path = unquote(raw)
        src_path = (html_path.parent / rel_path).resolve()
        if not src_path.exists():
            return raw
        if src_path in cache:
            return cache[src_path]

        target = public_dir / src_path.name
        if target.exists() and src_path.read_bytes() != target.read_bytes():
            target = public_dir / f"{src_path.stem}-{abs(hash(str(src_path))) % 100000}{src_path.suffix}"

        shutil.copy2(src_path, target)
        web_path = f"/imported/{slug}/{target.name}"
        cache[src_path] = web_path
        return web_path

    return resolve


def main():
    ap = argparse.ArgumentParser(description="Generate MySQL UPSERT SQL from one Notion-exported HTML file")
    ap.add_argument("html_file", help="Path to exported .html file")
    ap.add_argument("--slug", help="Slug to store in notes table")
    ap.add_argument("--title", help="Override title parsed from HTML")
    ap.add_argument("--description", default="", help="Description text")
    ap.add_argument("--category", default="编辑器 / 工具", help="Category shown in frontend")
    ap.add_argument("--published-at", default=date.today().isoformat(), help="YYYY-MM-DD")
    ap.add_argument("--course-link", help="Optional course link")
    ap.add_argument("--output-sql", help="Write generated SQL to this file path")
    args = ap.parse_args()

    html_path = Path(args.html_file).expanduser().resolve()
    if not html_path.exists():
        raise FileNotFoundError(f"HTML file not found: {html_path}")

    preview_title, _, _ = parse_html(html_path)
    title = args.title or preview_title or html_path.stem
    slug = args.slug or _slugify(title)
    image_resolver = _build_image_resolver(html_path, slug)

    text = html_path.read_text(encoding="utf-8", errors="ignore")
    parser = NotionHtmlToBlocksParser(image_resolver=image_resolver)
    parser.feed(text)
    parser.close()

    parsed_title = parser.title
    blocks = parser.blocks
    parsed_course_link = parser.course_link
    title = args.title or parsed_title or html_path.stem
    fallback_desc = f"导入自 Notion HTML：{html_path.name}"
    description = args.description or _infer_description(blocks, fallback_desc)
    course_link = args.course_link or parsed_course_link

    note = {
        "slug": slug,
        "title": title,
        "description": description,
        "category": args.category,
        "course_link": course_link,
        "published_at": args.published_at,
        "blocks": blocks or [{"type": "paragraph", "text": "（导入内容为空）"}],
    }

    sql = build_upsert_sql(note)
    if args.output_sql:
        out_path = Path(args.output_sql).expanduser().resolve()
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(sql + "\n", encoding="utf-8")
        print("-- SQL generated. This script does NOT write into MySQL automatically.")
        print(f"-- slug={slug} title={title} blocks={len(note['blocks'])}")
        print(f"-- SQL saved to: {out_path}")
        print("-- Example execute command:")
        print(f"mysql -h127.0.0.1 -u<user> -p<password> -D <database> < \"{out_path}\"")
        return

    print("-- SQL generated. This script does NOT write into MySQL automatically.")
    print(f"-- slug={slug} title={title} blocks={len(note['blocks'])}")
    print()
    print(sql)
    print()
    print("-- Example execute command (edit credentials as needed):")
    print("mysql -h127.0.0.1 -u<user> -p<password> -D <database> -e \"<PASTE_SQL_HERE>\"")


if __name__ == "__main__":
    main()
