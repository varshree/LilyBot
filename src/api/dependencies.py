from typing import TYPE_CHECKING, Annotated, cast

from fastapi import Depends, Request, HTTPException
from .types.permissions import Permission
from dataclasses import dataclass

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

@dataclass(slots=True)
class GuildPermissionData:
    lily: set[str]
    discord: discord.Permissions

async def get_permissions(
    guild_id: int,
    bot: LilyBot,
    user: dict = Depends(current_user),
) -> GuildPermissionData:
    guild = bot.get_guild(guild_id)

    if guild is None:
        raise HTTPException(404, "Guild not found")

    try:
        member = await guild.fetch_member(int(user["id"]))
    except discord.NotFound:
        raise HTTPException(404, "Guild not found")

    lily_permissions = bot.get_db.get_permissions(
        guild_id=guild.id,
        role_ids={role.id for role in member.roles},
    )

    return GuildPermissionData(
        lily=lily_permissions,
        discord=member.guild_permissions,
    )

def require(requirement: Permission):
    def dependency(perms: GuildPermissions) -> None:
        if not requirement.allows(discord_perms=perms.discord, lily_perms=perms.lily):
            raise HTTPException(403, "Missing permissions")

    return dependency

GuildPermissions = Annotated[
    GuildPermissionData,
    Depends(get_permissions),
]

def get_guild(guild_id: str, bot: LilyBot) -> discord.Guild:
    if not guild_id.isdigit():
        raise HTTPException(400, "Invalid guild ID")
    guild = bot.get_guild(int(guild_id))
    if not guild:
        raise HTTPException(404, "Guild not found")
    return guild


Guild = Annotated[discord.Guild, Depends(get_guild)]