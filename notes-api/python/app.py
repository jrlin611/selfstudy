from functools import wraps

from flask import Flask, jsonify, request
from flask_cors import CORS

import config
from db import NotesDB
from handlecomments import HandleComments
from handleio import HandleIO
from handlenotes import HandleNotes
from handlepayment import HandlePayment
from util import get_user_id_from_token

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": config.CORS_ORIGINS}})
app.config["SECRET_KEY"] = config.SECRET_KEY

db = NotesDB(config.DB_CONFIG)
db.init_db()

io = HandleIO(app, config.DB_CONFIG)
notes = HandleNotes(config.DB_CONFIG)
comments = HandleComments(config.DB_CONFIG)
payment = HandlePayment(app, config.DB_CONFIG)


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            request.context_user_id = get_user_id_from_token(request, app)
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({"error": str(e)}), 401

    return decorated


def optional_token(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        request.context_user_id = None
        request.context_can_access = False
        auth = request.headers.get("Authorization")
        if auth:
            try:
                uid = get_user_id_from_token(request, app)
                request.context_user_id = uid
                request.context_can_access = db.is_user_paid(uid)
            except Exception:
                pass
        return f(*args, **kwargs)

    return decorated


@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/api/signup", methods=["POST"])
def signup():
    return io.signup()


@app.route("/api/login", methods=["POST"])
def login():
    return io.login()


@app.route("/api/verify_email", methods=["GET"])
def verify_email():
    return io.verify_email()


@app.route("/api/resend_verification", methods=["POST"])
def resend_verification():
    return io.resend_verification()


@app.route("/api/forgot_password", methods=["POST"])
def forgot_password():
    return io.forgot_password()


@app.route("/api/reset_password", methods=["POST"])
def reset_password():
    return io.reset_password()


@app.route("/api/user/entitlement", methods=["GET"])
@token_required
def entitlement():
    return io.entitlement()


@app.route("/api/notes", methods=["GET"])
def list_notes():
    return notes.list_notes()


@app.route("/api/notes/<slug>", methods=["GET"])
@optional_token
def get_note(slug):
    return notes.get_note(
        slug,
        user_id=request.context_user_id,
        can_access=request.context_can_access,
    )


@app.route("/api/comments", methods=["GET"])
def list_comments():
    note_id = request.args.get("noteId")
    if not note_id:
        return jsonify({"error": "缺少 noteId"}), 400
    return comments.list_for_note(int(note_id))


@app.route("/api/comments", methods=["POST"])
@token_required
def create_comment():
    data = request.get_json() or {}
    note_id = data.get("noteId")
    if not note_id:
        return jsonify({"error": "缺少 noteId"}), 400
    return comments.add_comment(int(note_id), request.context_user_id)


@app.route("/api/comments/<int:comment_id>", methods=["DELETE"])
@token_required
def delete_comment(comment_id):
    return comments.delete_comment(comment_id, request.context_user_id)


@app.route("/api/payment/create", methods=["POST"])
@token_required
def payment_create():
    return payment.create_order(request.context_user_id)


@app.route("/api/payment/mock-complete", methods=["POST"])
@token_required
def payment_mock():
    data = request.get_json() or {}
    order_no = data.get("orderNo") or data.get("order_no")
    if not order_no:
        return jsonify({"error": "缺少 orderNo"}), 400
    return payment.mock_complete(request.context_user_id, order_no)


if __name__ == "__main__":
    app.run(host=config.FLASK_HOST, port=config.PORT, debug=config.FLASK_DEBUG)
