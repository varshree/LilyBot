from fastapi import APIRouter

from . import cases, guilds, ranks, staff, quotas, tickets

router = APIRouter(prefix="/api/guild", tags=["dashboard"])

for module in (guilds, ranks, staff, cases, quotas, tickets):
    router.include_router(module.router)
