from dataclasses import asdict
from typing import Any
from collections import Counter

from fastapi import APIRouter, Depends, HTTPException, Query

from ...dependencies import GuildPermissions, LilyBot, require, get_current_user_id
from ...types.permissions import any_perm

from src.core.features.permissions.lily_permissions import has_permission_non_context

import discord

router = APIRouter()

STAFF_DISCORD = ("moderate_members", "manage_guild")
STAFF_LIST = any_perm("staff_list", discord=STAFF_DISCORD)
STAFF_DATA = any_perm("staff_data", discord=STAFF_DISCORD)
QUOTA_CHECK = any_perm("quota_check", discord=STAFF_DISCORD)
MOD_STATS = any_perm("ms", discord=STAFF_DISCORD)


async def fetch_requester(guild: discord.Guild, user_id: int) -> discord.Member:
    try:
        return guild.get_member(user_id) or await guild.fetch_member(user_id)
    except discord.NotFound:
        raise HTTPException(403, "You are not a member of this server")
    except discord.Forbidden:
        raise HTTPException(403, "Missing permissions to fetch this member")
    except discord.HTTPException:
        raise HTTPException(502, "Failed to fetch member from Discord")


def infraction_access(
    bot: LilyBot, guild: discord.Guild, requester: discord.Member, staff_id: int
) -> tuple[bool, bool]:
    """Returns (can_view, can_view_issuer) for the person making the request."""
    complete = has_permission_non_context(
        bot=bot, member=requester, guild=guild,
        command_name="infraction_add", permissions=("administrator",), match="any",
    )
    can_view = (
        requester.id == staff_id
        or complete
        or has_permission_non_context(
            bot=bot, member=requester, guild=guild,
            command_name="infraction_show", permissions=("manage_guild",), match="any",
        )
    )
    return can_view, complete


def require_self_or_mod_stats(
    staff_id: int,
    perms: GuildPermissions,
    user_id: int = Depends(get_current_user_id),
) -> None:
    if staff_id != user_id and not MOD_STATS.allows(perms.discord, perms.lily):
        raise HTTPException(403, "Missing permissions")


@router.get(
    "/{guild_id}/staff/all",
    dependencies=[
        Depends(require(STAFF_LIST))
    ],
)
async def get_all_staffs(
    guild_id: int,
    bot: LilyBot
):
    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(404, "Guild not found")

    staffs = await bot.get_db.fetch_all_staffs(
        guild_id=guild_id
    )

    payload = asdict(staffs)
    for group in payload["roles"]:
        role = guild.get_role(group["role_id"])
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
        Depends(require(STAFF_DATA))
    ],
)
async def get_staff(
    guild_id: int,
    staff_id: int,
    bot: LilyBot,
    perms: GuildPermissions,
    user_id: int = Depends(get_current_user_id),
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

    # View permissions belong to the requester, not the staff member being viewed
    requester = await fetch_requester(guild, user_id)
    infraction_show, _ = infraction_access(bot, guild, requester, staff_id)
    mod_stats = staff_id == user_id or MOD_STATS.allows(perms.discord, perms.lily)
    quota_history = QUOTA_CHECK.allows(perms.discord, perms.lily)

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
        "id": str(staff.id),
        "avatar_url": staff.display_avatar.url,
        "avatar_decoration_url": getattr(staff.avatar_decoration, "url", None),
        "banner_url": getattr(staff.display_banner, "url", None),
    })

    staff_profile["role_ids"] = [
        {
            "id": str(role.id),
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
        Depends(require(QUOTA_CHECK))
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
        Depends(require_self_or_mod_stats)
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
 
    ms = await db.fetch_mod_stats(guild_id=guild_id, moderator_id=staff_id)
    graphs = await db.fetch_moderator_analysis(guild_id=guild_id, moderator_id=staff_id)
 
    return {**asdict(ms), "graphs": graphs}

@router.get("/{guild_id}/staff/{staff_id:int}/infractions")
async def get_staff_infractions(
    guild_id: int,
    staff_id: int,
    bot: LilyBot,
    user_id: int = Depends(get_current_user_id),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
):
    db = bot.get_db

    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(404, "Guild not found")

    requester = await fetch_requester(guild, user_id)
    can_view, can_view_complete = infraction_access(bot, guild, requester, staff_id)
    if not can_view:
        raise HTTPException(403, "You cannot view this staff member's infractions")

    if await db.get_staff(staff_id, guild_id) is None:
        raise HTTPException(404, "Staff not found")

    infractions = await db.fetch_staff_strikes(
        staff_id=staff_id,
        guild_id=guild_id,
        page=page,
        page_size=page_size,
    )

    user_ids = {
        uid
        for strike in infractions.items
        for uid in (strike.issued_to_id, strike.issued_by_id)
    }

    users = await bot.get_db.get_users(user_ids)
    every = (await db.fetch_staff_strikes(
        staff_id=staff_id,
        guild_id=guild_id,
        page=1,
        page_size=max(infractions.total_count, 1),
    )).items
    expired = sum(1 for s in every if s.is_expired())
    summary = {
        "active": len(every) - expired,
        "expired": expired,
        "by_type": Counter(s.type for s in every),
    }

    def user_payload(uid: int) -> dict[str, Any]:
        user = users.get(uid)  # may be missing from the database
        return {
            "id": str(uid),
            "username": user.username if user else None,
            "avatar_url": user.avatar_url if user else None,
        }

    return {
        "items": [
            {
                "id": strike.id,
                "issued_to": user_payload(strike.issued_to_id),
                "issued_by": user_payload(strike.issued_by_id) if can_view_complete else None,
                "reason": strike.reason,
                "type": strike.type,
                "date": strike.date,
                "expiry_date": strike.expiry_date,
                "is_expired": strike.is_expired(),
            }
            for strike in infractions.items
        ],
        "page": infractions.page,
        "page_size": infractions.page_size,
        "total_count": infractions.total_count,
        "max_page": infractions.max_page,
        "has_prev": infractions.has_prev,
        "has_next": infractions.has_next,
        "can_view_issuer": can_view_complete,
        "summary": summary
    }