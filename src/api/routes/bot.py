from fastapi import APIRouter, Query
from src.core.features.permissions.lily_permissions import registered_permissions

router = APIRouter(prefix="/api/bot", tags=["bot"])


@router.get("/commands")
async def get_commands(
    category: str | None = Query(default=None),
):
    categories = registered_permissions

    if category:
        wanted = category.lower()
        categories = {
            name: commands
            for name, commands in categories.items()
            if name.lower() == wanted or name.lower().startswith(f"{wanted}.")
        }

    return {
        "categories": {
            name: list(commands.values())
            for name, commands in categories.items()
        }
    }