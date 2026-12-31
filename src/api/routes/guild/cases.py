from datetime import timedelta
from typing import Literal

from fastapi import APIRouter, Depends, Query

from ...dependencies import LilyBot, require
from ...types.permissions import Permission

router = APIRouter()


@router.get(
    "/{guild_id}/case/overview",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"modlogs", "case_list"}),
            discord=frozenset({"moderate_members", "manage_guild"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def case_overview(
    guild_id: int,
    bot: LilyBot,
    period: Literal["7d", "30d", "90d"] = "7d",
):
    return await bot.get_db.case_overview(guild_id, period=period)

@router.get(
    "/{guild_id}/case",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"modlogs", "case_list"}),
            discord=frozenset({"moderate_members", "manage_guild"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def get_cases(
    guild_id: int,
    bot: LilyBot,
    page: int = Query(1, ge=1),
    case_type: str | None = None,
    user_id: str | None = None,
    moderator_id: str | None = None,
):
    cases = await bot.get_db.fetch_mod_logs(
        guild_id=guild_id,
        target_user_id=int(user_id) if user_id else None,
        moderator_id=int(moderator_id) if moderator_id else None,
        mod_type=case_type or "all",
        page=page,
        page_size=10,
    )
    user_ids = {
        user_id
        for case in cases.items
        for user_id in (case.target_user_id, case.moderator_id)
    }

    users = await bot.get_db.get_users(user_ids)

    return {
        "cases": [
            {
                "id": case.id,
                "guild": (
                    {
                        "id": str(guild.id),
                        "name": guild.name,
                        "icon_url": guild.icon.with_size(512).url if guild.icon else None,
                    }
                    if (guild := bot.get_guild(case.guild_id))
                    else {
                        "id": str(case.guild_id),
                        "name": "Unknown Server",
                        "icon_url": None,
                    }
                ),
                "target_user": {
                    "id": str(case.target_user_id),
                    "username": users[case.target_user_id].username,
                    "avatar_url": users[case.target_user_id].avatar_url
                },
                "moderator": {
                    "id": str(case.moderator_id),
                    "username": users[case.moderator_id].username,
                    "avatar_url": users[case.moderator_id].avatar_url
                },
                "case_type": case.mod_type,
                "reason": case.reason,
                "timestamp": case.timestamp,
                "created_at": case.created_at.isoformat() if case.created_at else None,
            }
            for case in cases.items
        ],
        "pagination": {
            "page": cases.page,
            "page_size": cases.page_size,
            "total_count": cases.total_count,
            "max_page": cases.max_page,
            "has_prev": cases.has_prev,
            "has_next": cases.has_next,
        },
    }