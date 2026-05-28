import datetime
import uuid

from flask import jsonify

import config
from db import NotesDB


class HandlePayment(NotesDB):
    def __init__(self, app, db_config):
        super().__init__(db_config)
        self.app = app
        self.price = config.PAYMENT_PRICE_NOTES_CNY
        self.subject = config.PAYMENT_SUBJECT

    def _order_no(self):
        return f"NT{datetime.datetime.utcnow().strftime('%Y%m%d%H%M%S')}{uuid.uuid4().hex[:8].upper()}"

    def create_order(self, user_id):
        if self.is_user_paid(user_id):
            return jsonify({"error": "你已拥有全部笔记访问权限"}), 400

        order_no = self._order_no()
        self.create_payment_order(order_no, user_id, self.price, self.subject)
        return jsonify(
            {
                "order_no": order_no,
                "amount": self.price,
                "subject": self.subject,
                "message": "开发环境可调用 mock-complete 完成支付",
            }
        ), 200

    def mock_complete(self, user_id, order_no):
        if not config.ALLOW_MOCK_PAYMENT:
            return jsonify({"error": "Mock 支付未启用"}), 403

        ok = self.mark_order_paid(order_no, user_id)
        if not ok:
            return jsonify({"error": "订单不存在"}), 404

        return jsonify({"message": "支付成功，已解锁全部笔记", "is_paid": True}), 200
