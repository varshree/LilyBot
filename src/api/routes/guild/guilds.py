import discord
from fastapi import APIRouter, Depends, HTTPException

from ...dependencies import LilyBot, current_user
from ...types.permissions import RoleChange, RoleId, Permission
from ...dependencies import require
from src.core.features.permissions.lily_permissions import registered_permissions, assignable_permissions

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

@router.get(
        "/{guild_id}/permissions",
        dependencies=[
            Depends(require(Permission(
                lily=frozenset({"set_permission"}),
                discord=frozenset({"administrator"}),
                lily_mode="any",
                discord_mode="any",
            )))
        ]
)
async def get_all(guild_id: int, bot: LilyBot):
    assignable = {
        meta["name"]
        for items in registered_permissions.values()
        for meta in items.values()
        if not meta["restrict"]
    }

    db = bot.get_db
    return {
        name: [str(r) for r in db.get_permission_roles(guild_id, name)]
        for name in assignable
    }

def check(
    bot: LilyBot, guild_id: int, names: list[str] = [], role_ids: list[str] = []
) -> None:
    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(404, "Bot is not in this server")
    if not set(names) <= assignable_permissions():
        raise HTTPException(400, "Unknown or restricted command")
    if any(guild.get_role(int(r)) is None for r in role_ids):
        raise HTTPException(400, "Role does not belong to this server")
    bot.get_db.cache.setdefault(guild_id, {}).setdefault("permissions", {})

@router.patch(
        "/{guild_id}/permissions", 
        status_code=204,
        dependencies=[
            Depends(require(Permission(
                lily=frozenset({"set_permission"}),
                discord=frozenset({"administrator"}),
                lily_mode="any",
                discord_mode="any",
            )))
        ]
)
async def update_bulk(
    guild_id: int, 
    body: RoleChange, 
    bot: LilyBot
):
    check(bot, guild_id, body.commands)
    db = bot.get_db
    for name in body.commands:
        for role_id in body.add:
            await db.set_permission(guild_id, int(role_id), name)
        for role_id in body.remove:
            await db.remove_permission(guild_id, int(role_id), name)


@router.get(
    "/{guild_id}/permissions/{command_name}",
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"set_permission"}),
            discord=frozenset({"administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ]
)
async def get_permission_roles(
    guild_id: int, 
    command_name: str, 
    bot: LilyBot
):
    return [
        str(r) 
        for r in bot.get_db.get_permission_roles(guild_id, command_name)
    ]


@router.put(
        "/{guild_id}/permissions/{command_name}", 
        status_code=204, 
        dependencies=[
            Depends(require(Permission(
                lily=frozenset({"set_permission"}),
                discord=frozenset({"administrator"}),
                lily_mode="any",
                discord_mode="any",
            )))
        ]

)
async def set_permission(
    guild_id: int, 
    command_name: str, 
    roles: list[RoleId], 
    bot: LilyBot
):
    check(bot, guild_id, [command_name])
    db = bot.get_db
    current = set(db.get_permission_roles(guild_id, command_name))
    wanted = {int(r) for r in roles}
    for role_id in wanted - current:
        await db.set_permission(guild_id, role_id, command_name)
    for role_id in current - wanted:
        await db.remove_permission(guild_id, role_id, command_name)


@router.get("/{guild_id}/channels")
async def get_guild_channels(
    guild_id: int,
    bot: LilyBot,
    user: dict = Depends(current_user),
):
    if str(guild_id) not in user.get("guild_ids", []):
        raise HTTPException(403, "You don't have access to this guild.")

    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(404, "Guild not found.")

    try:
        member = await guild.fetch_member(int(user["id"]))
    except discord.NotFound:
        raise HTTPException(404, "Member not found.")
    except discord.Forbidden:
        raise HTTPException(403, "Bot doesn't have permission to fetch this member.")
    except discord.HTTPException:
        raise HTTPException(502, "Failed to fetch guild member from Discord.")

    categories = {
        category.id: {
            "id": str(category.id),
            "name": category.name,
            "channels": [],
        }
        for category in guild.categories
        if category.permissions_for(member).view_channel
    }

    uncategorized = []

    for channel in guild.text_channels:
        if not channel.permissions_for(member).view_channel:
            continue

        channel_data = {
            "id": str(channel.id),
            "name": channel.name,
        }

        if channel.category_id in categories:
            categories[channel.category_id]["channels"].append(channel_data)
        elif channel.category_id is None:
            uncategorized.append(channel_data)

    return {
        "categories": list(categories.values()),
        "uncategorized": uncategorized,
    }

@router.get("/{guild_id}/categories")
async def get_guild_categories(
    guild_id: int,
    bot: LilyBot,
    user: dict = Depends(current_user),
):
    if str(guild_id) not in user.get("guild_ids", []):
        raise HTTPException(403, "You don't have access to this guild.")

    guild = bot.get_guild(guild_id)
    if guild is None:
        raise HTTPException(404, "Guild not found.")

    try:
        member = await guild.fetch_member(int(user["id"]))
    except discord.NotFound:
        raise HTTPException(404, "Member not found.")
    except discord.Forbidden:
        raise HTTPException(403, "Bot doesn't have permission to fetch this member.")
    except discord.HTTPException:
        raise HTTPException(502, "Failed to fetch guild member from Discord.")

    return [
        {
            "id": str(category.id),
            "name": category.name,
        }
        for category in guild.categories
        if category.permissions_for(member).view_channel
    ]