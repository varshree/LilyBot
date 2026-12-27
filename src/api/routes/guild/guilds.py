import discord
from fastapi import APIRouter, Depends, HTTPException

from ...dependencies import LilyBot, current_user

router = APIRouter()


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
        if not role.is_default() and (member.id == guild.owner_id or role < member.top_role)
    ]

    return roles
