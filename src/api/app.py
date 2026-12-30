import os

from fastapi import FastAPI
from starlette.middleware.sessions import SessionMiddleware

from .routes import auth, frontend, health, dashboard, guild, bot


def create_app(lifespan) -> FastAPI:
    app = FastAPI(lifespan=lifespan)

    secret = os.getenv("SESSION_SECRET")
    if not secret:
        raise ValueError("SESSION_SECRET environment variable is missing")

    app.add_middleware(
        SessionMiddleware,
        secret_key=secret,
        max_age=7 * 24 * 60 * 60,
        session_cookie="session",
        same_site="lax",
        https_only=os.getenv("COOKIE_SECURE", "true").lower() == "true",
    )

    app.include_router(health.router)
    app.include_router(dashboard.router)
    app.include_router(guild.router)
    app.include_router(bot.router)
    app.include_router(auth.router)

    frontend.register(app)
    return app