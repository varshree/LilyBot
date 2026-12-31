from fastapi import APIRouter, Depends, HTTPException

from ...dependencies import LilyBot, require
from ...types.permissions import Permission
from ...types.quotas import StaffQuotaCreate, StaffQuotaUpdate

from src.core.database.integrations.bot_globals import LilyError

router = APIRouter()

@router.get(
    "/{guild_id}/quota",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"quota_manage"}),
            discord=frozenset({"manage_guild", "administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ]
)
async def get_quotas(
    bot: LilyBot,
    guild_id: str,
):
    guild = bot.get_guild(int(guild_id))
    if not guild:
        raise HTTPException(status_code=404, detail="Guild not found.")

    quotas = await bot.get_db.get_quotas(
        guild_id=int(guild_id),
    )

    results = []

    for quota in quotas:
        role = guild.get_role(quota.role_id)

        results.append({
            "id": quota.id,
            "guild_id": str(quota.guild_id),
            "role": {
                "id": str(quota.role_id),
                "name": role.name if role else "Unknown Role",
                "icon_url": (
                    role.icon.url
                    if role and role.icon
                    else None
                ),
            },
            "active": quota.active,
            "min_msg": quota.min_msg,
            "min_ms": quota.min_ms,
            "on_quota_passed": quota.on_quota_passed,
            "on_quota_failed": quota.on_quota_failed,
            "check_by": quota.check_by,
        })

    return results

@router.get(
    "/{guild_id}/quota/{quota_id}",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"quota_manage"}),
            discord=frozenset({"manage_guild", "administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def get_quota(
    guild_id: str,
    quota_id: str,
    bot: LilyBot,
):
    guild = bot.get_guild(int(guild_id))
    if not guild:
        raise HTTPException(status_code=404, detail="Guild not found.")

    quotas = await bot.get_db.get_quotas(
        guild_id=int(guild_id),
        quota_id=int(quota_id),
    )

    quota = quotas[0]

    if not quota:
        raise HTTPException(status_code=404, detail="Quota not found.")

    role = guild.get_role(quota.role_id)

    return {
        "id": quota.id,
        "guild_id": str(quota.guild_id),
        "role": {
            "id": str(quota.role_id),
            "name": role.name if role else "Unknown Role",
            "icon_url": (
                role.icon.url
                if role and role.icon
                else None
            ),
        },
        "active": quota.active,
        "min_msg": quota.min_msg,
        "min_ms": quota.min_ms,
        "on_quota_passed": quota.on_quota_passed,
        "on_quota_failed": quota.on_quota_failed,
        "check_by": quota.check_by,
    }

@router.post(
    "/{guild_id}/quota",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"quota_manage"}),
            discord=frozenset({"manage_guild", "administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)

async def create_quota(
    guild_id: str,
    data: StaffQuotaCreate,
    bot: LilyBot,
):
    guild = bot.get_guild(int(guild_id))
    if not guild:
        raise HTTPException(status_code=404, detail="Guild not found.")

    role = guild.get_role(data.role_id)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found.")

    quota = await bot.get_db.add_staff_quota(
        guild_id=int(guild_id),
        role_id=data.role_id,
        min_msg=data.min_msg,
        min_ms=data.min_ms,
        check_by=data.check_by,
    )

    return {
        "id": quota.id,
        "guild_id": str(quota.guild_id),
        "role": {
            "id": str(role.id),
            "name": role.name,
            "icon_url": role.icon.url if role.icon else None,
        },
        "active": quota.active,
        "min_msg": quota.min_msg,
        "min_ms": quota.min_ms,
        "on_quota_passed": quota.on_quota_passed,
        "on_quota_failed": quota.on_quota_failed,
        "check_by": quota.check_by,
    }

@router.patch(
    "/{guild_id}/quota/{quota_id}",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"quota_manage"}),
            discord=frozenset({"manage_guild", "administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def update_quota(
    guild_id: str,
    quota_id: str,
    data: StaffQuotaUpdate,
    bot: LilyBot
):
    guild = bot.get_guild(int(guild_id))
    if not guild:
        raise HTTPException(status_code=404, detail="Guild not found.")

    quotas = await bot.get_db.get_quotas(
        guild_id=int(guild_id),
        quota_id=int(quota_id),
    )

    quota = quotas[0]

    if not quota:
        raise HTTPException(status_code=404, detail="Quota not found.")

    await bot.get_db.edit_staff_quota(
        guild_id=int(guild_id),
        quota_id=int(quota_id),
        **data.model_dump(exclude_unset=True),
    )

    quotas = await bot.get_db.get_quotas(
        guild_id=int(guild_id),
        quota_id=int(quota_id),
    )
    updated = quotas[0]

    role = guild.get_role(updated.role_id)

    return {
        "id": updated.id,
        "guild_id": str(updated.guild_id),
        "role": {
            "id": str(updated.role_id),
            "name": role.name if role else "Unknown Role",
            "icon_url": role.icon.url if role and role.icon else None,
        },
        "active": updated.active,
        "min_msg": updated.min_msg,
        "min_ms": updated.min_ms,
        "on_quota_passed": updated.on_quota_passed,
        "on_quota_failed": updated.on_quota_failed,
        "check_by": updated.check_by,
    }

@router.delete(
    "/{guild_id}/quota/{quota_id}",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"quota_manage"}),
            discord=frozenset({"manage_guild", "administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def delete_quota(
    guild_id: str,
    quota_id: str,
    bot: LilyBot,
):
    guild = bot.get_guild(int(guild_id))
    if not guild:
        raise HTTPException(status_code=404, detail="Guild not found.")

    try:
        await bot.get_db.remove_staff_quota(
            guild_id=int(guild_id),
            quota_id=int(quota_id),
        )
    except LilyError:
        raise HTTPException(status_code=404, detail="Quota not found.")

    return {"status": "ok"}