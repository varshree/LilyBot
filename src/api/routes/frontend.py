from pathlib import Path


from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from ..dependencies import LilyBot


DIST_DIR = Path(__file__).resolve().parents[2] / "dashboard" / "dist"

def register(app: FastAPI) -> None:
    app.mount("/assets", StaticFiles(directory=DIST_DIR / "assets"), name="assets")
    app.add_api_route("/users/{username}", render_user_page, methods=["GET"], response_class=HTMLResponse)
    app.add_api_route("/{path:path}", serve_dashboard, include_in_schema=False)

async def serve_dashboard(path: str):
    if path.startswith("api/"):
        raise HTTPException(status_code=404)

    requested_file = (DIST_DIR / path).resolve()

    if not requested_file.is_relative_to(DIST_DIR.resolve()):
        raise HTTPException(status_code=404)

    if requested_file.is_file():
        return FileResponse(requested_file)

    return FileResponse(DIST_DIR / "index.html")

async def render_user_page(username: str, bot: LilyBot):
    return HTMLResponse(
        content="""
        <!DOCTYPE html>
        <html>
            <head>
                <title>{username}'s Profile</title>
            </head>
            <body>
                <h1>{username}</h1>
            </body>
        </html>
        """
    )