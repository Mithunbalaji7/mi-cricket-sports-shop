"""
security.py
------------
Password hashing + misc token helpers implemented purely with the
Python standard library (hashlib + secrets) so the project has ZERO
dependency on any web framework, including Flask/Werkzeug.

Format stored in the DB:  pbkdf2_sha256$<iterations>$<salt_hex>$<hash_hex>
"""

import hashlib
import hmac
import secrets

_ALGO = "sha256"
_ITERATIONS = 260_000
_SALT_BYTES = 16


def hash_password(plain_password: str) -> str:
    salt = secrets.token_hex(_SALT_BYTES)
    digest = hashlib.pbkdf2_hmac(
        _ALGO, plain_password.encode("utf-8"), bytes.fromhex(salt), _ITERATIONS
    ).hex()
    return f"pbkdf2_{_ALGO}${_ITERATIONS}${salt}${digest}"


def verify_password(plain_password: str, stored_hash: str) -> bool:
    try:
        algo_part, iterations_str, salt, digest = stored_hash.split("$")
        algo = algo_part.replace("pbkdf2_", "")
        iterations = int(iterations_str)
    except (ValueError, AttributeError):
        return False

    new_digest = hashlib.pbkdf2_hmac(
        algo, plain_password.encode("utf-8"), bytes.fromhex(salt), iterations
    ).hex()
    return hmac.compare_digest(new_digest, digest)


def generate_token(num_bytes: int = 32) -> str:
    """Used for session tokens, guest cart ids, forgot-password tokens."""
    return secrets.token_hex(num_bytes)


def generate_order_number() -> str:
    import datetime
    stamp = datetime.datetime.now().strftime("%Y%m%d")
    suffix = secrets.token_hex(3).upper()
    return f"MICS-{stamp}-{suffix}"
