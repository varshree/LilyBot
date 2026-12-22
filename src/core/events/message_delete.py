
from __future__ import annotations

from .event_dispatcher import EventPayload, event
from typing import TYPE_CHECKING, cast

import discord
import asyncio
import logging

if TYPE_CHECKING:
    from src.lily import Lily


log = logging.getLogger(__name__)

BATCH_SECONDS = 5
_pending: dict[int, list[discord.ui.Container]] = {}


@event
async def on_message_delete(payload: EventPayload, message: discord.Message):
    if message.author.bot:
        return

    if message.guild is None:
        return

    self = cast("Lily", payload.bot)

    assert self.db is not None

    guild_id = message.guild.id

    webhook_url = await self.db.get_webhook(
        guild_id=guild_id,
        channel_type="on_message_deleted",
    )
    if not webhook_url:
        return

    reactions = sorted(
        message.reactions,
        key=lambda r: r.count,
        reverse=True,
    )

    buttons: list[discord.ui.Button] = [
        discord.ui.Button(
            style=discord.ButtonStyle.secondary,
            emoji=reaction.emoji,
            label=str(reaction.count),
            disabled=True,
        )
        for reaction in reactions[:5]
    ]

    media = [
        a for a in message.attachments
        if (a.content_type or "").startswith(("image/", "video/"))
    ][:10]

    media_ids = {a.id for a in media}
    files = [
        a for a in message.attachments
        if a.id not in media_ids
    ]

    attachment_items: list[discord.ui.Item] = []

    if media:
        attachment_items.append(
            discord.ui.MediaGallery(
                *(
                    discord.MediaGalleryItem(
                        a.url,
                        description=a.description,
                        spoiler=a.is_spoiler(),
                    )
                    for a in media
                )
            )
        )

    if files:
        attachment_items.append(
            discord.ui.TextDisplay(
                "\n".join(
                    f"-# [{discord.utils.escape_markdown(a.filename[:60])}]({a.url})"
                    for a in files[:5]
                )
            )
        )

    quoted = "\n".join(
        f"> {line}"
        for line in (message.content or "*No text content*").splitlines()
    )[:1800]

    children: list[discord.ui.Item] = [
        discord.ui.Section(
            discord.ui.TextDisplay(
                f"Message sent by {message.author.mention} deleted in <#{message.channel.id}>"
            ),
            discord.ui.TextDisplay(quoted),
            accessory=discord.ui.Thumbnail(
                media=message.author.display_avatar.url
            ),
        ),
        *attachment_items,
        discord.ui.Separator(),
        discord.ui.TextDisplay(
            f"-# {discord.utils.format_dt(discord.utils.utcnow(), 'f')} • ID: {message.id}"
        ),
    ]

    if buttons:
        children.append(discord.ui.ActionRow(*buttons))

    container = discord.ui.Container(*children)

    queue = _pending.get(guild_id)

    if queue is not None:
        queue.append(container)
        return

    queue = _pending[guild_id] = [container]

    try:
        while queue:
            await asyncio.sleep(BATCH_SECONDS)

            batch = queue[:]
            queue.clear()

            views = [discord.ui.LayoutView()]

            for item in batch:
                nested = list(item.walk_children())

                size = 1 + len(nested)

                chars = sum(
                    len(c.content)
                    for c in nested
                    if isinstance(c, discord.ui.TextDisplay)
                )

                view = views[-1]

                if view.children and (
                    view.total_children_count + size > 40
                    or view.content_length() + chars > 4000
                ):
                    view = discord.ui.LayoutView()
                    views.append(view)

                view.add_item(item)

            url = await self.db.get_webhook(
                guild_id=guild_id,
                channel_type="on_message_deleted",
            )

            if not url:
                break

            assert self.user is not None

            for view in views:
                try:
                    webhook = discord.Webhook.from_url(
                        url,
                        client=self,
                    )

                    await webhook.send(
                        username=f"{self.user.name} Delete Message Update",
                        avatar_url=self.user.display_avatar.url,
                        view=view,
                        allowed_mentions=discord.AllowedMentions.none(),
                    )

                except (ValueError, discord.HTTPException):
                    log.exception(
                        "Delete log failed for guild %s",
                        guild_id,
                    )

    finally:
        del _pending[guild_id]