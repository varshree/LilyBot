from fastapi import APIRouter

from . import cases, guilds, ranks, staff, quotas

router = APIRouter(prefix="/api/guild", tags=["dashboard"])

for module in (guilds, ranks, staff, cases, quotas):
    router.include_router(module.router)
