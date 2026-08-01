class ApiError(Exception):
    """Raised by route handlers; caught centrally in server.py and
    turned into a JSON error response with the right HTTP status."""

    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status
