import smtplib
from email.mime.text import MIMEText
from email.header import Header
from email.utils import formataddr
import uuid
from dotenv import load_dotenv
import os


def generate_verify_token():
    return str(uuid.uuid4())
    
def send_email(subject, body, to_email):
    # 邮箱配置
    load_dotenv()
    smtp_server = os.getenv("SMTP_SERVER")
    smtp_port = os.getenv("SMTP_PORT") # SSL port
    sender_email = os.getenv("SENDER_EMAIL")
    sender_password = os.getenv("SENDER_PASSWORD")
    receiver_email = to_email

    # 构建 MIME 消息
    msg = MIMEText(body, 'plain', 'utf-8')
    msg['From'] = formataddr(("EDA 自学笔记 官方", sender_email))
    msg['To'] = Header("Recipient", 'utf-8')
    msg['Subject'] = Header(subject, 'utf-8')

    # 发送邮件
    try:
        server = smtplib.SMTP_SSL(smtp_server, smtp_port)
        print("Server connected")
        server.login(sender_email, sender_password)
        print("Login successful")
        server.sendmail(sender_email, [receiver_email], msg.as_string())
        server.quit()
        print("Email sent successfully")
        print("end")
    except Exception as e:
        print(f"Failed to send email: {e}")
