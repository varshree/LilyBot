from html import escape
from discord.utils import escape_markdown
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from ..dependencies import LilyBot

import json


DIST_DIR = (Path(__file__).resolve().parents[2] / "dashboard" / "dist").resolve()
BLOCKED_SEGMENTS = {"node_modules", "@id"}


def register(app: FastAPI) -> None:
    app.mount("/assets", StaticFiles(directory=DIST_DIR / "assets"), name="assets")
    app.add_api_route("/users/{username}", render_user_page, methods=["GET"], response_class=HTMLResponse)
    app.add_api_route("/{path:path}", serve_dashboard, include_in_schema=False)


async def serve_dashboard(path: str):
    if path.startswith("api/"):
        raise HTTPException(status_code=404)

    try:
        requested_file = (DIST_DIR / path).resolve()

        if not requested_file.is_relative_to(DIST_DIR):
            raise HTTPException(status_code=404)

        if requested_file.is_file():
            return FileResponse(requested_file)
    except (OSError, ValueError): 
        raise HTTPException(status_code=404)

    if BLOCKED_SEGMENTS & set(path.split("/")) or Path(path).suffix:
        raise HTTPException(status_code=404)

    return FileResponse(DIST_DIR / "index.html")


async def render_user_page(username: str, bot: LilyBot):
    result = await bot.get_db.get_user_by_name(username)
    user, component = result if result else (None, None)

    if not user:
        return HTMLResponse("User not found", status_code=404)

    if component:
        return

    name = user.username or "Unknown"
    display_name = user.global_name or name
    avatar_url = user.avatar_url or "https://cdn.discordapp.com/embed/avatars/0.png"

    embed = {
        "component": {
            "type": 17,
            "components": [
                {
                    "type": 9, 
                    "components": [
                        {
                            "type": 10, 
                            "content": (
                                f"## {escape_markdown(display_name)}\n"
                                f"-# [@{escape_markdown(name)}](https://discord.com/users/{user.id})"
                            ),
                        }
                    ],
                    "accessory": {
                        "type": 11,  
                        "media": {"url": str(avatar_url)},
                    },
                }
            ],
        }
    }

    embed_json = json.dumps(embed).replace("<", "\\u003c")

    return HTMLResponse(
        content=f"""
        <!DOCTYPE html>
        <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta property="og:title" content="{escape(display_name)}">
                <meta property="og:description" content="@{escape(name)}">
                <meta property="og:image" content="{escape(str(avatar_url))}">
                <script id="discord:component-embed" type="application/json">{embed_json}</script>
                <title>{escape(name)}'s Profile</title>
            </head>
            <body>
                <h1>{escape(display_name)}</h1>
            </body>
        </html>
        """
    )