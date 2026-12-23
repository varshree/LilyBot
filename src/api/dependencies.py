from typing import TYPE_CHECKING, Annotated, cast

from fastapi import Depends, Request, HTTPException

import discord

if TYPE_CHECKING:
    from src.lily import Lily


def get_bot(request: Request) -> "Lily":
    return cast("Lily", request.app.state.bot)

LilyBot = Annotated["Lily", Depends(get_bot)]

def current_user(request: Request) -> dict:
    user = request.session.get("user")
    if not user:
        raise HTTPException(401, "Not signed in")
    return user

def get_current_user_id(user: dict = Depends(current_user)) -> int:
    return int(user["id"])

async def get_permissions(
    guild_id: int,
    bot: LilyBot,
    user_id: int = Depends(get_current_user_id),
) -> set[str]:
    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(404, "Guild not found")

    try:
        member = await guild.fetch_member(user_id)
    except discord.NotFound:
        raise HTTPException(404, "Guild not found")

    return set()

GuildPermissions = Annotated[set[str], Depends(get_permissions)]