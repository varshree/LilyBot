import os
import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from pathlib import Path

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI

load_dotenv()

from src.api.app import create_app
from src.api.routes.auth import create_oauth_client
from src.core.backups import ObjectStorageService
from src.core.bot import set_instance
from src.core.events.event_dispatcher import dispatcher
from src.lily import Lily
from src.core.events.loader import load_events


logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] [%(levelname)s] %(name)s: %(message)s",
)

logger = logging.getLogger("lily")

BASE_DIR = Path(__file__).resolve().parent
CONFIG_PATH = BASE_DIR / "storage" / "configs" / "Configs.db"


def on_bot_exit(task: asyncio.Task) -> None:
    if not task.cancelled() and task.exception():
        logger.critical("Bot crashed", exc_info=task.exception())


def start_backups(app: FastAPI) -> None:
    endpoint_url = os.getenv("OBJECT_STORAGE_ENDPOINT_URL")
    access_key = os.getenv("AWS_ACCESS_KEY_ID")
    secret_key = os.getenv("AWS_SECRET_ACCESS_KEY")
    region = os.getenv("REGION_NAME")
    bucket = os.getenv("BUCKET")

    if not (endpoint_url and access_key and secret_key and region and bucket):
        logger.warning("Object storage is not fully configured; backups disabled.")
        return

    storage = ObjectStorageService(
        endpoint_url=endpoint_url,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name=region,
        bucket=bucket,
    )
    storage.start_backup_scheduler(CONFIG_PATH)
    app.state.object_storage = storage
    logger.info("Backing up %s every 6 hours.", CONFIG_PATH)


@asynccontextmanager
async def lifespan(app: FastAPI):
    token = os.getenv("token")
    if not token:
        raise ValueError("TOKEN environment variable is missing")

    bot = Lily(events=dispatcher)
    set_instance(bot=bot)
    app.state.bot = bot

    load_events()

    start_backups(app)
    app.state.oauth = create_oauth_client()

    logger.info("Starting Lily")
    bot_task = asyncio.create_task(bot.start(token=token))
    bot_task.add_done_callback(on_bot_exit)
    app.state.bot_task = bot_task

    try:
        yield
    finally:
        logger.info("Shutting down Lily")
        await bot.close()
        with suppress(asyncio.CancelledError):
            await bot_task
        if app.state.oauth:
            await app.state.oauth.close()


app = create_app(lifespan)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000, workers=1, log_level="info")