from fastapi import APIRouter

from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Literal
from ..dependencies import LilyBot, current_user, require
from dataclasses import asdict
from ..types.permissions import Permission

from datetime import timedelta

router = APIRouter(prefix="/api/guild", tags=["dashboard"])


@router.get("/all")
async def my_guilds(bot: LilyBot, user: dict = Depends(current_user)):
    guilds = (bot.get_guild(int(i)) for i in user.get("guild_ids", []))
    return [
        {
            "id": str(guild.id),
            "name": guild.name,
            "icon_url": guild.icon.url if guild.icon else None,
            "banner": guild.banner.url if guild.banner else None,
            "member_count": guild.approximate_member_count,
        }
        for guild in guilds
        if guild
    ]

@router.get("/{guild_id}")
async def get_guild(
    guild_id: int,
    bot: LilyBot,
    user: dict = Depends(current_user),
):
    if str(guild_id) not in user.get("guild_ids", []):
        raise HTTPException(status_code=403, detail="You don't have access to this guild.")

    guild = bot.get_guild(guild_id)

    if not guild:
        raise HTTPException(status_code=404, detail="Guild not found.")

    return {
        "id": str(guild.id),
        "name": guild.name,
        "icon_url": guild.icon.url if guild.icon else None,
        "banner": guild.banner.url if guild.banner else None,
        "member_count": guild.approximate_member_count,
    }

import discord

@router.get("/{guild_id}/roles")
async def get_guild_roles(
    guild_id: int,
    bot: LilyBot,
    user: dict = Depends(current_user),
):
    if str(guild_id) not in user.get("guild_ids", []):
        raise HTTPException(
            status_code=403,
            detail="You don't have access to this guild."
        )

    guild = bot.get_guild(guild_id)

    if not guild:
        raise HTTPException(
            status_code=404,
            detail="Guild not found."
        )

    try:
        member = await guild.fetch_member(int(user["id"]))
    except discord.NotFound:
        raise HTTPException(
            status_code=404,
            detail="Member not found."
        )
    except discord.Forbidden:
        raise HTTPException(
            status_code=403,
            detail="Bot doesn't have permission to fetch this member."
        )
    except discord.HTTPException:
        raise HTTPException(
            status_code=502,
            detail="Failed to fetch guild member from Discord."
        )

    roles = [
        {
            "id": str(role.id),
            "name": role.name,
            "position": role.position,
            "icon": role.icon.url if role.icon else role.unicode_emoji,
        }
        for role in guild.roles
        if not role.is_default() and role < member.top_role
    ]

    return roles

@router.get(
    "/{guild_id}/staff/ranks",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"staff_list"}),
            discord=frozenset({"moderate_members", "manage_guild"}),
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
        discord=frozenset({"manage_guild", "manage_roles"}),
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
            discord=frozenset({"manage_guild"}),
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
    "/{guild_id}/staff/{staff_id}",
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


@router.get(
    "/{guild_id}/case/overview",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"modlogs"}),
            discord=frozenset({"moderate_members", "manage_guild"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)
async def case_overview(
    guild_id: int,
    bot: LilyBot,
    period: Literal["7d", "30d", "90d"] = "7d"
):
    polarity = {
        "total_cases": "lower",
        "unique_targets": "lower",
        "unique_moderators": "neutral",
    }
    default_type_polarity = "lower"
    type_polarity = {"unban": "neutral", "unmute": "neutral", "note": "neutral"}
    trend_threshold = 0.10
    top_n = 10

    data = await bot.get_db.case_overview(guild_id, period=period)
    today = data["now"].date()
    selected = None

    full_days, early_days = {}, {}
    for row in data["daily"]:
        day, kind = row["day"], row["mod_type"]
        counts = full_days.setdefault(day, {})
        counts[kind] = counts.get(kind, 0) + row["cases"]
        if not row["after_cutoff"]:
            early_days.setdefault(day, {})[kind] = row["cases"]

    team, targets, unique_targets = {}, {}, {}
    for row in data["moderators"]:
        team.setdefault((row["period"], row["side"]), []).append(
            {"id": str(row["actor_id"]), "cases": row["cases"]}
        )
    for row in data["targets"]:
        key = (row["period"], row["side"])
        targets.setdefault(key, []).append(
            {"id": str(row["actor_id"]), "cases": row["cases"]}
        )
        unique_targets[key] = row["unique_count"]

    periods = {}
    for period, days in data["periods"].items():
        daily = []
        type_totals = {"current": {}, "previous": {}}

        for offset in range(days - 1, -1, -1):
            date = today - timedelta(days=offset)
            previous_date = date - timedelta(days=days)
            current = full_days.get(date.isoformat(), {})
            source = early_days if offset == 0 else full_days
            previous = source.get(previous_date.isoformat(), {})

            for side, counts in (("current", current), ("previous", previous)):
                for kind, cases in counts.items():
                    type_totals[side][kind] = type_totals[side].get(kind, 0) + cases

            rolling = None
            if offset:
                week = sum(
                    sum(full_days.get((date - timedelta(days=i)).isoformat(), {}).values())
                    for i in range(7)
                )
                rolling = round(week / 7, 2)

            daily.append({
                "date": date.isoformat(),
                "previous_date": previous_date.isoformat(),
                "current": sum(current.values()),
                "previous": sum(previous.values()),
                "rolling_7d_avg": rolling,
                "by_type": current,
                "is_partial": offset == 0,
            })

        all_types = sorted(type_totals["current"].keys() | type_totals["previous"].keys())
        for point in daily:  
            point["by_type"] = {t: point["by_type"].get(t, 0) for t in all_types}

        stats = {}
        for side in ("current", "previous"):
            total = sum(point[side] for point in daily)
            start, end = data["windows"][period, side]
            ordered = sorted(type_totals[side].items(), key=lambda i: (-i[1], i[0]))
            stats[side] = {
                "start": start,
                "end": end,
                "total_cases": total,
                "unique_moderators": (
                    len(team.get((period, side), [])) if selected is None
                    else int(total > 0)
                ),
                "unique_targets": unique_targets.get((period, side), 0),
                "by_type": [
                    {"type": t, "cases": c, "percentage": round(c * 100 / total, 2)}
                    for t, c in ordered
                ],
                "top_targets": targets.get((period, side), []),
            }

        metrics = ["total_cases", "unique_targets"]
        if selected is None:
            metrics.append("unique_moderators")
        items = [
            (name, stats["current"][name], stats["previous"][name], polarity[name])
            for name in metrics
        ] + [
            (("type", t), type_totals["current"].get(t, 0),
             type_totals["previous"].get(t, 0),
             type_polarity.get(t, default_type_polarity))
            for t in all_types
        ]

        comparison, type_comparison = {}, []
        for name, now_value, old_value, good in items:
            diff = now_value - old_value
            sentiment = "neutral"
            if diff and good != "neutral":
                sentiment = "positive" if (diff < 0) == (good == "lower") else "negative"
            if old_value:
                percentage = round(diff * 100 / old_value, 2)
            else:
                percentage = None if diff else 0.0
            result = {
                "current": now_value,
                "previous": old_value,
                "difference": diff,
                "percentage_change": percentage,
                "direction": "increased" if diff > 0 else "decreased" if diff < 0 else "unchanged",
                "sentiment": sentiment,
            }
            if isinstance(name, tuple):
                type_comparison.append({"type": name[1], **result})
            else:
                comparison[name] = result
        comparison["by_type"] = type_comparison

        now_team = {r["id"]: r["cases"] for r in team.get((period, "current"), [])}
        old_team = {r["id"]: r["cases"] for r in team.get((period, "previous"), [])}
        leaderboard = sorted(
            ({"moderator_id": m, "current": now_team.get(m, 0), "previous": old_team.get(m, 0)}
             for m in now_team.keys() | old_team.keys()),
            key=lambda r: (-r["current"], -r["previous"], r["moderator_id"]),
        )

        evaluation = None
        if selected is not None:
            ranking = list(now_team)  
            share = {}
            for side, counts in (("current", now_team), ("previous", old_team)):
                team_total = sum(counts.values())
                share[side] = (
                    round(counts.get(selected, 0) * 100 / team_total, 2)
                    if team_total else None
                )
            evaluation = {
                "id": selected,
                "rank": ranking.index(selected) + 1 if selected in now_team else None,
                "active_moderators": len(ranking),
                "team_share_percentage": share["current"],
                "previous_team_share_percentage": share["previous"],
            }

        complete = [p["current"] for p in daily if not p["is_partial"]]
        n = len(complete)
        trend = {"direction": "insufficient_data", "slope_per_day": None}
        if n >= 3:
            mean_x, mean_y = (n - 1) / 2, sum(complete) / n
            slope = (
                sum((x - mean_x) * (y - mean_y) for x, y in enumerate(complete))
                / sum((x - mean_x) ** 2 for x in range(n))
            )
            change = slope * (n - 1) / mean_y if mean_y else 0.0
            direction = "stable"
            if abs(change) > trend_threshold:
                direction = "increasing" if change > 0 else "decreasing"
            trend = {"direction": direction, "slope_per_day": round(slope, 4)}

        peak = max(p["current"] for p in daily)
        top_moderators = [
            {"id": m, "cases": c} for m, c in list(now_team.items())[:top_n]
        ]

        periods[period] = {
            **stats,
            "comparison": comparison,
            "moderator": evaluation,
            "charts": {
                "daily": daily,
                "by_type": stats["current"]["by_type"],
                "moderators": leaderboard,
                "current_vs_previous": [
                    {"metric": m, "current": comparison[m]["current"],
                     "previous": comparison[m]["previous"]}
                    for m in metrics
                ],
            },
            "insights": {
                "most_common_action": next(iter(stats["current"]["by_type"]), None),
                "top_moderators": top_moderators,
                "most_active_moderator": next(iter(top_moderators), None),
                "most_targeted_user": next(iter(stats["current"]["top_targets"]), None),
                "average_cases_per_complete_day": round(sum(complete) / n, 2) if n else None,
                "activity_change": comparison["total_cases"],
                "peak": {
                    "cases": peak,
                    "dates": [p["date"] for p in daily if peak and p["current"] == peak],
                },
                "trend": trend,
            },
        }

    return {
        "guild_id": str(guild_id),
        "users": data["users"],
        "moderator_id": selected,
        "generated_at": data["now"].isoformat(timespec="milliseconds"),
        "timezone": "UTC",
        "overall": data["overall"],
        "periods": periods,
    }