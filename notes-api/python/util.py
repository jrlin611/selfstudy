import jwt


def get_user_id_from_token(request, app):
    auth_header = request.headers.get("Authorization")
    if not auth_header:
        raise Exception("No token provided")

    try:
        token = auth_header.split(" ")[1]
        payload = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
        return payload["user_id"]
    except jwt.ExpiredSignatureError:
        raise Exception("Token has expired")
    except jwt.InvalidTokenError:
        raise Exception("Invalid token")
    except Exception as e:
        raise Exception(f"Error processing token: {str(e)}")
