from fastapi import APIRouter

from . import cases, guilds, ranks, staff

router = APIRouter(prefix="/api/guild", tags=["dashboard"])

for module in (guilds, ranks, staff, cases):
    router.include_router(module.router)
