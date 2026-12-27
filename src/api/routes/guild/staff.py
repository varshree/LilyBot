from dataclasses import asdict

from fastapi import APIRouter, Depends, HTTPException

from ...dependencies import LilyBot, require
from ...types.permissions import Permission

router = APIRouter()


@router.get(
    "/{guild_id}/staff/all",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"staff_list"}),
            discord=frozenset({"moderate_members", "manage_guild"}),
            lily_mode="any",
            discord_mode="any"
        )))
    ],
)
async def get_all_staffs(
    guild_id: int,
    bot: LilyBot
):
    guild = bot.get_guild(guild_id)
    staffs = await bot.get_db.fetch_all_staffs(
        guild_id=guild_id
    )

    payload = asdict(staffs)
    for group in payload["roles"]:
        role = guild.get_role(group["role_id"]) if guild else None
        group["role_name"] = role.name if role else None
        group["role_icon_url"] = role.icon.url if role and role.icon else None

        group["role_id"] = str(group["role_id"])
        for entry in group["staff"]:
            user = entry["staff"]["member"]["user"]
            user["id"] = str(user["id"])

    return payload


# :int keeps this from matching /staff/ranks, whatever the include order
@router.get(
    "/{guild_id}/staff/{staff_id:int}",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"staff_data"}),
            discord=frozenset({"moderate_members", "manage_guild"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def get_staff(
    guild_id: int,
    staff_id: int,
    bot: LilyBot
):
    staff = await bot.get_db.get_staff(
        staff_id=staff_id,
        guild_id=guild_id
    )

    if staff is None:
        raise HTTPException(
            status_code=404,
            detail="Staff member not found"
        )

    return asdict(staff)
