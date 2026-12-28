from dataclasses import asdict
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query

from ...dependencies import LilyBot, require, get_current_user_id
from ...types.permissions import Permission

from src.core.features.permissions.lily_permissions import has_permission_non_context

import discord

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
    bot: LilyBot,
    user_id: int = Depends(get_current_user_id)
):
    guild = bot.get_guild(guild_id)

    if guild is None:
        raise HTTPException(
            status_code=404,
            detail="Guild not found"
        )

    try:
        staff = await guild.fetch_member(staff_id)
    except discord.NotFound:
        raise HTTPException(
            status_code=404,
            detail="Staff member not found"
        )
    except discord.Forbidden:
        raise HTTPException(
            status_code=403,
            detail="Missing permissions to fetch this member"
        )
    except discord.HTTPException:
        raise HTTPException(
            status_code=502,
            detail="Failed to fetch member from Discord"
        )

    """ Deciding view permissions """
    is_self = staff_id == user_id
    infraction_show = is_self or has_permission_non_context(
        bot=bot,
        member=staff,
        guild=guild,
        command_name="strike_show",
        permissions=("manage_guild",),
        match="any"
    )

    mod_stats = is_self or has_permission_non_context(
        bot=bot,
        member=staff,
        guild=guild,
        command_name="ms",
        permissions=("manage_guild",),
        match="any"
    )

    quota_history = has_permission_non_context(
        bot=bot,
        member=staff,
        guild=guild,
        command_name="quota_check",
        permissions=("manage_guild",),
        match="any"
    )

    profile = await bot.get_db.get_staff_profile(
        staff_id=staff_id,
        guild_id=guild_id
    )

    if profile is None:
        raise HTTPException(
            status_code=404,
            detail="Staff profile not found"
        )

    staff_profile = asdict(profile)
    user = staff_profile["staff"]["member"]["user"]
    user.update({
        "avatar_url": staff.display_avatar.url,
        "avatar_decoration_url": getattr(staff.avatar_decoration, "url", None),
        "banner_url": getattr(staff.display_banner, "url", None),
    })

    staff_profile["role_ids"] = [
        {
            "id": role.id,
            "name": role.name,
            "icon_url": role.icon.url if role.icon else None,
        }
        for role_id in staff_profile["role_ids"]
        if (role := guild.get_role(role_id)) is not None
    ]

    staff_profile["permissions"] = {
        "infraction_show": infraction_show,
        "mod_stats": mod_stats,
        "quota_history": quota_history,
    }

    return staff_profile

@router.get(
    "/{guild_id}/staff/{staff_id:int}/quota",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"quota_check"}),
            discord=frozenset({"moderate_members", "manage_guild"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def get_staff_quota(
    guild_id: int,
    staff_id: int,
    bot: LilyBot,
    history_limit: int = Query(10, ge=1, le=20),
) -> dict[str, Any]:
    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(404, "Guild not found")

    db = bot.get_db
    staff = await db.get_staff(staff_id, guild_id)
    if staff is None:
        raise HTTPException(404, "Staff not found")

    results = (
        [] if staff.retired
        else await db.evaluate_quotas(guild_id, staff_id=staff_id)
    )
    history = await db.get_staff_quota_history(
        staff_id, guild_id, history_limit, include_quota=True
    )

    if staff.retired:
        status = "retired"
    elif staff.on_loa:
        status = "on_loa"
    elif not results:
        status = "no_quota"
    else:
        status = "pass" if all(r.passed for r in results) else "fail"

    role_ids = {r.quota.role_id for r in results}
    role_ids |= {h.quota.role_id for h in history if h.quota}
    roles = {}
    for role_id in role_ids:
        role = guild.get_role(role_id)
        roles[role_id] = {
            "role_id": str(role_id),
            "role_name": role.name if role else None,
            "role_icon_url": role.icon.url if role and role.icon else None,
        }

    evaluations = []
    for r in results:
        min_msg = r.quota.min_msg or 0
        min_ms = r.quota.min_ms or 0
        parts = [
            min(current / required, 1.0)
            for current, required in ((r.messages, min_msg), (r.mod_stats, min_ms))
            if required > 0
        ]

        quota = asdict(r.quota)
        quota.pop("role_id")
        quota["role"] = roles[r.quota.role_id]

        evaluations.append({
            "quota": quota,
            "period": r.period,
            "messages": {"current": r.messages, "required": min_msg},
            "mod_stats": {"current": r.mod_stats, "required": min_ms},
            "progress": sum(parts) / len(parts) if parts else 1.0,
            "passed": None if staff.on_loa else r.passed,
            "failed_reasons": [] if staff.on_loa else [s.title() for s in r.failed_reasons],
        })

    return {
        "staff_id": str(staff_id),
        "status": status,
        "evaluations": evaluations,
        "history": [
            {
                "id": h.id,
                "quota_id": h.quota_id,
                "role": roles[h.quota.role_id] if h.quota else None,
                "period": h.quota.check_by if h.quota else None,
                "status": h.status,
                "recorded_at": h.recorded_at.isoformat() if h.recorded_at else None,
            }
            for h in history
        ],
    }

@router.get(
    "/{guild_id}/staff/{staff_id:int}/ms",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"ms"}),
            discord=frozenset({"moderate_members", "manage_guild"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)

async def get_staff_ms(
    guild_id: int,
    staff_id: int,
    bot: LilyBot,
):
    db = bot.get_db
    staff = await db.get_staff(staff_id, guild_id)
    if staff is None:
        raise HTTPException(404, "Staff not found")

    ms = await db.fetch_mod_stats(
        guild_id=guild_id,
        moderator_id=staff_id
    )

    ms_overview = await db.case_overview(
        guild_id=guild_id,
        moderator_id=staff_id,
        period="7d"
    )

    print(ms_overview)

    return asdict(ms)