import logging
import os
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError
from app.services.roombookings import AlreadyHasBookingError

from app.api.createlisting import router as apartment_router
from app.api.deletelisting import router as delete_apartment_router
from app.api.getlisting import router as get_apartment_router
from app.api.identity import router as identity_router
from app.api.roombookings import router as room_booking_router
from app.api.updatelisting import router as update_apartment_router
from app.api.stays import router as admin_stays


logger = logging.getLogger("app.errors")
app_environment = os.getenv("APP_ENV", "development").lower()

app = FastAPI()


@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = str(uuid4())
    request.state.request_id = request_id
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response


@app.exception_handler(SQLAlchemyError)
async def handle_database_error(request: Request, error: SQLAlchemyError) -> JSONResponse:
    request_id = getattr(request.state, "request_id", str(uuid4()))
    logger.exception(
        "Database error request_id=%s method=%s path=%s",
        request_id,
        request.method,
        request.url.path,
    )

    if isinstance(error, IntegrityError):
        status_code = 409
    elif isinstance(error, OperationalError):
        status_code = 503
    else:
        status_code = 500

    detail = "Database request failed."
    if app_environment == "development":
        original_error = getattr(error, "orig", error)
        detail = f"{type(original_error).__name__}: {original_error}"

    return JSONResponse(
        status_code=status_code,
        content={"detail": detail, "error_id": request_id},
        headers={"X-Request-ID": request_id},
    )


@app.exception_handler(Exception)
async def handle_unexpected_error(request: Request, error: Exception) -> JSONResponse:
    request_id = getattr(request.state, "request_id", str(uuid4()))
    logger.exception(
        "Unhandled error request_id=%s method=%s path=%s",
        request_id,
        request.method,
        request.url.path,
    )

    detail = "Unexpected server error."
    if app_environment == "development":
        detail = f"{type(error).__name__}: {error}"

    return JSONResponse(
        status_code=500,
        content={"detail": detail, "error_id": request_id},
        headers={"X-Request-ID": request_id},
    )

@app.exception_handler(AlreadyHasBookingError)
async def handle_already_has_booking(request: Request, error: AlreadyHasBookingError) -> JSONResponse:
    return JSONResponse(
        status_code=409,
        content={"detail": str(error), "code": "ALREADY_HAS_BOOKING"},
    )

app.include_router(apartment_router)
app.include_router(room_booking_router)
app.include_router(identity_router)
app.include_router(get_apartment_router)
app.include_router(update_apartment_router)
app.include_router(delete_apartment_router)
app.include_router(admin_stays)