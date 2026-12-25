from fastapi import APIRouter

from fastapi import APIRouter, Depends, HTTPException
from ..dependencies import LilyBot, current_user

router = APIRouter(prefix="/api/guild", tags=["dashboard"])

@router.get("/guilds/{guild_id}")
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