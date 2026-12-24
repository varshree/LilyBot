from fastapi import APIRouter, HTTPException, Request

router = APIRouter(prefix="/api")

@router.get("/api/health")
async def health(request: Request):
    if request.app.state.bot_task.done():
        raise HTTPException(503, "Bot is not running")
    return {"status": "ok"}