from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query

from ...dependencies import LilyBot, require
from ...types.permissions import Permission

router = APIRouter()


@router.get(
    "/{guild_id}/staff/ranks",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"staff_list"}),
            discord=frozenset({"moderate_members", "manage_guild", "administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def get_staff_ranks(
    guild_id: int,
    bot: LilyBot,
):
    ranks: list[int] = await bot.get_db.get_staff_ranks(
        guild_id=guild_id
    )

    guild = bot.get_guild(guild_id)

    if guild is None:
        raise HTTPException(404, "Guild not found")

    return [
        {
            "id": str(role.id),
            "name": role.name,
            "icon": role.icon.url if role.icon else (
                str(role.unicode_emoji) if role.unicode_emoji else None
            ),
        }
        for role_id in ranks
        if (role := guild.get_role(role_id)) is not None
    ]


@router.post(
    "/{guild_id}/staff/ranks",
    dependencies=[Depends(require(Permission(
        lily=frozenset({"rank_configure"}),
        discord=frozenset({"manage_guild", "manage_roles", "administrator"}),
        lily_mode="any",
        discord_mode="all",
    )))],
)
async def set_staff_ranks(guild_id: int, body: list[str], bot: LilyBot):
    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(404, "Guild not found")

    if len(body) != len(set(body)):
        raise HTTPException(400, "Duplicate roles")

    for role_id in body:
        if not role_id.isdigit():
            raise HTTPException(400, f"Invalid role: {role_id}")

        role = guild.get_role(int(role_id))
        if role is None or role.is_default():
            raise HTTPException(400, f"Invalid role: {role_id}")

    await bot.get_db.rank_setup(
        guild_id=guild_id,
        role_id={int(rid): len(body) - index for index, rid in enumerate(body)},
    )

    return {"ok": True}


@router.get(
    "/{guild_id}/staff/ranks/history",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"rank_history"}),
            discord=frozenset({"manage_guild", "administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ]
)
async def get_staff_rank_history(
    guild_id: str,
    bot: LilyBot,
    page: int = Query(1, ge=1),
    page_size: int = Query(5, ge=1, le=25),
    staff_id: int | None = None,
    updated_by: int | None = None,
    update_type: Literal["promotion", "demotion"] | None = None,
    old_role_id: int | None = None,
    new_role_id: int | None = None,
):
    guild = bot.get_guild(int(guild_id))
    if guild is None:
        raise HTTPException(status_code=404, detail="Guild not found")

    history_page = await bot.get_db.get_rank_updates(
        guild.id,
        staff_id=staff_id,
        updated_by=updated_by,
        update_type=update_type,
        old_role_id=old_role_id,
        new_role_id=new_role_id,
        page=page,
        page_size=page_size,
    )
    updates = history_page.items

    roles = {}
    for role_id in {i for u in updates for i in (u.old_role_id, u.new_role_id) if i is not None}:
        role = guild.get_role(role_id)
        roles[role_id] = {
            "id": str(role_id),
            "name": role.name if role else "Unknown Role",
            "role_icon_url": role.icon.url if role and role.icon else None
        }

    users = await bot.get_db.get_users({i for u in updates for i in (u.staff_id, u.updated_by)})

    return {
        "items": [
            {
                "id": u.id,
                "staff": {
                    "id": str(u.staff_id),
                    "name": users[u.staff_id].global_name,
                    "avatar_url": users[u.staff_id].avatar_url
                },
                "updated_by": {
                    "id": str(u.updated_by),
                    "name": users[u.updated_by].global_name,
                    "avatar_url": users[u.updated_by].avatar_url
                },
                "update_type": u.update_type,
                "old_role": roles.get(u.old_role_id),
                "new_role": roles.get(u.new_role_id),
                "reason": u.reason,
                "timestamp": u.occurred_at.isoformat() if u.occurred_at else None,
            }
            for u in updates
        ],
        "page": history_page.page,
        "page_size": history_page.page_size,
        "total_count": history_page.total_count,
        "max_page": history_page.max_page,
        "has_prev": history_page.has_prev,
        "has_next": history_page.has_next,
    }
