from __future__ import annotations

from discord.ext import commands
from discord import app_commands, Interaction
from functools import wraps
from ...database.integrations.bot_globals import BotGlobalsDatabaseAccess
from src.core.utils.embeds.sLilyEmbed import simple_embed
from typing import Optional, TYPE_CHECKING, cast, Final, Collection, Literal, List, TypedDict, TypeVar

T = TypeVar("T")

if TYPE_CHECKING:
    from lily import Lily

import discord


""" Only for Developers """
super_users: Final = (
    1488556914605428988,
    798533737943138314,
    999309816914792630,
)

class PermissionMetadata(TypedDict):
    name: str
    description: str
    permissions: list[str]
    match: Literal["any", "all"]
    restrict: bool


registered_permissions: dict[str, dict[str, PermissionMetadata]] = {}

def assignable_permissions() -> set[str]:
    return {
        meta["name"]
        for items in registered_permissions.values()
        for meta in items.values()
        if not meta["restrict"]
    }

def _register(
    key: str,
    category: str,
    func: object,
    permissions: Collection[str],
    match: Literal["any", "all"],
    restrict: bool,
) -> None:
    if isinstance(func, commands.Command):
        description = func.description or func.short_doc
    elif isinstance(func, app_commands.Command):
        description = func.description
    elif isinstance(func, (app_commands.Command, app_commands.ContextMenu)):
        description = getattr(func, "description", "")
    else:
        raise TypeError(f"{key}: put the permission decorator above the command decorator")

    registered_permissions.setdefault(category, {})[key] = {
        "name": key,
        "description": description,
        "permissions": sorted(permissions),
        "match": match,
        "restrict": restrict,
    }

def permission(
    command_name: str,
    category: str = "uncategorized",
    restrict: bool = False,
    permissions: Collection[str] = frozenset(),
    match: Literal["any", "all"] = "all",
):
    required_perms = frozenset(permissions)
    invalid = required_perms - set(discord.Permissions.VALID_FLAGS)

    if invalid:
        raise ValueError(
            f"Invalid discord permission(s): {', '.join(sorted(invalid))}"
        )

    def decorator(func: T) -> T:
        _register(command_name, category, func, required_perms, match, restrict)
        async def predicate(ctx: commands.Context):
            if ctx.guild is None:
                return False

            if not isinstance(ctx.author, discord.Member):
                return False

            if ctx.author.id in super_users:
                return True

            """ If restrict is True, only super users may pass """
            if restrict:
                raise commands.CheckFailure(
                    "You are restricted from using this command."
                )

            if ctx.author.id == ctx.guild.owner_id:
                return True

            if ctx.author.guild_permissions.administrator:
                return True

            if required_perms:
                guild_perms = ctx.author.guild_permissions
                results = [getattr(guild_perms, name) for name in required_perms]

                if all(results) if match == "all" else any(results):
                    return True

            bot: "Lily" = ctx.bot
            db: Optional[BotGlobalsDatabaseAccess] = bot.db

            if db is None:
                raise commands.CheckFailure(
                    "Database initialization error."
                )

            role_ids = [role.id for role in ctx.author.roles]

            if db.has_permission(ctx.guild.id, command_name, role_ids):
                return True

            roles = db.get_permission_roles(ctx.guild.id, command_name)

            roles_string = (
                ", ".join(f"<@&{role_id}>" for role_id in roles)
                if roles
                else "No roles configured."
            )

            message = f"Missing Permission\nRequired role (any): {roles_string}"

            if required_perms:
                perms_string = ", ".join(
                    f"`{name.replace('_', ' ').title()}`"
                    for name in sorted(required_perms)
                )
                message += f"\nOr discord permission(s) ({match}): {perms_string}"

            raise commands.CheckFailure(message)

        return commands.check(predicate)(func)

    return decorator


def app_permission(
    command_name: str,
    category: str = "uncategorized",
    restrict: bool = False,
    permissions: Collection[str] = frozenset(),
    match: Literal["any", "all"] = "all",
):
    required_perms = frozenset(permissions)
    invalid = required_perms - set(discord.Permissions.VALID_FLAGS)

    if invalid:
        raise ValueError(
            f"Invalid discord permission(s): {', '.join(sorted(invalid))}"
        )

    async def predicate(interaction: Interaction):
        if interaction.guild is None:
            return False

        member = interaction.user

        if not isinstance(member, discord.Member):
            return False

        if member.id in super_users:
            return True

        if restrict:
            raise app_commands.CheckFailure(
                "You are restricted from using this command."
            )

        if member.id == interaction.guild.owner_id:
            return True

        if member.guild_permissions.administrator:
            return True

        if required_perms:
            guild_perms = member.guild_permissions
            results = [getattr(guild_perms, name) for name in required_perms]

            if all(results) if match == "all" else any(results):
                return True

        bot: "Lily" = cast("Lily", interaction.client)
        db: Optional[BotGlobalsDatabaseAccess] = bot.db

        if db is None:
            raise app_commands.CheckFailure(
                "Database initialization error."
            )

        role_ids = [role.id for role in member.roles]

        if db.has_permission(interaction.guild.id, command_name, role_ids):
            return True

        roles = db.get_permission_roles(interaction.guild.id, command_name)

        roles_string = (
            ", ".join(f"<@&{role_id}>" for role_id in roles)
            if roles
            else "No roles configured."
        )

        message = f"Missing Permission\nRequired role (any): {roles_string}"

        if required_perms:
            perms_string = ", ".join(
                f"`{name.replace('_', ' ').title()}`"
                for name in sorted(required_perms)
            )
            message += f"\nOr discord permission(s) ({match}): {perms_string}"

        raise app_commands.CheckFailure(message)

    def decorator(func: T) -> T:
        _register(command_name, category, func, required_perms, match, restrict)
        return app_commands.check(predicate)(func)

    return decorator


def has_permission(
    ctx: commands.Context,
    command_name: str,
    restrict: bool = False,
    permissions: Collection[str] = frozenset(),
    match: Literal["any", "all"] = "all",
) -> bool:
    if ctx.guild is None or not isinstance(ctx.author, discord.Member):
        return False

    if ctx.author.id in super_users:
        return True

    if restrict:
        return False

    if ctx.author.id == ctx.guild.owner_id:
        return True

    if ctx.author.guild_permissions.administrator:
        return True

    if permissions:
        guild_perms = ctx.author.guild_permissions
        results = [getattr(guild_perms, name) for name in permissions]

        if all(results) if match == "all" else any(results):
            return True

    bot: "Lily" = ctx.bot
    db: Optional[BotGlobalsDatabaseAccess] = bot.db

    if db is None:
        return False

    role_ids = [role.id for role in ctx.author.roles]

    return db.has_permission(
        ctx.guild.id,
        command_name,
        role_ids,
    )


def has_app_permission(
    interaction: Interaction,
    command_name: str,
    restrict: bool = False,
    permissions: Collection[str] = frozenset(),
    match: Literal["any", "all"] = "all",
) -> bool:
    if interaction.guild is None:
        return False

    member = interaction.user
    if not isinstance(member, discord.Member):
        return False

    if member.id in super_users:
        return True

    if restrict:
        return False

    if member.id == interaction.guild.owner_id:
        return True

    if member.guild_permissions.administrator:
        return True

    if permissions:
        guild_perms = member.guild_permissions
        results = [getattr(guild_perms, name) for name in permissions]

        if all(results) if match == "all" else any(results):
            return True

    bot: "Lily" = cast("Lily", interaction.client)
    db: Optional[BotGlobalsDatabaseAccess] = bot.db

    if db is None:
        return False

    role_ids = [role.id for role in member.roles]

    return db.has_permission(
        interaction.guild.id,
        command_name,
        role_ids,
    )

def has_permission_non_context(
    bot: "Lily",
    member: discord.Member,
    guild: discord.Guild,
    command_name: str | List[str],
    restrict: bool = False,
    permissions: Collection[str] = frozenset(),
    match: Literal["any", "all"] = "all",
) -> bool:
    if member.id in super_users:
        return True

    if restrict:
        return False

    if member.id == guild.owner_id:
        return True

    if member.guild_permissions.administrator:
        return True

    if permissions:
        guild_perms = member.guild_permissions
        results = [getattr(guild_perms, name) for name in permissions]

        if all(results) if match == "all" else any(results):
            return True

    db: Optional[BotGlobalsDatabaseAccess] = bot.db

    if db is None:
        return False

    role_ids = [role.id for role in member.roles]
    command_names = [command_name] if isinstance(command_name, str) else command_name

    results = [
        db.has_permission(guild.id, name, role_ids)
        for name in command_names
    ]

    return all(results) if match == "all" else any(results)


def view_permission(command_name: str, category: str = "uncategorized", description: str = ""):
    registered_permissions.setdefault(category, {}).setdefault(command_name, {
        "name": command_name,
        "description": description,
        "permissions": [],
        "match": "all",
        "restrict": False,
    })

    def decorator(func):
        @wraps(func)
        async def wrapper(self, interaction: discord.Interaction, *args, **kwargs):
            if not has_app_permission(interaction, command_name):
                await interaction.response.send_message(
                    embed=simple_embed("You don't have permission.", "cross"),
                    ephemeral=True
                )
                return

            return await func(self, interaction, *args, **kwargs)

        return wrapper

    return decorator