# notes-api/python

Flask backend for notes-web.

## Quick start

```bash
cd notes-api/python
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python seed.py
python app.py
```

Health: `http://127.0.0.1:5000/api/health`

## Import Notion HTML as note

```bash
cd notes-api/python
source .venv/bin/activate
python import_notion_html.py "/absolute/path/to/your-export.html" \
  --slug "your-note-slug" \
  --category "编辑器 / 工具" \
  --published-at "2026-05-28"
```
