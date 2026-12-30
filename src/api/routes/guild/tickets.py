from dataclasses import asdict
from typing import Annotated

import discord
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.routing import APIRoute

from ...dependencies import LilyBot, require, Guild
from ...types.permissions import Permission
from ...types.tickets import *

from src.core.database.integrations.bot_globals import LilyError
from src.core.database.integrations.models import (
    TicketPanel, 
    TicketType, 
    TicketTypeConfig, 
    TicketView,
    FIELD_TYPES,
    TICKET_MODES
)

from src.core.features.ticketing.components.lily_ticket_tool_components import (
    TICKET_NAME_VALIDATOR,
    DEFAULT_FIELDS,
    delete_panel_message,
    sync_panel_message,
)


class LilyRoute(APIRoute):
    def get_route_handler(self):
        handler = super().get_route_handler()

        async def wrapped(request: Request):
            try:
                return await handler(request)
            except LilyError as exc:
                raise HTTPException(404 if "not found" in str(exc).lower() else 400, str(exc))

        return wrapped


router = APIRouter(
    route_class=LilyRoute,
    dependencies=[
        Depends(require(Permission(
            lily=frozenset({"ticket_dashboard"}),
            discord=frozenset({"manage_guild", "administrator"}),
            lily_mode="any",
            discord_mode="any",
        )))
    ],
)




async def get_view(view_id: str, guild: Guild, bot: LilyBot) -> TicketView:
    if not view_id.isdigit():
        raise HTTPException(400, "Invalid view ID")
    view = await bot.get_db.get_ticket_view(
        view_id=int(view_id), 
        guild_id=guild.id
    )
    if view is None:
        raise HTTPException(404, "Ticket panel not found")
    return view


View = Annotated[TicketView, Depends(get_view)]

async def get_type(type_id: str, view: View, bot: LilyBot) -> TicketType:
    if not type_id.isdigit():
        raise HTTPException(400, "Invalid ticket type ID")
    ticket = await bot.get_db.get_ticket_type(
        type_id=int(type_id), 
        view_id=view.id, 
        guild_id=view.guild_id
    )
    if ticket is None:
        raise HTTPException(404, "Ticket type not found")
    return ticket


Type = Annotated[TicketType, Depends(get_type)]


def check_channel(guild: discord.Guild, channel_id: str, kind: type) -> int:
    if not isinstance(guild.get_channel(int(channel_id)), kind):
        raise HTTPException(
            400, 
            f"Channel {channel_id} is not a valid {kind.__name__} in this server"
        )
    return int(channel_id)


def check_roles(guild: discord.Guild, role_ids: list[str]) -> list[int]:
    ids = [int(role_id) for role_id in role_ids]
    if unknown := [
        str(i) 
        for i in ids if guild.get_role(i) is None
    ]:
        raise HTTPException(400, f"Unknown roles: {', '.join(unknown)}")
    return ids



@router.get("/{guild_id}/ticket/panels")
async def list_panels(guild: Guild, bot: LilyBot, page: int = 1):
    result = await bot.get_db.get_ticket_view_page(guild.id, page)
    titles = {}
    for item in result.items:
        panel = await bot.get_db.get_ticket_panel(view_id=item.id, guild_id=item.guild_id)
        titles[item.id] = panel.title if panel else None
    return {
        "items": [
            {
                **asdict(item),
                "id": str(item.id),
                "guild_id": str(item.guild_id),
                "channel_id": str(item.channel_id),
                "message_id": str(item.message_id),
                "title": titles[item.id],
            }
            for item in result.items
        ],
        "page": result.page,
        "max_page": result.max_page,
        "total": result.total_count,
    }


@router.post("/{guild_id}/ticket/panels", status_code=201)
async def create_panel(body: NewPanel, guild: Guild, bot: LilyBot):
    channel_id = check_channel(guild, body.channel_id, discord.TextChannel)
    logging_id = check_channel(guild, body.logging_channel_id, discord.TextChannel)
    channel = guild.get_channel(channel_id)

    if channel is None:
        raise HTTPException(404, "Channel not found")

    if not isinstance(
        channel,
        (discord.TextChannel, discord.VoiceChannel, discord.StageChannel, discord.Thread),
    ):
        raise HTTPException(400, "Messages can't be sent in this type of channel")

    placeholder = discord.ui.LayoutView(timeout=None)
    placeholder.add_item(discord.ui.TextDisplay(content="*Setting up ticket panel...*"))
    
    try:
        message = await channel.send(view=placeholder)
    except discord.Forbidden:
        raise HTTPException(403, "I don't have permission to post in that channel")
    except discord.HTTPException:
        raise HTTPException(502, "Discord failed to post the message. Please try again")

    try:
        view = await bot.get_db.save_ticket_view(guild.id, channel_id, message.id, 
        {
            "BasicConfigurations": {
                "TicketLoggingHandler": logging_id, 
                "TicketType": body.ticket_type
            },
            "PanelConfig": {
                "title": body.title, 
                "description": body.description
            },
            "Tickets": [
                {
                    "label": "General Support",
                    "description": "Open a general support ticket",
                    "ticket_base_name": "support",
                    "fields": [dict(f) for f in DEFAULT_FIELDS],
                }
            ],
        })
    except Exception:
        await message.delete()
        raise

    warning = await sync_panel_message(guild, bot.get_db, view.id)
    return {"id": str(view.id), "warning": warning}


@router.get("/{guild_id}/ticket/panels/{view_id}")
async def get_ticket_panel(view: View, bot: LilyBot):
    panel = await bot.get_db.get_ticket_panel(
        view_id=view.id,
        guild_id=view.guild_id,
    )

    return asdict(panel or TicketPanel())


@router.put("/{guild_id}/ticket/panels/{view_id}")
async def update_panel(body: Appearance, view: View, guild: Guild, bot: LilyBot):
    panel = TicketPanel(**body.model_dump())

    current_panel = await bot.get_db.get_ticket_panel(
        view_id=view.id,
        guild_id=view.guild_id,
    )

    if panel == current_panel:
        return {"warning": None}

    await bot.get_db.update_ticket_panel(view.id, panel)

    warning = await sync_panel_message(
        guild,
        bot.get_db,
        view.id,
    )

    return {"warning": warning}


@router.delete("/{guild_id}/ticket/panels/{view_id}", status_code=204)
async def delete_panel(view: View, guild: Guild, bot: LilyBot):
    await bot.get_db.delete_ticket_view(view.message_id)
    await delete_panel_message(guild, view.channel_id, view.message_id)


@router.get("/{guild_id}/ticket/panels/{view_id}/settings")
async def get_settings(view: View, bot: LilyBot):
    staff_role_ids = await bot.get_db.get_ticket_staff_roles(
        view.id,
        guild_id=view.guild_id,
    )

    return {
        "channel_id": str(view.channel_id),
        "logging_channel_id": (
            str(view.logging_channel_id)
            if view.logging_channel_id is not None
            else None
        ),
        "ticket_type": view.ticket_type,
        "staff_role_ids": [str(role_id) for role_id in staff_role_ids],
    }


@router.put("/{guild_id}/ticket/panels/{view_id}/settings", status_code=204)
async def update_settings(body: Settings, view: View, guild: Guild, bot: LilyBot):
    logging_channel_id = check_channel(
        guild,
        body.logging_channel_id,
        discord.TextChannel,
    )
    staff_role_ids = check_roles(guild, body.staff_role_ids)

    await bot.get_db.update_ticket_settings(
        view.id,
        logging_channel_id,
        body.ticket_type,
        staff_role_ids,
    )



@router.get("/{guild_id}/ticket/panels/{view_id}/types")
async def list_types(view: View, bot: LilyBot):
    sections = await bot.get_db.get_ticket_sections(
        view.id,
        guild_id=view.guild_id,
    )

    return [
        {
            **asdict(section),
            "id": str(section.id),
            "view_id": str(section.view_id),
        }
        for section in sections
    ]


@router.post("/{guild_id}/ticket/panels/{view_id}/types", status_code=201)
async def create_type(body: NewType, view: View, guild: Guild, bot: LilyBot):
    if not TICKET_NAME_VALIDATOR.fullmatch(body.ticket_base_name):
        raise HTTPException(
            400,
            "Base name must be 1-32 lowercase letters, numbers, - or _",
        )

    channel_id = check_channel(
        guild,
        body.channel_id,
        discord.CategoryChannel,
    )

    type_id = await bot.get_db.add_ticket_type(
        view.id,
        label=body.label,
        ticket_base_name=body.ticket_base_name,
        description=body.description,
        emoji=body.emoji,
        channel_id=channel_id,
        fields=[dict(field) for field in DEFAULT_FIELDS],
    )

    warning = await sync_panel_message(guild, bot.get_db, view.id)

    return {
        "id": str(type_id),
        "warning": warning,
    }


@router.get("/{guild_id}/ticket/panels/{view_id}/types/{type_id}")
async def get_ticket_type(ticket: Type):
    return {
        **asdict(ticket),
        "id": str(ticket.id),
        "view_id": str(ticket.view_id),
        "channel_id": str(ticket.channel_id) if ticket.channel_id else None,
        "configs": int(ticket.configs),
    }


@router.put("/{guild_id}/ticket/panels/{view_id}/types/{type_id}")
async def update_type(body: Details, ticket: Type, guild: Guild, bot: LilyBot):
    channel_id = check_channel(
        guild,
        body.channel_id,
        discord.CategoryChannel,
    )

    appearance_changed = (
        body.label != ticket.label
        or body.description != ticket.description
        or body.emoji != ticket.emoji
    )

    await bot.get_db.update_ticket_type(
        ticket.id,
        label=body.label,
        description=body.description,
        emoji=body.emoji,
        channel_id=channel_id,
    )

    warning = None

    if appearance_changed:
        warning = await sync_panel_message(
            guild,
            bot.get_db,
            ticket.view_id,
        )

    return {"warning": warning}

@router.delete("/{guild_id}/ticket/panels/{view_id}/types/{type_id}")
async def delete_type(ticket: Type, guild: Guild, bot: LilyBot):
    await bot.get_db.delete_ticket_type(
        view_id=ticket.view_id,
        type_id=ticket.id,
    )

    warning = await sync_panel_message(
        guild,
        bot.get_db,
        ticket.view_id,
    )

    return {"warning": warning}


@router.get("/{guild_id}/ticket/panels/{view_id}/types/{type_id}/options")
async def get_options(ticket: Type, bot: LilyBot):
    ping_roles = await bot.get_db.get_ticket_ping_roles(ticket.id)

    return {
        "channel_emoji": ticket.channel_emoji,
        "ping_role_ids": [str(role_id) for role_id in ping_roles],
        "mention_staff_role": ticket.has_config_permission(
            TicketTypeConfig.MENTION_STAFF_ROLE
        ),
        "claim_system": ticket.has_config_permission(
            TicketTypeConfig.CLAIM_SYSTEM
        ),
    }

@router.put("/{guild_id}/ticket/panels/{view_id}/types/{type_id}/options", status_code=204)
async def update_options(body: Options, ticket: Type, guild: Guild, bot: LilyBot):
    configs = TicketTypeConfig.NONE
    if body.mention_staff_role:
        configs |= TicketTypeConfig.MENTION_STAFF_ROLE
    if body.claim_system:
        configs |= TicketTypeConfig.CLAIM_SYSTEM

    await bot.get_db.update_ticket_type_options(
        ticket.id,
        channel_emoji=body.channel_emoji,
        configs=configs,
        ping_roles=check_roles(guild, body.ping_role_ids),
    )


@router.get("/{guild_id}/ticket/panels/{view_id}/types/{type_id}/fields")
async def get_fields(ticket: Type, bot: LilyBot):
    fields = await bot.get_db.get_ticket_fields(ticket.id)

    result = []

    for field in fields:
        options = [
            option.strip()
            for option in field.get("metadata", "").split(",")
            if option.strip()
        ]

        result.append({
            **field,
            "options": options,
        })

    return result


@router.put("/{guild_id}/ticket/panels/{view_id}/types/{type_id}/fields", status_code=204)
async def update_fields(body: Fields, ticket: Type, bot: LilyBot):
    fields = body.fields

    if sum(field.type == "file_upload" for field in fields) > 1:
        raise HTTPException(400, "A form can only have one file upload field")

    entries = []

    for field in fields:
        entry = field.model_dump(exclude_none=True, exclude={"options"})

        if field.type in ("selector", "radio_option", "check_box"):
            entry["metadata"] = ", ".join(field.options)

        if field.type in ("short", "long", "member", "guild_invite"):
            entry.setdefault("length", 100)

        entries.append(entry)

    await bot.get_db.set_ticket_fields(ticket.id, entries)

@router.get("/ticket/types")
async def get_ticket_field_types():
    return [
        {
            "type": key,
            "name": value[0],
            "description": value[1],
        }
        for key, value in FIELD_TYPES.items()
    ]

@router.get("/ticket/modes")
async def get_ticket_modes():
    return [{"id": key, "name": name} for key, name in TICKET_MODES.items()]