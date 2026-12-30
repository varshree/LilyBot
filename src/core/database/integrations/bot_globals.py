from __future__ import annotations


from ..access import LilyDatabaseAccess
from .applications import ApplicationManagement
from .leveling import LevelingManagement
from ...features.leveling.utils.lily_leveling_utils import *
from .models import *

from collections import defaultdict
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from typing import Any, Collection, Literal, Optional, TypeVar

from rapidfuzz import fuzz, process

import json
import sqlite3


T = TypeVar("T")






class LilyError(Exception):
    ...


def _to_int(value: Any) -> int | None:
    """Discord IDs sometimes arrive as strings in hand-written configs."""
    if value is None or isinstance(value, bool):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


class BotGlobalsDatabaseAccess(LilyDatabaseAccess):
    def __init__(self):
        super().__init__()

        self.cache: defaultdict[int, dict[str, Any]] = defaultdict(
            lambda: {
                "channels": {},
                "permissions": {},
                "roles": {},
                "prefix": "",
                "secondary_guild_id": None,
            }
        )
        self.member_cache: dict[int, dict[int, str]] = {}
        self._gconfig: Optional[GlobalConfig] = None
        self._cache_ready = False

        self.app_management_db = ApplicationManagement(self)
        self.leveling_db = LevelingManagement(self)

    async def load_cache(self) -> None:
        """
        Cache layout per guild:
        {
            guild_id: {
                channels:    { channel_type: [channel_id, ...] },
                permissions: { command:      [role_id, ...]    },
                roles:       { role_id:      Role },
                prefix: str,
                secondary_guild_id: int | None,
            }
        }
        """
        self.cache.clear()
        self.member_cache.clear()

        for row in await self.fetch_all(
            "SELECT member_id, guild_id, prefix FROM members WHERE prefix IS NOT NULL"
        ):
            self.member_cache.setdefault(row["member_id"], {})[row["guild_id"]] = row["prefix"]

        for row in await self.fetch_all(
            """
            SELECT d.guild_id, d.prefix, gc.secondary_guild_id
            FROM data d
            LEFT JOIN guild_connections gc ON d.guild_id = gc.primary_guild_id
            """
        ):
            entry = self.cache[row["guild_id"]]
            entry["prefix"] = row["prefix"] or ""
            entry["secondary_guild_id"] = row["secondary_guild_id"]

        for row in await self.fetch_all(
            "SELECT guild_id, channel_type, channel_id FROM guild_channels"
        ):
            if (guild := self.cache.get(row["guild_id"])) is None:
                continue
            guild["channels"].setdefault(row["channel_type"], []).append(row["channel_id"])

        for row in await self.fetch_all("SELECT guild_id, role_id, command FROM permissions"):
            if (guild := self.cache.get(row["guild_id"])) is None:
                continue
            guild["permissions"].setdefault(row["command"], []).append(row["role_id"])

        role_rows = await self.fetch_all(
            """
            SELECT
                r.guild_id, r.role_id, r.role_name, r.ban_limit, r.ban_queue,
                r.assignment_scope, r.role_type, ra.target_role_id
            FROM roles r
            LEFT JOIN role_assignments ra
                ON  ra.guild_id = r.guild_id
                AND ra.role_id  = r.role_id
            """
        )
        targets: defaultdict[tuple[int, int], set[int]] = defaultdict(set)
        for row in role_rows:
            if row["target_role_id"] is not None:
                targets[(row["guild_id"], row["role_id"])].add(row["target_role_id"])

        for row in role_rows:
            if (guild := self.cache.get(row["guild_id"])) is None:
                continue
            guild["roles"][row["role_id"]] = Role.from_row(
                row, targets[(row["guild_id"], row["role_id"])]
            )

        row = await self.fetch_one("SELECT value FROM globals WHERE key = 'Jail'")
        if row and row["value"]:
            self._gconfig = GlobalConfig(jail=int(row["value"]))

        self._cache_ready = True

    @property
    def global_config(self) -> Optional[GlobalConfig]:
        return self._gconfig


    def get_prefix(self, guild_id: int) -> str:
        guild = self.cache.get(guild_id)
        return (guild["prefix"] if guild else "") or "."

    def get_prefix_member(self, member_id: int, guild_id: int) -> str | None:
        return self.member_cache.get(member_id, {}).get(guild_id)

    async def set_prefix_member(
        self, member_id: int, guild_id: int, prefix: str | None
    ) -> None:
        await self.ensure_member(member_id, guild_id)
        await self.execute(
            "UPDATE members SET prefix = ? WHERE member_id = ? AND guild_id = ?",
            (prefix, member_id, guild_id),
        )

        if prefix is None:
            self.member_cache.get(member_id, {}).pop(guild_id, None)
            if not self.member_cache.get(member_id, True):
                del self.member_cache[member_id]
        else:
            self.member_cache.setdefault(member_id, {})[guild_id] = prefix

    async def set_prefix(self, guild_id: int, prefix: str) -> None:
        self.cache[guild_id]["prefix"] = prefix
        await self.execute(
            """
            INSERT INTO data (guild_id, prefix) VALUES (?, ?)
            ON CONFLICT(guild_id) DO UPDATE SET prefix = excluded.prefix
            """,
            (guild_id, prefix),
        )

    async def guild_initialize(self, guild_id: int) -> None:
        await self.execute("INSERT OR IGNORE INTO data (guild_id) VALUES (?)", (guild_id,))
        self.cache[guild_id]  

    def get_channels(self, guild_id: int, channel_name: str) -> list[int]:
        guild = self.cache.get(guild_id)
        return guild["channels"].get(channel_name, []) if guild else []

    def get_channel(self, guild_id: int, channel_name: str) -> int | None:
        channels = self.get_channels(guild_id, channel_name)
        return channels[0] if channels else None

    async def set_channel(self, guild_id: int, channel_id: int, channel_type: str) -> None:
        channel_list = self.cache[guild_id]["channels"].setdefault(channel_type, [])
        if channel_id not in channel_list:
            channel_list.append(channel_id)

        await self.execute(
            """
            INSERT OR IGNORE INTO guild_channels (guild_id, channel_type, channel_id)
            VALUES (?, ?, ?)
            """,
            (guild_id, channel_type, channel_id),
        )

    async def remove_channel(
        self,
        guild_id: int,
        channel_id: Optional[int] = None,
        channel_type: Optional[str] = None,
    ) -> None:
        if channel_id is None and channel_type is None:
            raise ValueError("remove_channel requires at least one of channel_id or channel_type")

        if (guild := self.cache.get(guild_id)) is not None:
            channels = guild["channels"]
            for ctype in list(channels):
                if channel_type not in (None, ctype):
                    continue
                channels[ctype] = (
                    [] if channel_id is None else [c for c in channels[ctype] if c != channel_id]
                )
                if not channels[ctype]:
                    del channels[ctype]

        conditions = ["guild_id = ?"]
        params: list[Any] = [guild_id]
        if channel_id is not None:
            conditions.append("channel_id = ?")
            params.append(channel_id)
        if channel_type is not None:
            conditions.append("channel_type = ?")
            params.append(channel_type)

        await self.execute(
            f"DELETE FROM guild_channels WHERE {' AND '.join(conditions)}", tuple(params)
        )

    async def set_webhook(self, guild_id: int, channel_type: str, webhook_url: str) -> None:
        await self.execute(
            """
            INSERT INTO guild_webhooks (guild_id, channel_type, webhook_url)
            VALUES (?, ?, ?)
            ON CONFLICT (guild_id, channel_type)
            DO UPDATE SET webhook_url = excluded.webhook_url
            """,
            (guild_id, channel_type, webhook_url),
        )

    async def get_webhooks_of_type(self, channel_type: str) -> dict[int, str | None]:
        rows = await self.fetch_all(
            "SELECT guild_id, webhook_url FROM guild_webhooks WHERE channel_type = ?",
            (channel_type,),
        )
        return {row["guild_id"]: row["webhook_url"] for row in rows}

    async def get_webhook(self, guild_id: int, channel_type: str) -> str | None:
        row = await self.fetch_one(
            """
            SELECT webhook_url FROM guild_webhooks
            WHERE guild_id = ? AND channel_type = ?
            LIMIT 1
            """,
            (guild_id, channel_type),
        )
        return row["webhook_url"] if row else None

    def has_permission(self, guild_id: int, command: str | None, roles: list[int]) -> bool:
        if command is None or (guild := self.cache.get(guild_id)) is None:
            return False
        allowed_roles = guild["permissions"].get(command, [])
        return any(role_id in allowed_roles for role_id in roles)

    def get_permissions(self, guild_id: int, role_ids: Collection[int]) -> set[str]:
        if (guild := self.cache.get(guild_id)) is None:
            return set()
        ids = set(role_ids)
        return {cmd for cmd, allowed in guild["permissions"].items() if ids.intersection(allowed)}

    def get_permission_roles(self, guild_id: int, command: str | None) -> list[int]:
        if command is None or (guild := self.cache.get(guild_id)) is None:
            return []
        return guild["permissions"].get(command, [])

    async def set_permission(self, guild_id: int, role_id: int, command: str) -> None:
        role_list = self.cache[guild_id]["permissions"].setdefault(command, [])
        if role_id not in role_list:
            role_list.append(role_id)

        await self.execute(
            "INSERT OR IGNORE INTO permissions (guild_id, role_id, command) VALUES (?, ?, ?)",
            (guild_id, role_id, command),
        )

    async def remove_permission(
        self, guild_id: int, role_id: int, command: Optional[str] = None
    ) -> None:
        if (guild := self.cache.get(guild_id)) is not None:
            permissions = guild["permissions"]
            for cmd in list(permissions):
                if command not in (None, cmd):
                    continue
                if role_id in permissions[cmd]:
                    permissions[cmd].remove(role_id)
                if not permissions[cmd]:
                    del permissions[cmd]

        conditions = ["guild_id = ?", "role_id = ?"]
        params: list[Any] = [guild_id, role_id]
        if command:
            conditions.append("command = ?")
            params.append(command)

        await self.execute(
            f"DELETE FROM permissions WHERE {' AND '.join(conditions)}", tuple(params)
        )

    # ----------------------------------------------------------------------- #
    # Roles
    # ----------------------------------------------------------------------- #

    async def get_role_of_type(self, guild_id: int, role_type: str) -> list[int]:
        rows = await self.fetch_all(
            "SELECT role_id FROM roles WHERE guild_id = ? AND role_type = ?",
            (guild_id, role_type),
        )
        return [row[0] for row in rows]

    async def delete_role_of_type(self, guild_id: int, role_type: str) -> None:
        await self.execute(
            "DELETE FROM roles WHERE guild_id = ? AND role_type = ?", (guild_id, role_type)
        )

    def get_ban_limit(self, guild_id: int, role_ids: list[int]) -> int:
        if (guild := self.cache.get(guild_id)) is None:
            return 0
        return max(
            (role.ban_limit or 0 for rid in role_ids if (role := guild["roles"].get(rid))),
            default=0,
        )

    def ban_queue(self, guild_id: int, role_ids: list[int]) -> bool:
        """True only if every configured role the member has allows the ban queue."""
        if (guild := self.cache.get(guild_id)) is None:
            return False
        roles = [role for rid in role_ids if (role := guild["roles"].get(rid))]
        return bool(roles) and all(role.ban_queue for role in roles)

    def can_assign_role(
        self, guild_id: int, author_role_ids: list[int], target_role_id: int
    ) -> bool:
        if (guild := self.cache.get(guild_id)) is None:
            return False
        roles = [role for rid in author_role_ids if (role := guild["roles"].get(rid))]

        if any(role.role_assignment_scope == "all" for role in roles):
            return True

        specific: set[int] = set()
        excepts: set[int] = set()
        has_except_scope = False
        for role in roles:
            if role.role_assignment_scope == "specific":
                specific |= role.assignment_roles
            elif role.role_assignment_scope == "except":
                has_except_scope = True
                excepts |= role.assignment_roles

        if target_role_id in specific:
            return True
        return has_except_scope and target_role_id not in (excepts - specific)

    async def get_role_configuration(self, guild_id: int, role_id: int) -> Role | None:
        row = await self.fetch_one(
            """
            SELECT guild_id, role_id, role_name, ban_limit, ban_queue, assignment_scope, role_type
            FROM roles
            WHERE guild_id = ? AND role_id = ?
            """,
            (guild_id, role_id),
        )
        if row is None:
            return None

        assignment_rows = await self.fetch_all(
            "SELECT target_role_id FROM role_assignments WHERE guild_id = ? AND role_id = ?",
            (guild_id, role_id),
        )
        return Role.from_row(row, [r["target_role_id"] for r in assignment_rows])

    async def configure_role(
        self,
        guild_id: int,
        role_id: int,
        ban_limit: int = 45,
        ban_queue: int = 0,
        assignment_scope: str = "none",
        roles: Collection[int] = (),
        role_type: str = "staff",
        overwrite: bool = True,
    ) -> Role:
        role = None if overwrite else await self.get_role_configuration(guild_id, role_id)

        if role is None:
            await self.execute(
                """
                INSERT INTO roles (
                    guild_id, role_id, ban_limit, ban_queue, assignment_scope, role_type
                )
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(guild_id, role_id) DO UPDATE SET
                    ban_limit        = excluded.ban_limit,
                    ban_queue        = excluded.ban_queue,
                    assignment_scope = excluded.assignment_scope,
                    role_type        = excluded.role_type
                """,
                (guild_id, role_id, ban_limit, ban_queue, assignment_scope, role_type),
            )
            await self.execute(
                "DELETE FROM role_assignments WHERE guild_id = ? AND role_id = ?",
                (guild_id, role_id),
            )
            await self.executemany(
                """
                INSERT OR IGNORE INTO role_assignments (guild_id, role_id, target_role_id)
                VALUES (?, ?, ?)
                """,
                [(guild_id, role_id, target) for target in roles],
            )
            role = await self.get_role_configuration(guild_id, role_id)

        self.cache[guild_id]["roles"][role_id] = role
        return role  # type: ignore[return-value]

    async def remove_role(self, guild_id: int, role_id: int) -> Role:
        role = await self.get_role_configuration(guild_id, role_id)
        if role is None:
            raise LilyError("Role is not configured.")

        await self.execute(
            "DELETE FROM staff_roles WHERE role_id = ? AND guild_id = ?", (role_id, guild_id)
        )
        await self.execute(
            "DELETE FROM staff_quota WHERE role_id = ? AND guild_id = ?", (role_id, guild_id)
        )
        await self.execute(
            "DELETE FROM roles WHERE role_id = ? AND guild_id = ?", (role_id, guild_id)
        )

        if (guild := self.cache.get(guild_id)) is not None:
            guild["roles"].pop(role_id, None)

        return role

    async def rank_setup(self, guild_id: int, role_id: dict[int, int]) -> None:
        """``role_id`` maps role_id -> sort key; highest key becomes priority 0 (top rank)."""
        ranked = sorted(role_id.items(), key=lambda item: item[1], reverse=True)

        await self.execute("DELETE FROM staff_ranks WHERE guild_id = ?", (guild_id,))

        for role, _ in ranked:
            await self.configure_role(guild_id, role, overwrite=False)

        await self.executemany(
            "INSERT INTO staff_ranks (guild_id, role_id, priority) VALUES (?, ?, ?)",
            [(guild_id, role, priority) for priority, (role, _) in enumerate(ranked)],
        )

    async def get_staff_ranks(self, guild_id: int) -> list[int]:
        rows = await self.fetch_all(
            "SELECT role_id FROM staff_ranks WHERE guild_id = ? ORDER BY priority ASC",
            (guild_id,),
        )
        return [row["role_id"] for row in rows]

    # ----------------------------------------------------------------------- #
    # Members / AFK / timezone
    # ----------------------------------------------------------------------- #

    async def ensure_member(self, member_id: int, guild_id: int) -> None:
        await self.execute("INSERT OR IGNORE INTO users (user_id) VALUES (?)", (member_id,))
        await self.execute(
            "INSERT OR IGNORE INTO members (member_id, guild_id) VALUES (?, ?)",
            (member_id, guild_id),
        )

    async def get_member(self, member_id: int, guild_id: int) -> Member:
        guild = GuildObject(id=guild_id, prefix=self.get_prefix(guild_id))
        row = await self.fetch_one(
            """
            SELECT u.user_id, u.username, u.global_name, u.avatar_url,
                   u.avatar_decoration_url, u.banner_url,u.timezone, m.prefix,
                   a.timestamp, a.display_name, a.reason
            FROM users u
            LEFT JOIN members m
                ON m.member_id = u.user_id AND m.guild_id = ?
            LEFT JOIN afk a
                ON a.member_id = u.user_id AND a.guild_id = ?
            WHERE u.user_id = ?
            """,
            (guild_id, guild_id, member_id),
        )
        if row is None:
            return Member(user=User(id=member_id), guild=guild)

        afk = AFK.from_row(row) if row["timestamp"] is not None else None
        return Member.from_row(row, guild, afk)

    async def get_user(self, user_id: int) -> User:
        row = await self.fetch_one(
            """
            SELECT user_id, username, global_name, avatar_url, avatar_decoration_url, timezone, banner_url
            FROM users
            WHERE user_id = ?
            """,
            (user_id,),
        )

        return User.from_row(row) if row else User(id=user_id)

    async def get_user_by_name(self, username: str) -> Optional[tuple[User, Optional[dict]]]:
        row = await self.fetch_one(
            """
            SELECT *
            FROM users
            WHERE username = ?
            """,
            (username.strip(),)
        )

        if not row:
            return None

        user = User.from_row(row)
        component = json.loads(row["unfurl_component"] or "{}") or None

        return user, component

    async def get_users(self, user_ids: set[int]) -> dict[int, User]:
        rows = await self.fetch_all(
            """
            SELECT user_id, username, global_name, avatar_url,
                avatar_decoration_url, timezone, banner_url
            FROM users
            WHERE user_id IN (SELECT value FROM json_each(?))
            """,
            (json.dumps(list(user_ids)),),
        )

        found = {row["user_id"]: User.from_row(row) for row in rows}

        return {uid: found.get(uid) or User(id=uid) for uid in user_ids}

    async def set_timezone(self, member_id: int, guild_id: int, timezone: str) -> Member:
        await self.ensure_member(member_id, guild_id)
        await self.execute(
            "UPDATE users SET timezone = ? WHERE user_id = ?", (timezone, member_id)
        )
        return await self.get_member(member_id, guild_id)

    async def afk_set(
        self, member_id: int, guild_id: int, reason: str, display_name: str
    ) -> AFK:
        await self.ensure_member(member_id, guild_id)
        timestamp = datetime.now(UTC).isoformat()
        await self.execute(
            """
            INSERT INTO afk (member_id, guild_id, timestamp, display_name, reason)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (member_id, guild_id)
            DO UPDATE SET timestamp = excluded.timestamp,
                          display_name = excluded.display_name,
                          reason = excluded.reason
            """,
            (member_id, guild_id, timestamp, display_name, reason),
        )
        return AFK(timestamp=timestamp, display_name=display_name, reason=reason)

    async def afk_clear(self, member_id: int, guild_id: int) -> AFK | None:
        row = await self.fetch_one(
            "SELECT timestamp, display_name, reason FROM afk WHERE member_id = ? AND guild_id = ?",
            (member_id, guild_id),
        )
        if row is None:
            return None

        await self.execute(
            "DELETE FROM afk WHERE member_id = ? AND guild_id = ?", (member_id, guild_id)
        )
        return AFK.from_row(row)

    async def get_afk_entries(self, guild_id: int) -> dict[int, AFK]:
        rows = await self.fetch_all(
            "SELECT member_id, timestamp, display_name, reason FROM afk WHERE guild_id = ?",
            (guild_id,),
        )
        return {row["member_id"]: AFK.from_row(row) for row in rows}

    # ----------------------------------------------------------------------- #
    # Ticket panels
    # ----------------------------------------------------------------------- #

    # ------------------------------ panels -------------------------------- #

    async def get_ticket_view(
        self,
        *,
        view_id: int | None = None,
        message_id: int | None = None,
        guild_id: int | None = None,
    ) -> TicketView | None:
        if view_id is None and message_id is None:
            raise ValueError("get_ticket_view needs view_id or message_id")

        conditions, params = [], []
        for column, value in (("v.id", view_id), ("v.message_id", message_id), ("v.guild_id", guild_id)):
            if value is not None:
                conditions.append(f"{column} = ?")
                params.append(value)

        row = await self.fetch_one(
            f"""
            SELECT v.id, v.guild_id, v.channel_id, v.message_id, v.panel_name,
                   s.logging_channel_id, s.ticket_type
            FROM ticket_views v
            LEFT JOIN ticket_view_settings s ON s.view_id = v.id
            WHERE {' AND '.join(conditions)}
            """,
            tuple(params),
        )
        return TicketView.from_row(row) if row else None

    async def get_ticket_views(self, guild_id: int | None = None) -> list[TicketView]:
        where, params = ("WHERE v.guild_id = ?", (guild_id,)) if guild_id is not None else ("", ())
        rows = await self.fetch_all(
            f"""
            SELECT v.id, v.guild_id, v.channel_id, v.message_id, v.panel_name,
                   s.logging_channel_id, s.ticket_type
            FROM ticket_views v
            LEFT JOIN ticket_view_settings s ON s.view_id = v.id
            {where}
            ORDER BY v.id
            """,
            params,
        )
        return [TicketView.from_row(row) for row in rows]

    async def get_ticket_view_page(
        self, guild_id: int, page: int = 1, page_size: int = 5
    ) -> Page[TicketViewSummary]:
        count = await self.fetch_one(
            "SELECT COUNT(*) AS total FROM ticket_views WHERE guild_id = ?", (guild_id,)
        )
        total = count["total"]
        page = min(max(1, page), max(1, -(-total // page_size)))
        rows = await self.fetch_all(
            """
            SELECT v.id, v.guild_id, v.channel_id, v.message_id, p.title,
                   (SELECT COUNT(*) FROM ticket_view_types t WHERE t.view_id = v.id) AS section_count
            FROM ticket_views v
            LEFT JOIN ticket_view_panel p ON p.view_id = v.id
            WHERE v.guild_id = ?
            ORDER BY v.id
            LIMIT ? OFFSET ?
            """,
            (guild_id, page_size, (page - 1) * page_size),
        )
        return Page([TicketViewSummary.from_row(r) for r in rows], page, page_size, total)

    async def get_ticket_panel(
        self,
        view_id: int,
        guild_id: int | None = None
    ) -> TicketPanel | None:
        query = """
            SELECT
                p.title,
                p.description,
                p.footer_text,
                p.thumbnail_url
            FROM ticket_view_panel AS p
            JOIN ticket_views AS v ON v.id = p.view_id
            WHERE p.view_id = ?
        """
        params: tuple = (view_id,)

        if guild_id is not None:
            query += " AND v.guild_id = ?"
            params += (guild_id,)

        row = await self.fetch_one(query, params)

        if row is None:
            return None

        return TicketPanel(
            row["title"],
            row["description"],
            row["footer_text"],
            row["thumbnail_url"]
        )

    async def get_ticket_staff_roles(self, view_id: int, guild_id: int | None = None) -> list[int]:
        query = """
            SELECT r.role_id
            FROM ticket_view_staff_roles AS r
            JOIN ticket_views AS v ON v.id = r.view_id
            WHERE r.view_id = ?
        """
        params: tuple = (view_id,)

        if guild_id is not None:
            query += " AND v.guild_id = ?"
            params += (guild_id,)

        rows = await self.fetch_all(query, params)
        return [row["role_id"] for row in rows]


    async def update_ticket_panel(self, view_id: int, panel: TicketPanel) -> None:
        await self.execute(
            """
            INSERT INTO ticket_view_panel (view_id, title, description, footer_text, thumbnail_url)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(view_id) DO UPDATE SET
                title = excluded.title, description = excluded.description,
                footer_text = excluded.footer_text, thumbnail_url = excluded.thumbnail_url
            """,
            (view_id, panel.title, panel.description, panel.footer_text, panel.thumbnail_url),
        )

    async def update_ticket_settings(
        self, view_id: int, logging_channel_id: int, ticket_type: str, staff_role_ids: Collection[int]
    ) -> None:
        async with self.transaction() as conn:
            await conn.execute(
                """
                INSERT INTO ticket_view_settings (view_id, logging_channel_id, ticket_type)
                VALUES (?, ?, ?)
                ON CONFLICT(view_id) DO UPDATE SET
                    logging_channel_id = excluded.logging_channel_id,
                    ticket_type = excluded.ticket_type
                """,
                (view_id, logging_channel_id, ticket_type),
            )
            await conn.execute("DELETE FROM ticket_view_staff_roles WHERE view_id = ?", (view_id,))
            if staff_role_ids:
                await conn.executemany(
                    "INSERT INTO ticket_view_staff_roles (view_id, role_id) VALUES (?, ?)",
                    [(view_id, role_id) for role_id in set(staff_role_ids)],
                )

    async def delete_ticket_view(self, message_id: int) -> TicketView:
        view = await self.get_ticket_view(message_id=message_id)
        if view is None:
            raise LilyError("Ticket panel not found.")
        async with self.transaction() as conn:
            await conn.execute(
                "DELETE FROM ticket_view_type_ping_roles WHERE type_id IN "
                "(SELECT id FROM ticket_view_types WHERE view_id = ?)",
                (view.id,),
            )
            for table in ("ticket_view_types", "ticket_view_staff_roles",
                          "ticket_view_panel", "ticket_view_settings"):
                await conn.execute(f"DELETE FROM {table} WHERE view_id = ?", (view.id,))
            await conn.execute("DELETE FROM ticket_views WHERE id = ?", (view.id,))
        return view

    # ----------------------------- sections ------------------------------- #

    async def get_ticket_sections(self, view_id: int, guild_id: int | None = None) -> list[TicketSection]:
        query = """
            SELECT t.id, t.view_id, t.ticket_base_name, t.label, t.description, t.emoji,
                   json_array_length(t.fields_json) AS field_count,
                   (SELECT COUNT(*) FROM ticket_view_type_ping_roles r WHERE r.type_id = t.id) AS ping_role_count
            FROM ticket_view_types t
            JOIN ticket_views v ON v.id = t.view_id
            WHERE t.view_id = ?
        """
        params: tuple = (view_id,)

        if guild_id is not None:
            query += " AND v.guild_id = ?"
            params += (guild_id,)

        rows = await self.fetch_all(query + " ORDER BY t.position", params)
        return [TicketSection.from_row(row) for row in rows]

    async def get_ticket_section_page(
        self, view_id: int, page: int = 1, page_size: int = 5, guild_id: int | None = None
    ) -> Page[TicketSection]:
        where = "t.view_id = ?"
        params: tuple = (view_id,)

        if guild_id is not None:
            where += " AND v.guild_id = ?"
            params += (guild_id,)

        count = await self.fetch_one(
            f"""
            SELECT COUNT(*) AS total
            FROM ticket_view_types t
            JOIN ticket_views v ON v.id = t.view_id
            WHERE {where}
            """,
            params,
        )
        total = count["total"]
        page = min(max(1, page), max(1, -(-total // page_size)))
        rows = await self.fetch_all(
            f"""
            SELECT t.id, t.view_id, t.ticket_base_name, t.label, t.description, t.emoji,
                   json_array_length(t.fields_json) AS field_count,
                   (SELECT COUNT(*) FROM ticket_view_type_ping_roles r WHERE r.type_id = t.id) AS ping_role_count
            FROM ticket_view_types t
            JOIN ticket_views v ON v.id = t.view_id
            WHERE {where}
            ORDER BY t.position
            LIMIT ? OFFSET ?
            """,
            params + (page_size, (page - 1) * page_size),
        )
        return Page([TicketSection.from_row(r) for r in rows], page, page_size, total)

    async def get_ticket_type(
        self,
        *,
        type_id: int | None = None,
        view_id: int | None = None,
        base_name: str | None = None,
        guild_id: int | None = None,
    ) -> TicketType | None:
        if type_id is None and (view_id is None or base_name is None):
            raise ValueError("get_ticket_type needs type_id, or view_id and base_name")

        conditions, params = [], []
        for column, value in (
            ("t.id", type_id),
            ("t.view_id", view_id),
            ("t.ticket_base_name", base_name),
            ("v.guild_id", guild_id),
        ):
            if value is not None:
                conditions.append(f"{column} = ?")
                params.append(value)

        row = await self.fetch_one(
            f"""
            SELECT t.id, t.view_id, t.label, t.description, t.emoji, t.channel_id, t.channel_emoji,
                   t.ticket_base_name, t.configs
            FROM ticket_view_types t
            JOIN ticket_views v ON v.id = t.view_id
            WHERE {' AND '.join(conditions)}
            """,
            tuple(params),
        )
        return TicketType.from_row(row) if row else None




    async def get_ticket_fields(self, type_id: int) -> list[dict[str, Any]]:
        row = await self.fetch_one(
            "SELECT fields_json FROM ticket_view_types WHERE id = ?", (type_id,)
        )
        return json.loads(row["fields_json"] or "[]") if row else []

    async def get_ticket_ping_roles(self, type_id: int) -> list[int]:
        rows = await self.fetch_all(
            "SELECT role_id FROM ticket_view_type_ping_roles WHERE type_id = ?", (type_id,)
        )
        return [row["role_id"] for row in rows]

    async def get_ticket_roles(
        self, guild_id: int, message_id: int, base_name: str
    ) -> tuple[set[int], set[int]]:
        """(ping_roles, higher_staff_roles) for one section of a posted panel."""
        ping_rows = await self.fetch_all(
            """
            SELECT r.role_id
            FROM ticket_views v
            JOIN ticket_view_types t ON t.view_id = v.id
            JOIN ticket_view_type_ping_roles r ON r.type_id = t.id
            WHERE v.guild_id = ? AND v.message_id = ? AND t.ticket_base_name = ?
            """,
            (guild_id, message_id, base_name),
        )
        staff_rows = await self.fetch_all(
            """
            SELECT r.role_id
            FROM ticket_views v
            JOIN ticket_view_staff_roles r ON r.view_id = v.id
            WHERE v.guild_id = ? AND v.message_id = ?
            """,
            (guild_id, message_id),
        )
        return {r["role_id"] for r in ping_rows}, {r["role_id"] for r in staff_rows}

    async def add_ticket_type(
        self,
        view_id: int,
        *,
        label: str,
        ticket_base_name: str,
        description: str | None = None,
        emoji: str | None = None,
        channel_id: int | None = None,
        fields: list[dict[str, Any]] | None = None,
    ) -> int:
        async with self.transaction() as conn:
            row = await conn.fetchone(
                """
                SELECT COUNT(*) AS total,
                       COALESCE(MAX(position), -1) + 1 AS next_position,
                       COALESCE(SUM(ticket_base_name = ?), 0) AS taken
                FROM ticket_view_types WHERE view_id = ?
                """,
                (ticket_base_name, view_id),
            )
            if row["total"] >= 25:
                raise LilyError("A panel can hold at most 25 ticket types.")
            if row["taken"]:
                raise LilyError(f"Base name `{ticket_base_name}` is already used in this panel.")

            cursor = await conn.execute(
                """
                INSERT INTO ticket_view_types
                    (view_id, position, label, description, emoji, channel_id,
                     ticket_base_name, fields_json, configs)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (view_id, row["next_position"], label, description, emoji, channel_id,
                 ticket_base_name, json.dumps(fields or []), int(TicketTypeConfig.ALL)),
            )
            type_id = cursor.get_cursor().lastrowid
            assert type_id is not None
            return type_id

    async def update_ticket_type(
        self,
        type_id: int,
        *,
        label: str,
        description: str | None,
        emoji: str | None,
        channel_id: int | None,
    ) -> None:
        updated = await self.execute(
            "UPDATE ticket_view_types SET label = ?, description = ?, emoji = ?, channel_id = ? WHERE id = ?",
            (label, description, emoji, channel_id, type_id),
            row_count=True,
        )
        if not updated:
            raise LilyError("Ticket type not found.")

    async def update_ticket_type_options(
        self,
        type_id: int,
        *,
        channel_emoji: str | None,
        configs: TicketTypeConfig,
        ping_roles: Collection[int],
    ) -> None:
        async with self.transaction() as conn:
            if await conn.fetchone("SELECT id FROM ticket_view_types WHERE id = ?", (type_id,)) is None:
                raise LilyError("Ticket type not found.")
            await conn.execute(
                "UPDATE ticket_view_types SET channel_emoji = ?, configs = ? WHERE id = ?",
                (channel_emoji, int(configs), type_id),
            )
            await conn.execute("DELETE FROM ticket_view_type_ping_roles WHERE type_id = ?", (type_id,))
            if ping_roles:
                await conn.executemany(
                    "INSERT INTO ticket_view_type_ping_roles (type_id, role_id) VALUES (?, ?)",
                    [(type_id, role_id) for role_id in set(ping_roles)],
                )

    async def delete_ticket_type(self, view_id: int, type_id: int) -> None:
        async with self.transaction() as conn:
            row = await conn.fetchone(
                """
                SELECT COUNT(*) AS total, COALESCE(SUM(id = ?), 0) AS present
                FROM ticket_view_types WHERE view_id = ?
                """,
                (type_id, view_id),
            )
            if not row["present"]:
                raise LilyError("Ticket type not found.")
            if row["total"] <= 1:
                raise LilyError("A panel needs at least one ticket type.")
            await conn.execute("DELETE FROM ticket_view_type_ping_roles WHERE type_id = ?", (type_id,))
            await conn.execute("DELETE FROM ticket_view_types WHERE id = ?", (type_id,))

    # ------------------------------ fields -------------------------------- #

    async def set_ticket_fields(self, type_id: int, fields: list[dict[str, Any]]) -> None:
        updated = await self.execute(
            "UPDATE ticket_view_types SET fields_json = ? WHERE id = ?",
            (json.dumps(fields), type_id),
            row_count=True,
        )
        if not updated:
            raise LilyError("Ticket type not found.")

    async def save_ticket_field(
        self,
        type_id: int,
        entry: dict[str, Any] | None,
        *,
        index: int | None = None,
        expected: dict[str, Any] | None = None,
    ) -> None:
        async with self.transaction() as conn:
            row = await conn.fetchone(
                "SELECT fields_json FROM ticket_view_types WHERE id = ?", (type_id,)
            )
            if row is None:
                raise LilyError("Ticket type not found.")
            fields = json.loads(row["fields_json"] or "[]")

            if index is None:
                if len(fields) >= 5:
                    raise LilyError(f"A form can hold at most 5 fields.")
                fields.append(entry)
            else:
                if index >= len(fields) or (expected is not None and fields[index] != expected):
                    raise LilyError("That field changed or no longer exists. Reopen the form fields.")
                if entry is None:
                    fields.pop(index)
                else:
                    fields[index] = entry

            await conn.execute(
                "UPDATE ticket_view_types SET fields_json = ? WHERE id = ?",
                (json.dumps(fields), type_id),
            )

    # ------------------------------ import -------------------------------- #

    @staticmethod
    def validate_ticket_config(config: dict) -> None:
        tickets = config.get("Tickets")
        if not isinstance(config.get("BasicConfigurations"), dict) or not isinstance(tickets, list) or not tickets:
            raise LilyError("`BasicConfigurations` and a non-empty `Tickets` list are required.")
        if len(tickets) > 25:
            raise LilyError(f"A panel can hold at most 25 ticket types.")
        names = [ticket.get("ticket_base_name") for ticket in tickets]
        if not all(names) or not all(ticket.get("label") for ticket in tickets):
            raise LilyError("Every ticket needs a `label` and a `ticket_base_name`.")
        if len(set(names)) != len(names):
            raise LilyError("`ticket_base_name` must be unique within a panel.")

    async def save_ticket_view(
        self, guild_id: int, channel_id: int, message_id: int, config: dict
    ) -> TicketView:
        self.validate_ticket_config(config)
        basic = config.get("BasicConfigurations") or {}
        panel = config.get("PanelConfig") or {}

        async with self.transaction() as conn:
            key = (guild_id, channel_id, message_id)
            await conn.execute(
                "INSERT OR IGNORE INTO ticket_views (guild_id, channel_id, message_id) VALUES (?, ?, ?)", key
            )
            row = await conn.fetchone(
                "SELECT id FROM ticket_views WHERE guild_id = ? AND channel_id = ? AND message_id = ?", key
            )
            view_id: int = row["id"]

            await conn.execute(
                "DELETE FROM ticket_view_type_ping_roles WHERE type_id IN "
                "(SELECT id FROM ticket_view_types WHERE view_id = ?)",
                (view_id,),
            )
            for table in ("ticket_view_settings", "ticket_view_panel",
                          "ticket_view_staff_roles", "ticket_view_types"):
                await conn.execute(f"DELETE FROM {table} WHERE view_id = ?", (view_id,))

            await conn.execute(
                "INSERT INTO ticket_view_settings (view_id, logging_channel_id, ticket_type) VALUES (?, ?, ?)",
                (view_id, _to_int(basic.get("TicketLoggingHandler")), basic.get("TicketType")),
            )
            if panel:
                await conn.execute(
                    """
                    INSERT INTO ticket_view_panel (view_id, title, description, footer_text, thumbnail_url)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (view_id, panel.get("title"), panel.get("description"),
                     (panel.get("footer") or {}).get("text"), (panel.get("thumbnail") or {}).get("url")),
                )
            staff_roles = {_to_int(r) for r in basic.get("higher_staffs_role_id") or []} - {None}
            if staff_roles:
                await conn.executemany(
                    "INSERT INTO ticket_view_staff_roles (view_id, role_id) VALUES (?, ?)",
                    [(view_id, role_id) for role_id in staff_roles],
                )

            for position, ticket in enumerate(config["Tickets"]):
                cursor = await conn.execute(
                    """
                    INSERT INTO ticket_view_types
                        (view_id, position, label, description, emoji, channel_id,
                         channel_emoji, ticket_base_name, fields_json, configs)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (view_id, position, ticket["label"], ticket.get("description"), ticket.get("emoji"),
                     _to_int(ticket.get("channel_id")), ticket.get("channel_emoji"),
                     ticket["ticket_base_name"], json.dumps(ticket.get("fields") or []),
                     int(ticket.get("configs", TicketTypeConfig.ALL))),
                )
                type_id = cursor.get_cursor().lastrowid
                ping_roles = {_to_int(r) for r in ticket.get("ping_roles") or []} - {None}
                if ping_roles:
                    await conn.executemany(
                        "INSERT INTO ticket_view_type_ping_roles (type_id, role_id) VALUES (?, ?)",
                        [(type_id, role_id) for role_id in ping_roles],
                    )

        view = await self.get_ticket_view(view_id=view_id)
        assert view is not None
        return view

    # ----------------------------------------------------------------------- #
    # Bot logs
    # ----------------------------------------------------------------------- #

    async def write_log(self, guild_id: int, user_id: int, log_txt: str) -> None:
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        await self.execute(
            "INSERT INTO botlogs (guild_id, member_id, timestamp, log) VALUES (?, ?, ?, ?)",
            (guild_id, user_id, timestamp, log_txt),
        )

    # ----------------------------------------------------------------------- #
    # Moderation
    # ----------------------------------------------------------------------- #

    async def log_moderation_action(
        self,
        guild_id: int,
        moderator_id: int,
        target_user_id: int,
        mod_type: str,
        reason: str = "No reason provided",
        metadata: Optional[dict[str, Any]] = None,
    ) -> ModLog:
        metadata = metadata or {}
        mod_type = mod_type.lower()
        timestamp = datetime.now(UTC).isoformat()

        await self.ensure_staff(moderator_id, guild_id)
        await self.ensure_member(target_user_id, guild_id)

        case_id = await self.execute(
            """
            INSERT INTO modlogs
                (guild_id, moderator_id, target_user_id, mod_type, reason, timestamp, metadata)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (guild_id, moderator_id, target_user_id, mod_type, reason, timestamp, json.dumps(metadata)),
        )

        return ModLog(
            id=case_id,  # type: ignore[arg-type]
            guild_id=guild_id,
            moderator_id=moderator_id,
            target_user_id=target_user_id,
            mod_type=mod_type,
            reason=reason,
            timestamp=timestamp,
            metadata=metadata,
        )

    async def fetch_mod_types(
        self,
        guild_id: int | None = None,
        user_id: int | None = None,
    ):
        query = "SELECT DISTINCT mod_type FROM modlogs WHERE 1 = 1"
        params = ()

        if guild_id is not None:
            query += " AND guild_id = ?"
            params += (guild_id,)

        if user_id is not None:
            query += " AND target_user_id = ?"
            params += (user_id,)

        rows = await self.fetch_all(query, params)
        return [row["mod_type"] for row in rows if row["mod_type"] is not None]

    async def log_proof_action(
        self, guild_id: int, case_id: int, proof_reference: int, author: int
    ) -> None:
        await self.ensure_staff(author, guild_id)
        await self.execute(
            """
            INSERT INTO proofs (guild_id, case_id, proof_reference, author)
            VALUES (?, ?, ?, ?)
            """,
            (guild_id, case_id, proof_reference, author),
        )

    async def get_proof_references(self, case_id: int, guild_id: int | None = None) -> list[int]:
        query = "SELECT proof_reference FROM proofs WHERE case_id = ?"
        params: tuple = (case_id,)
        if guild_id is not None:
            query += " AND guild_id = ?"
            params += (guild_id,)

        rows = await self.fetch_all(query + " ORDER BY id ASC", params)
        return [row["proof_reference"] for row in rows]

    async def get_ban_limit_status(
        self, guild_id: int, moderator_id: int, moderator_role_ids: list[int]
    ) -> BanLimitStatus:
        _default = BanLimitStatus(
            exceeded=True,
            max_limit=0,
            recent_ban_count=0,
            remaining_count=0,
            remaining_time=None,
            cooldown_breakdown=None,
        )
        if not moderator_role_ids:
            return _default

        now = datetime.now(UTC)

        try:
            max_limit = self.get_ban_limit(guild_id, moderator_role_ids)
            if max_limit == 0:
                return _default

            bans = await self.fetch_all(
                """
                SELECT timestamp
                FROM modlogs
                WHERE guild_id = ?
                AND deleted = 0
                AND moderator_id = ?
                AND mod_type IN ('ban', 'quarantine')
                AND timestamp >= ?
                ORDER BY timestamp ASC
                """,
                (guild_id, moderator_id, (now - timedelta(hours=24)).isoformat()),
            )

            recent_ban_count = len(bans)
            exceeded = recent_ban_count >= max_limit
            remaining_time: Optional[str] = None
            cooldown_breakdown: Optional[str] = None

            if exceeded:
                lines = []
                for index, row in enumerate(bans, start=1):
                    remaining = parse_dt(row["timestamp"]) + timedelta(hours=24) - now  # type: ignore[operator]
                    if remaining.total_seconds() <= 0:
                        continue
                    hours, minutes = divmod(int(remaining.total_seconds()) // 60, 60)
                    lines.append(f"{index}. Recovery in **{hours}h {minutes}m**")
                    if remaining_time is None:
                        remaining_time = f"You can ban again in {hours}h {minutes}m"

                if lines:
                    cooldown_breakdown = "**Ban's Cooldown State.**\n" + "\n".join(lines)

            return BanLimitStatus(
                exceeded=exceeded,
                max_limit=max_limit,
                recent_ban_count=recent_ban_count,
                remaining_count=max(0, max_limit - recent_ban_count),
                remaining_time=remaining_time,
                cooldown_breakdown=cooldown_breakdown,
            )

        except Exception as exc:
            print("Error in get_ban_limit_status:", exc)
            return _default

    async def fetch_mod_stats(
        self, guild_id: int, moderator_id: int, page_start: int = 0, page_end: int = 0
    ) -> ModStats:
        now = datetime.now(UTC)
        start_today = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
        start_week = (
            (now - timedelta(days=(now.weekday() + 1) % 7))
            .replace(hour=0, minute=0, second=0, microsecond=0)
            .isoformat()
        )
        start_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()

        stats_rows = await self.fetch_all(
            """
            SELECT
                mod_type,
                COUNT(*) AS total,
                COUNT(CASE WHEN timestamp >= ? THEN 1 END) AS today,
                COUNT(CASE WHEN timestamp >= ? THEN 1 END) AS week,
                COUNT(CASE WHEN timestamp >= ? THEN 1 END) AS month
            FROM modlogs
            WHERE guild_id = ?
              AND moderator_id = ?
              AND deleted = 0
              AND LOWER(mod_type) NOT IN ('unban', 'unmute', 'quarantine_release')
            GROUP BY mod_type
            """,
            (start_today, start_week, start_month, guild_id, moderator_id),
        )

        logs: list[ModLog] = []
        if stats_rows and page_end > page_start:
            page_rows = await self.fetch_all(
                """
                SELECT id, guild_id, moderator_id, target_user_id, mod_type,
                       reason, timestamp, deleted, metadata
                FROM modlogs
                WHERE guild_id = ?
                  AND moderator_id = ?
                  AND deleted = 0
                  AND LOWER(mod_type) NOT IN ('unban', 'unmute', 'quarantine_release')
                ORDER BY timestamp DESC
                LIMIT ? OFFSET ?
                """,
                (guild_id, moderator_id, page_end - page_start, page_start),
            )
            logs = [ModLog.from_row(row) for row in page_rows]

        return ModStats(
            logs=logs,
            total_logs=sum(row["total"] for row in stats_rows),
            by_type={
                row["mod_type"].lower(): PeriodCounts(
                    today=row["today"], week=row["week"], month=row["month"], total=row["total"]
                )
                for row in stats_rows
            },
            now=now,
        )

    async def fetch_moderator_analysis(self, guild_id: int, moderator_id: int) -> dict:
        now = datetime.now(UTC)
        today = now.replace(hour=0, minute=0, second=0, microsecond=0)
        week = today - timedelta(days=(today.weekday() + 1) % 7)
        month = today.replace(day=1)
    
        periods = {
            "day": (today, today - timedelta(days=1), 3600),
            "week": (week, week - timedelta(days=7), 86400),
            "month": (month, (month - timedelta(days=1)).replace(day=1), 86400),
        }
    
        def iso(dt):
            return dt.strftime("%Y-%m-%dT%H:%M:%S")
    
        upper = iso(now + timedelta(seconds=1)) 
    
        params = []
        for period, (start, prev_start, step) in periods.items():
            cutoff = min(prev_start + (now - start), start)
            params += [period, "current", iso(start), upper, upper, step]
            params += [period, "previous", iso(prev_start), iso(start), iso(cutoff), step]
    
        values = ",".join(["(?, ?, ?, ?, ?, ?)"] * (2 * len(periods)))
    
        rows = await self.fetch_all(
            f"""
            WITH windows(period, side, lo, hi, cutoff, step) AS (VALUES {values})
            SELECT w.period, w.side,
                LOWER(TRIM(m.mod_type)) AS kind,
                (strftime('%s', m.timestamp) - strftime('%s', w.lo)) / w.step AS bucket,
                COUNT(*) AS cases,
                SUM(m.timestamp < w.cutoff) AS to_date
            FROM windows AS w
            CROSS JOIN modlogs AS m
            ON m.guild_id = ? AND m.moderator_id = ?
            AND m.timestamp >= w.lo AND m.timestamp < w.hi
            WHERE m.deleted IS NOT 1
            AND TRIM(m.mod_type) != ''
            AND LOWER(TRIM(m.mod_type)) NOT IN ('unban', 'unmute', 'quarantine_release')
            GROUP BY 1, 2, 3, 4
            """,
            (*params, guild_id, moderator_id),
        )
    
        result = {}
        for period, (start, prev_start, step) in periods.items():
            if period == "day":
                current_len = previous_len = 24
                labels = [f"{h:02d}:00" for h in range(24)]
            elif period == "week":
                current_len = previous_len = 7
                labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
            else:
                next_month = (start + timedelta(days=32)).replace(day=1)
                current_len = (next_month - start).days
                previous_len = (start - prev_start).days
                labels = [str(d) for d in range(1, max(current_len, previous_len) + 1)]
    
            elapsed = int((now - start).total_seconds()) // step  
            by_type = {}
    
            for row in rows:
                if row["period"] != period:
                    continue
    
                entry = by_type.get(row["kind"])
                if entry is None:
                    entry = by_type[row["kind"]] = {
                        "current_total": 0,
                        "previous_total": 0,       
                        "previous_full_total": 0, 
                        "points": [
                            {
                                "label": label,
                                "current": 0 if i <= elapsed and i < current_len else None,
                                "previous": 0 if i < previous_len else None,
                            }
                            for i, label in enumerate(labels)
                        ],
                    }
    
                side, cases = row["side"], row["cases"]
                entry["points"][row["bucket"]][side] = cases
                if side == "current":
                    entry["current_total"] += cases
                else:
                    entry["previous_total"] += row["to_date"]
                    entry["previous_full_total"] += cases
    
            for entry in by_type.values():
                entry["change_pct"] = (
                    round((entry["current_total"] - entry["previous_total"]) / entry["previous_total"] * 100, 1)
                    if entry["previous_total"] else None
                )
    
            current_total = sum(e["current_total"] for e in by_type.values())
            previous_total = sum(e["previous_total"] for e in by_type.values())
            result[period] = {
                "current_total": current_total,
                "previous_total": previous_total,
                "change_pct": (
                    round((current_total - previous_total) / previous_total * 100, 1)
                    if previous_total else None
                ),
                "by_type": by_type,
            }
    
        return {"now": now.isoformat(), "periods": result}

    async def fetch_mod_logs(
        self,
        guild_id: int | None,
        target_user_id: int | None,
        *,
        moderator_id: int | None = None,
        mod_type: str = "all",
        page: int = 1,
        page_size: int = 3,
    ) -> Page[ModLog]:

        conditions = ["deleted = 0"]
        params: list[Any] = []

        if guild_id is not None:
            conditions.append("guild_id = ?")
            params.append(guild_id)

        if target_user_id is not None:
            conditions.append("target_user_id = ?")
            params.append(target_user_id)

        if moderator_id is not None:
            conditions.append("moderator_id = ?")
            params.append(moderator_id)

        if mod_type.lower() != "all":
            conditions.append("lower(mod_type) = ?")
            params.append(mod_type.lower())

        where_clause = " AND ".join(conditions)

        count_row = await self.fetch_one(
            f"SELECT COUNT(*) AS total FROM modlogs WHERE {where_clause}", tuple(params)
        )
        rows = await self.fetch_all(
            f"""
            SELECT id, guild_id, moderator_id, target_user_id, mod_type,
                   reason, timestamp, deleted, metadata
            FROM modlogs
            WHERE {where_clause}
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            tuple(params) + (page_size, (page - 1) * page_size),
        )

        return Page(
            items=[ModLog.from_row(row) for row in rows],
            page=page,
            page_size=page_size,
            total_count=count_row["total"] if count_row else 0,
        )

    async def fetch_moderation_leaderboard(
        self, guild_id: int, lb_type: str = "total"
    ) -> list[LeaderboardEntry]:
        lb_type = lb_type if lb_type in {"total", "daily", "weekly", "monthly"} else "total"

        rows = await self.fetch_all(
            f"""
            SELECT
                m.moderator_id,
                COUNT(*) AS total,
                COUNT(CASE
                    WHEN datetime(replace(substr(m.timestamp,1,19),'T',' '))
                        >= datetime('now','start of day')
                    THEN 1 END) AS daily,
                COUNT(CASE
                    WHEN datetime(replace(substr(m.timestamp,1,19),'T',' '))
                        >= datetime('now','weekday 0','start of day','-7 days')
                    THEN 1 END) AS weekly,
                COUNT(CASE
                    WHEN datetime(replace(substr(m.timestamp,1,19),'T',' '))
                        >= datetime('now','start of month')
                    THEN 1 END) AS monthly
            FROM modlogs m
            JOIN staffs s
                ON s.staff_id = m.moderator_id
               AND s.guild_id = m.guild_id
            WHERE m.guild_id = ?
              AND m.deleted = 0
              AND s.on_loa = 0
              AND s.retired = 0
              AND LOWER(m.mod_type) NOT IN ('unban', 'unmute', 'quarantine_release')
            GROUP BY m.moderator_id
            ORDER BY {lb_type} DESC
            """,
            (guild_id,),
        )

        return [
            LeaderboardEntry(rank=rank, member_id=row["moderator_id"], count=row[lb_type])
            for rank, row in enumerate(rows, start=1)
        ]

    async def get_case(self, case_id: int, guild_id: int | None = None) -> ModLog | None:
        """Returns the case even if it is soft-deleted; check ``.deleted``."""
        query = """
            SELECT id, guild_id, moderator_id, target_user_id, mod_type,
                   reason, timestamp, deleted, metadata
            FROM modlogs
            WHERE id = ?
        """
        params: tuple = (case_id,)
        if guild_id is not None:
            query += " AND guild_id = ?"
            params += (guild_id,)

        row = await self.fetch_one(query, params)
        return ModLog.from_row(row) if row else None

    async def get_case_latest(
        self, case_type: str, guild_id: int, target_user_id: Optional[int] = None
    ) -> ModLog | None:
        conditions = ["guild_id = ?", "mod_type = ?", "deleted = 0"]
        params: list[Any] = [guild_id, case_type]

        if target_user_id is not None:
            conditions.append("target_user_id = ?")
            params.append(target_user_id)

        row = await self.fetch_one(
            f"""
            SELECT id, guild_id, moderator_id, target_user_id, mod_type,
                   reason, timestamp, deleted, metadata
            FROM modlogs
            WHERE {' AND '.join(conditions)}
            ORDER BY timestamp DESC, id DESC
            LIMIT 1
            """,
            tuple(params),
        )
        return ModLog.from_row(row) if row else None

    async def get_active_quarantine(self, member_id: int, guild_id: int) -> ModLog | None:
        """The member's open quarantine case (not released, not deleted), if any."""
        row = await self.fetch_one(
            """
            SELECT q.id, q.guild_id, q.moderator_id, q.target_user_id, q.mod_type,
                   q.reason, q.timestamp, q.deleted, q.metadata
            FROM modlogs q
            WHERE q.guild_id = ?
              AND q.target_user_id = ?
              AND q.mod_type = 'quarantine'
              AND q.deleted = 0
              AND NOT EXISTS (
                  SELECT 1
                  FROM modlogs r
                  WHERE r.guild_id = q.guild_id
                    AND r.target_user_id = q.target_user_id
                    AND r.mod_type = 'quarantine_release'
                    AND r.id > q.id
                    AND r.deleted = 0
              )
            ORDER BY q.id DESC
            LIMIT 1
            """,
            (guild_id, member_id),
        )
        return ModLog.from_row(row) if row else None

    async def edit_case(
        self, staff_id: int, case_id: int, case_statement: str, absolute: bool
    ) -> Edit[ModLog]:
        before = await self.get_case(case_id)
        if before is None or before.deleted:
            raise LilyError("Case not found.")

        if before.moderator_id != staff_id and not absolute:
            raise LilyError(
                f"This case cannot be modified. Only <@{before.moderator_id}> can modify it."
            )

        await self.execute("UPDATE modlogs SET reason = ? WHERE id = ?", (case_statement, case_id))
        return Edit(before=before, after=replace(before, reason=case_statement))

    async def delete_case(self, case_id: int, guild_id: int) -> ModLog:
        case = await self.get_case(case_id, guild_id)
        if case is None or case.deleted:
            raise LilyError("Case not found.")

        await self.execute(
            "UPDATE modlogs SET deleted = 1 WHERE id = ? AND guild_id = ?", (case_id, guild_id)
        )
        return replace(case, deleted=True)

    async def get_user_case_count(self, user_id: int) -> int:
        row = await self.fetch_one(
            """
            SELECT COUNT(*) AS count
            FROM modlogs
            WHERE target_user_id = ?
            AND deleted = 0
            """,
            (user_id,),
        )
        return row["count"]

    async def case_overview(
        self,
        guild_id: int,
        moderator_id: int | None = None,
        period: str = "7d",
        polarity: dict = {"total_cases": "lower", "unique_targets": "lower", "unique_moderators": "neutral"},
        default_type_polarity: str = "lower",
        type_polarity: dict = {"unban": "neutral", "unmute": "neutral", "note": "neutral"},
        trend_threshold: float = 0.10,
        top_n: int = 10,
    ):
        days = {"7d": 7, "30d": 30, "90d": 90}[period]
        selected = None if moderator_id is None else str(moderator_id)
        who = (guild_id, moderator_id, moderator_id)

        now = datetime.now(timezone.utc)
        now = now.replace(microsecond=now.microsecond // 1000 * 1000)
        midnight = now.replace(hour=0, minute=0, second=0, microsecond=0)
        today = now.date()
        start = midnight - timedelta(days=days - 1)
        shift = timedelta(days=days)

        iso_now = now.isoformat(timespec="milliseconds")
        current_start = start.isoformat(timespec="milliseconds")
        previous_start = (start - shift).isoformat(timespec="milliseconds")
        previous_end = (now - shift).isoformat(timespec="milliseconds")
        history_start = (midnight - timedelta(days=2 * days - 1)).isoformat(timespec="milliseconds")
        windows = {
            "current": (current_start, iso_now),
            "previous": (previous_start, previous_end),
        }

        type_rows = await self.fetch_all(
            """
            SELECT date(timestamp) AS day,
                   COALESCE(NULLIF(LOWER(TRIM(mod_type)), ''), 'unknown') AS mod_type,
                   COUNT(*) AS cases,
                   SUM(strftime('%H:%M:%f', timestamp) < strftime('%H:%M:%f', ?)) AS early_cases
            FROM modlogs
            WHERE guild_id = ? AND deleted IS NOT 1
              AND (? IS NULL OR moderator_id = ?)
              AND timestamp >= ? AND timestamp < ?
            GROUP BY 1, 2
            """,
            (iso_now, *who, history_start, iso_now),
        )

        daily_rows = await self.fetch_all(
            """
            WITH RECURSIVE
            calendar(day_offset, day) AS (
                SELECT 0, date(?)
                UNION ALL
                SELECT day_offset + 1, date(day, '-1 day')
                FROM calendar WHERE day_offset + 1 < ?
            ),
            stats AS (
                SELECT day,
                       COUNT(*) AS cases,
                       SUM(early) AS early_cases,
                       COUNT(DISTINCT target_user_id) AS targets,
                       COUNT(DISTINCT moderator_id) AS moderators,
                       COUNT(DISTINCT CASE WHEN early THEN target_user_id END) AS early_targets,
                       COUNT(DISTINCT CASE WHEN early THEN moderator_id END) AS early_moderators
                FROM (
                    SELECT date(timestamp) AS day, target_user_id, moderator_id,
                           strftime('%H:%M:%f', timestamp) < strftime('%H:%M:%f', ?) AS early
                    FROM modlogs
                    WHERE guild_id = ? AND deleted IS NOT 1
                      AND (? IS NULL OR moderator_id = ?)
                      AND timestamp >= ? AND timestamp < ?
                )
                GROUP BY day
            ),
            series AS (
                SELECT day_offset, day,
                       COALESCE(cases, 0) AS cases,
                       COALESCE(early_cases, 0) AS early_cases,
                       COALESCE(targets, 0) AS targets,
                       COALESCE(moderators, 0) AS moderators,
                       COALESCE(early_targets, 0) AS early_targets,
                       COALESCE(early_moderators, 0) AS early_moderators,
                       SUM(COALESCE(cases, 0)) OVER (
                           ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
                       ) AS week_cases
                FROM calendar LEFT JOIN stats USING (day)
            )
            SELECT c.day AS date,
                   p.day AS previous_date,
                   c.cases AS current,
                   IIF(c.day_offset = 0, p.early_cases, p.cases) AS previous,
                   c.targets AS unique_targets,
                   IIF(c.day_offset = 0, p.early_targets, p.targets) AS previous_unique_targets,
                   c.moderators AS unique_moderators,
                   IIF(c.day_offset = 0, p.early_moderators, p.moderators) AS previous_unique_moderators,
                   IIF(c.day_offset > 0, ROUND(c.week_cases / 7.0, 2), NULL) AS rolling_7d_avg,
                   c.day_offset = 0 AS is_partial
            FROM series AS c
            JOIN series AS p ON p.day_offset = c.day_offset + ?
            WHERE c.day_offset < ?
            ORDER BY c.day
            """,
            (today.isoformat(), 2 * days, iso_now, *who, history_start, iso_now, days, days),
        )

        moderator_rows = await self.fetch_all(
            """
            SELECT moderator_id AS actor_id,
                   SUM(timestamp >= ? AND timestamp < ?) AS current,
                   SUM(timestamp >= ? AND timestamp < ?) AS previous
            FROM modlogs
            WHERE guild_id = ? AND deleted IS NOT 1
              AND timestamp >= ? AND timestamp < ?
            GROUP BY moderator_id
            HAVING current > 0 OR previous > 0
            ORDER BY current DESC, moderator_id
            """,
            (*windows["current"], *windows["previous"], guild_id, previous_start, iso_now),
        )

        targets, unique_targets, actor_ids = {}, {}, {r["actor_id"] for r in moderator_rows}
        for side, window in windows.items():
            rows = await self.fetch_all(
                """
                SELECT target_user_id AS actor_id,
                       COUNT(*) AS cases,
                       COUNT(*) OVER () AS unique_count
                FROM modlogs
                WHERE guild_id = ? AND deleted IS NOT 1
                  AND (? IS NULL OR moderator_id = ?)
                  AND timestamp >= ? AND timestamp < ?
                GROUP BY target_user_id
                ORDER BY cases DESC, actor_id
                LIMIT ?
                """,
                (*who, *window, top_n),
            )
            targets[side] = [{"id": str(r["actor_id"]), "cases": r["cases"]} for r in rows]
            unique_targets[side] = rows[0]["unique_count"] if rows else 0
            actor_ids.update(r["actor_id"] for r in rows)

        overall = await self.fetch_one(
            """
            SELECT COUNT(*) AS total_cases,
                   COUNT(DISTINCT moderator_id) AS unique_moderators,
                   COUNT(DISTINCT target_user_id) AS unique_targets,
                   MIN(timestamp) AS first_case_at,
                   MAX(timestamp) AS last_case_at,
                   SUM(CASE WHEN timestamp IS NULL OR timestamp = '' THEN 1 ELSE 0 END)
                       AS unparseable_timestamps
            FROM modlogs
            WHERE guild_id = ? AND deleted IS NOT 1
              AND (? IS NULL OR moderator_id = ?)
            """,
            who,
        )

        user_rows = await self.fetch_all(
            """
            SELECT ids.value AS user_id, u.username, u.global_name, u.avatar_url
            FROM json_each(?) AS ids
            LEFT JOIN users AS u ON u.user_id = ids.value
            """,
            (json.dumps(list(actor_ids)),),
        )

        type_totals = {"current": {}, "previous": {}}
        by_day = {}
        for row in type_rows:
            day, kind, cases = row["day"], row["mod_type"], row["cases"]
            if day >= start.date().isoformat():
                side = "current"
                by_day.setdefault(day, {})[kind] = cases
            else:
                side = "previous"
                if day == (today - shift).isoformat():
                    cases = row["early_cases"]
            if cases:
                type_totals[side][kind] = type_totals[side].get(kind, 0) + cases

        all_types = sorted(type_totals["current"].keys() | type_totals["previous"].keys())
        daily = [dict(row) for row in daily_rows]
        for point in daily:
            point["is_partial"] = bool(point["is_partial"])
            point["by_type"] = {t: by_day.get(point["date"], {}).get(t, 0) for t in all_types}

        team = [
            {"moderator_id": str(r["actor_id"]), "current": r["current"], "previous": r["previous"]}
            for r in moderator_rows
        ]
        active = [r for r in team if r["current"]]
        top_moderators = [{"id": r["moderator_id"], "cases": r["current"]} for r in active[:top_n]]

        stats = {}
        for side, (lo, hi) in windows.items():
            total = sum(point[side] for point in daily)
            stats[side] = {
                "start": lo,
                "end": hi,
                "total_cases": total,
                "unique_moderators": (
                    sum(1 for r in team if r[side]) if selected is None else int(total > 0)
                ),
                "unique_targets": unique_targets[side],
                "by_type": [
                    {"type": t, "cases": c, "percentage": round(c * 100 / total, 2)}
                    for t, c in sorted(type_totals[side].items(), key=lambda i: (-i[1], i[0]))
                ],
                "top_targets": targets[side],
            }

        metrics = ["total_cases", "unique_targets"]
        if selected is None:
            metrics.append("unique_moderators")
        items = [
            (name, stats["current"][name], stats["previous"][name], polarity[name])
            for name in metrics
        ] + [
            (("type", t), type_totals["current"].get(t, 0), type_totals["previous"].get(t, 0),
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

        evaluation = None
        if selected is not None:
            share = {}
            for side in windows:
                team_total = sum(r[side] for r in team)
                mine = sum(r[side] for r in team if r["moderator_id"] == selected)
                share[side] = round(mine * 100 / team_total, 2) if team_total else None
            ranking = [r["moderator_id"] for r in active]
            evaluation = {
                "id": selected,
                "rank": ranking.index(selected) + 1 if selected in ranking else None,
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

        return {
            "guild_id": str(guild_id),
            "users": {row["user_id"]: dict(row) for row in user_rows},
            "moderator_id": selected,
            "generated_at": iso_now,
            "timezone": "UTC",
            "overall": dict(overall),
            "periods": {period: {
                **stats,
                "comparison": comparison,
                "moderator": evaluation,
                "charts": {
                    "daily": daily,
                    "by_type": stats["current"]["by_type"],
                    "moderators": sorted(
                        team, key=lambda r: (-r["current"], -r["previous"], r["moderator_id"])
                    ),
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
                    "most_targeted_user": next(iter(targets["current"]), None),
                    "average_cases_per_complete_day": round(sum(complete) / n, 2) if n else None,
                    "activity_change": comparison["total_cases"],
                    "peak": {
                        "cases": peak,
                        "dates": [p["date"] for p in daily if peak and p["current"] == peak],
                    },
                    "trend": trend,
                },
            }},
        }

    # ----------------------------------------------------------------------- #
    # Appeals
    # ----------------------------------------------------------------------- #

    async def upsert_appeal_forum(self, guild_id: int, config: str) -> None:
        await self.execute(
            """
            INSERT INTO mod_appeal_forum (guild_id, config)
            VALUES (?, ?)
            ON CONFLICT(guild_id)
            DO UPDATE SET config = excluded.config
            """,
            (guild_id, config),
        )

    async def get_appeal_forum_config(self, guild_id: int) -> list[dict[str, str]]:
        row = await self.fetch_one(
            "SELECT config FROM mod_appeal_forum WHERE guild_id = ?", (guild_id,)
        )
        return json.loads(row["config"]) if row else []

    async def get_appeal(
        self,
        *,
        case_id: int | None = None,
        thread_id: int | None = None,
        member_id: int | None = None,
        pending_only: bool = False,
    ) -> Appeal | None:
        conditions, params = [], []
        if case_id is not None:
            conditions.append("ma.case_id = ?")
            params.append(case_id)
        if thread_id is not None:
            conditions.append("ma.thread_id = ?")
            params.append(thread_id)
        if member_id is not None:
            conditions.append("m.target_user_id = ?")
            params.append(member_id)
        if not conditions:
            raise ValueError("get_appeal needs case_id, thread_id or member_id")
        if pending_only:
            conditions.append("ma.status = 'pending'")

        row = await self.fetch_one(
            f"""
            SELECT ma.case_id, ma.status, ma.thread_id,
                   m.id, m.guild_id, m.moderator_id, m.target_user_id, m.mod_type,
                   m.reason, m.timestamp, m.deleted, m.metadata
            FROM mod_appeal ma
            JOIN modlogs m ON m.id = ma.case_id
            WHERE {' AND '.join(conditions)}
            ORDER BY m.id DESC
            LIMIT 1
            """,
            tuple(params),
        )
        return Appeal.from_row(row) if row else None

    async def get_appeal_count(
        self,
        user_id: Optional[int] = None,
        guild_id: Optional[int] = None,
        status: Optional[Literal["accepted", "rejected", "pending"]] = None,
    ) -> dict[str, int] | int:
        conditions = ["ma.status IN ('accepted', 'rejected', 'pending')"]
        params: list[Any] = []

        if user_id is not None:
            conditions.append("m.target_user_id = ?")
            params.append(user_id)

        if guild_id is not None:
            conditions.append("m.guild_id = ?")
            params.append(guild_id)

        if status is not None:
            conditions.append("ma.status = ?")
            params.append(status)

            row = await self.fetch_one(
                f"""
                SELECT COUNT(*) AS total
                FROM mod_appeal ma
                JOIN modlogs m ON m.id = ma.case_id
                WHERE {" AND ".join(conditions)}
                """,
                tuple(params),
            )
            return row["total"] if row else 0

        rows = await self.fetch_all(
            f"""
            SELECT ma.status, COUNT(*) AS total
            FROM mod_appeal ma
            JOIN modlogs m ON m.id = ma.case_id
            WHERE {" AND ".join(conditions)}
            GROUP BY ma.status
            """,
            tuple(params),
        )

        counts = {"accepted": 0, "rejected": 0, "pending": 0}

        for row in rows:
            counts[row["status"]] = row["total"]

        return counts

    async def create_appeal(self, case_id: int, thread_id: int) -> Appeal:
        await self.execute(
            "INSERT INTO mod_appeal (case_id, status, thread_id) VALUES (?, 'pending', ?)",
            (case_id, thread_id),
        )
        appeal = await self.get_appeal(case_id=case_id)
        assert appeal is not None
        return appeal

    async def set_appeal_status(self, case_id: int, status: str) -> Appeal:
        updated = await self.execute(
            "UPDATE mod_appeal SET status = ? WHERE case_id = ?",
            (status, case_id),
            row_count=True,
        )
        appeal = await self.get_appeal(case_id=case_id) if updated else None
        if appeal is None:
            raise LilyError("Appeal not found.")
        return appeal

    # ----------------------------------------------------------------------- #
    # Tickets
    # ----------------------------------------------------------------------- #

    async def get_ticket_by_id(self, ticket_id: int) -> Ticket | None:
        row = await self.fetch_one(
            """
            SELECT ticket_id, guild_id, opened_user_id, claimer_user_id, submission_json,
                   ticket_type, log_channel_id, message_id, ticket_details_message_id
            FROM tickets
            WHERE ticket_id = ?
            """,
            (ticket_id,),
        )
        return Ticket.from_row(row) if row else None

    async def get_ticket_by_opener(self, opener_id: int, guild_id: int) -> list[Ticket]:
        rows = await self.fetch_all(
            """
            SELECT ticket_id, guild_id, opened_user_id, claimer_user_id, submission_json,
                   ticket_type, log_channel_id, message_id, ticket_details_message_id
            FROM tickets
            WHERE opened_user_id = ? AND guild_id = ?
            """,
            (opener_id, guild_id),
        )
        return [Ticket.from_row(row) for row in rows]

    async def get_ticket_by_opener_page(self, opener_id: int, guild_id: Optional[int] = None):
        ...

    async def get_guild_tickets(self, guild_id: int) -> list[Ticket]:
        rows = await self.fetch_all(
            """
            SELECT ticket_id, guild_id, opened_user_id, claimer_user_id, submission_json,
                   ticket_type, log_channel_id, message_id, ticket_details_message_id
            FROM tickets
            WHERE guild_id = ?
            """,
            (guild_id,),
        )
        return [Ticket.from_row(row) for row in rows]

    async def create_ticket(
        self,
        ticket_id: int,
        guild_id: int,
        opened_user_id: int,
        ticket_type: str,
        log_channel_id: int,
        submission_json: dict,
        message_id: Optional[int] = None,
        ticket_details_message_id: Optional[int] = None,
    ) -> Ticket:
        await self.ensure_member(opened_user_id, guild_id)
        await self.execute(
            """
            INSERT INTO tickets (
                ticket_id, guild_id, opened_user_id, ticket_type,
                log_channel_id, submission_json, message_id, ticket_details_message_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                ticket_id, guild_id, opened_user_id, ticket_type, log_channel_id,
                json.dumps(submission_json), message_id, ticket_details_message_id,
            ),
        )
        return Ticket(
            id=ticket_id,
            guild_id=guild_id,
            opened_user_id=opened_user_id,
            submission=submission_json,
            ticket_type=ticket_type,
            log_channel_id=log_channel_id,
            message_id=message_id,
            ticket_details_message_id=ticket_details_message_id,
        )

    async def delete_ticket(self, ticket_id: int) -> None:
        await self.execute("DELETE FROM tickets WHERE ticket_id = ?", (ticket_id,))

    async def update_ticket_message_id(self, ticket_id: int, message_id: int) -> None:
        await self.execute(
            "UPDATE tickets SET message_id = ? WHERE ticket_id = ?", (message_id, ticket_id)
        )

    async def update_ticket_submission(self, ticket_id: int, submission_json: dict) -> None:
        await self.execute(
            "UPDATE tickets SET submission_json = ? WHERE ticket_id = ?",
            (json.dumps(submission_json), ticket_id),
        )

    async def set_ticket_claimer(self, claimer: int, ticket_id: int, guild_id: int) -> bool:
        """Atomic claim; False if somebody else claimed it first."""
        await self.ensure_member(claimer, guild_id)

        updated = await self.execute(
            "UPDATE tickets SET claimer_user_id = ? WHERE ticket_id = ? AND claimer_user_id IS NULL",
            (claimer, ticket_id),
            row_count=True,
        )
        return updated == 1

    async def reset_ticket_claimer(self, ticket_id: int) -> None:
        await self.execute(
            "UPDATE tickets SET claimer_user_id = NULL WHERE ticket_id = ?", (ticket_id,)
        )

    async def create_ticket_log(
        self,
        guild_id: int,
        opened_user_id: int,
        staff_handled: int | None,
        reason: str | None,
        ticket_type: str,
        transcripts_reference: int | None,
        transcript_channel: int,
    ) -> TicketLog:
        timestamp = datetime.now(UTC).isoformat()

        await self.ensure_member(opened_user_id, guild_id)
        if staff_handled:
            await self.ensure_staff(staff_handled, guild_id)

        log_id = await self.execute(
            """
            INSERT INTO ticket_logs (
                guild_id, opened_user_id, staff_handled, reason,
                ticket_type, timestamp, transcripts_reference, logs_channel_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                guild_id, opened_user_id, staff_handled, reason, ticket_type,
                timestamp, transcripts_reference, transcript_channel,
            ),
        )
        return TicketLog(
            id=log_id,  # type: ignore[arg-type]
            guild_id=guild_id,
            opened_user_id=opened_user_id,
            staff_handled=staff_handled,
            reason=reason,
            ticket_type=ticket_type,
            timestamp=timestamp,
            transcripts_reference=transcripts_reference,
            logs_channel_id=transcript_channel,
        )

    async def get_ticket_log(self, id: int, guild_id: int) -> TicketLog | None:
        row = await self.fetch_one(
            """
            SELECT id, guild_id, opened_user_id, staff_handled, reason, ticket_type,
                   timestamp, transcripts_reference, logs_channel_id
            FROM ticket_logs
            WHERE id = ? AND guild_id = ?
            """,
            (id, guild_id),
        )
        return TicketLog.from_row(row) if row else None

    async def get_ticket_logs(
        self,
        guild_id: int | None,
        *,
        opened_user_id: int | None = None,
        staff_handled: int | None = None,
        ticket_type: str | None = None,
        page: int = 1,
        page_size: int = 5,
    ) -> Page[TicketLog]:
        conditions = []
        params: list[Any] = []

        if guild_id is not None:
            conditions.append("guild_id = ?")
            params.append(guild_id)
        if opened_user_id is not None:
            conditions.append("opened_user_id = ?")
            params.append(opened_user_id)
        if staff_handled is not None:
            conditions.append("staff_handled = ?")
            params.append(staff_handled)
        if ticket_type is not None:
            conditions.append("ticket_type = ?")
            params.append(ticket_type)

        where_clause = " AND ".join(conditions) or "1"

        count_row = await self.fetch_one(
            f"SELECT COUNT(*) AS total FROM ticket_logs WHERE {where_clause}", tuple(params)
        )
        rows = await self.fetch_all(
            f"""
            SELECT id, guild_id, opened_user_id, staff_handled, reason, ticket_type,
                   timestamp, transcripts_reference, logs_channel_id
            FROM ticket_logs
            WHERE {where_clause}
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            tuple(params) + (page_size, (page - 1) * page_size),
        )

        return Page(
            items=[TicketLog.from_row(row) for row in rows],
            page=page,
            page_size=page_size,
            total_count=count_row["total"] if count_row else 0,
        )

    async def get_ticket_types(self, guild_id: int) -> list[str]:
        rows = await self.fetch_all(
            """
            SELECT DISTINCT ticket_type
            FROM ticket_logs
            WHERE guild_id = ? AND ticket_type IS NOT NULL
            """,
            (guild_id,),
        )
        return [row["ticket_type"] for row in rows]

    async def get_ticket_types_by_user(self, user_id: int) -> list[str]:
        rows = await self.fetch_all(
            """
            SELECT DISTINCT ticket_type
            FROM ticket_logs
            WHERE opened_user_id = ? AND ticket_type IS NOT NULL
            """,
            (user_id,),
        )
        return [row["ticket_type"] for row in rows]

    async def ticket_stats(self, guild_id: int, staff_id: int) -> dict[str, int]:
        rows = await self.fetch_all(
            """
            SELECT ticket_type, COUNT(*) AS count
            FROM ticket_logs
            WHERE staff_handled = ? AND guild_id = ?
            GROUP BY ticket_type
            """,
            (staff_id, guild_id),
        )
        return {row["ticket_type"].replace("_", " ").title(): row["count"] for row in rows}

    async def get_opener_ticket_stats(self, user_id: int) -> dict[str, int]:
        rows = await self.fetch_all(
            """
            SELECT ticket_type, COUNT(*) AS count
            FROM ticket_logs
            WHERE opened_user_id = ?
            GROUP BY ticket_type
            """,
            (user_id,),
        )

        stats = {"Total": sum(row["count"] for row in rows)}

        stats.update({
            row["ticket_type"].replace("_", " ").title(): row["count"]
            for row in rows
            if row["ticket_type"] is not None
        })

        return stats

    async def get_tickets_count(
        self,
        user_id: Optional[int] = None,
        guild_id: Optional[int] = None,
    ) -> int:
        conditions = []
        params: list[Any] = []

        if user_id is not None:
            conditions.append("opened_user_id = ?")
            params.append(user_id)

        if guild_id is not None:
            conditions.append("guild_id = ?")
            params.append(guild_id)

        where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

        row = await self.fetch_one(
            f"SELECT COUNT(*) AS total FROM tickets {where_clause}",
            tuple(params),
        )

        return row["total"] if row else 0

    # ----------------------------------------------------------------------- #
    # Staff
    # ----------------------------------------------------------------------- #

    async def ensure_staff(self, staff_id: int, guild_id: int) -> None:
        await self.ensure_member(member_id=staff_id, guild_id=guild_id)
        await self.execute(
            """
            INSERT OR IGNORE INTO staffs (staff_id, guild_id, name, stale)
            VALUES (?, ?, 'Unknown', 1)
            """,
            (staff_id, guild_id),
        )

    # This method returns all servers that the user is currently a staff in
    async def get_user_teams(self, user_id: int) -> list[tuple[int, int | None]]:
        rows = await self.fetch_all(
            """
            SELECT
                s.guild_id,
                (
                    SELECT sr.role_id
                    FROM staff_roles sr
                    JOIN roles r
                        ON r.guild_id = sr.guild_id AND r.role_id = sr.role_id
                    JOIN staff_ranks srk
                        ON srk.guild_id = sr.guild_id AND srk.role_id = sr.role_id
                    WHERE sr.guild_id = s.guild_id
                    AND sr.staff_id = s.staff_id
                    AND r.role_type = 'staff'
                    ORDER BY srk.priority ASC
                    LIMIT 1
                ) AS role_id
            FROM staffs s
            WHERE s.staff_id = ? AND s.retired = 0 AND s.stale = 0
            ORDER BY s.guild_id
            """,
            (user_id,),
        )
        return [(row["guild_id"], row["role_id"]) for row in rows]

    async def get_staff(self, staff_id: int, guild_id: int) -> Staff | None:
        row = await self.fetch_one(
            """
            SELECT s.staff_id, s.guild_id, s.name, s.joined_on, s.on_loa, s.retired, s.stale,
                   s.responsibility, s.staff_id AS user_id,
                   u.username, u.global_name, u.avatar_url, u.avatar_decoration_url, u.banner_url ,u.timezone,
                   m.prefix, a.timestamp, a.display_name, a.reason
            FROM staffs s
            LEFT JOIN users u ON u.user_id = s.staff_id
            LEFT JOIN members m ON m.member_id = s.staff_id AND m.guild_id = s.guild_id
            LEFT JOIN afk a ON a.member_id = s.staff_id AND a.guild_id = s.guild_id
            WHERE s.staff_id = ? AND s.guild_id = ?
            """,
            (staff_id, guild_id),
        )
        if row is None:
            return None

        guild = GuildObject(id=guild_id, prefix=self.get_prefix(guild_id))
        afk = AFK.from_row(row) if row["timestamp"] is not None else None
        return Staff.from_row(row, guild, afk)

    async def get_staffs(self, staff_ids: set[int], guild_id: int) -> dict[int, Staff]:
        if not staff_ids:
            return {}

        rows = await self.fetch_all(
            """
            SELECT s.staff_id, s.guild_id, s.name, s.joined_on, s.on_loa, s.retired, s.stale,
                s.responsibility, s.staff_id AS user_id,
                u.username, u.global_name, u.avatar_url, u.avatar_decoration_url,
                u.banner_url, u.timezone,
                m.prefix, a.timestamp, a.display_name, a.reason
            FROM staffs s
            LEFT JOIN users u ON u.user_id = s.staff_id
            LEFT JOIN members m ON m.member_id = s.staff_id AND m.guild_id = s.guild_id
            LEFT JOIN afk a ON a.member_id = s.staff_id AND a.guild_id = s.guild_id
            WHERE s.guild_id = ?
            AND s.staff_id IN (SELECT value FROM json_each(?))
            """,
            (guild_id, json.dumps(list(staff_ids))),
        )

        guild = GuildObject(id=guild_id, prefix=self.get_prefix(guild_id))

        return {
            row["staff_id"]: Staff.from_row(
                row,
                guild,
                AFK.from_row(row) if row["timestamp"] is not None else None,
            )
            for row in rows
        }

    async def get_staff_profile(self, staff_id: int, guild_id: int) -> StaffProfile | None:
        row = await self.fetch_one(
            """
            SELECT
                s.staff_id, s.guild_id, s.name, s.joined_on, s.on_loa, s.retired, s.stale,
                s.responsibility,
                s.staff_id AS user_id,
                u.username, u.global_name, u.avatar_url, u.avatar_decoration_url, u.timezone,u.banner_url,
                m.prefix, a.timestamp, a.display_name, a.reason,
                GROUP_CONCAT(DISTINCT sr.role_id) AS role_ids,
                (
                    SELECT COUNT(*) FROM strikes k
                    WHERE k.guild_id = s.guild_id AND k.issued_to_id = s.staff_id
                ) AS strikes_count
            FROM staffs s
            LEFT JOIN staff_roles sr
                ON sr.staff_id = s.staff_id AND sr.guild_id = s.guild_id
            LEFT JOIN users u ON u.user_id = s.staff_id
            LEFT JOIN members m ON m.member_id = s.staff_id AND m.guild_id = s.guild_id
            LEFT JOIN afk a ON a.member_id = s.staff_id AND a.guild_id = s.guild_id
            WHERE s.staff_id = ? AND s.guild_id = ?
            GROUP BY s.staff_id, s.guild_id
            """,
            (staff_id, guild_id),
        )
        if row is None:
            return None

        guild = GuildObject(id=guild_id, prefix=self.get_prefix(guild_id))
        afk = AFK.from_row(row) if row["timestamp"] is not None else None
        return StaffProfile.from_row(row, guild, afk)

    async def fetch_all_staffs(self, guild_id: int) -> StaffOverview:
        count_rows = await self.fetch_all(
            """
            SELECT
                r.role_type,
                COUNT(DISTINCT CASE WHEN s.retired = 0 THEN s.staff_id END) AS total_staffs,
                COUNT(DISTINCT CASE WHEN s.retired = 0 AND s.on_loa = 1 THEN s.staff_id END) AS loa_staffs,
                COUNT(DISTINCT CASE WHEN s.retired = 0 AND s.on_loa = 0 THEN s.staff_id END) AS active_staffs
            FROM staff_ranks srk
            JOIN roles r
                ON r.guild_id = srk.guild_id AND r.role_id = srk.role_id
            LEFT JOIN staff_roles sr
                ON sr.guild_id = srk.guild_id AND sr.role_id = srk.role_id
            LEFT JOIN staffs s
                ON s.guild_id = sr.guild_id AND s.staff_id = sr.staff_id
            WHERE srk.guild_id = ?
            GROUP BY r.role_type
            """,
            (guild_id,),
        )

        rows = await self.fetch_all(
            """
            SELECT
                srk.priority, srk.guild_id, r.role_id, r.role_type,
                s.staff_id, s.name, s.joined_on, s.on_loa, s.retired, s.stale, s.responsibility,
                s.staff_id AS user_id,
                u.username, u.global_name, u.avatar_url, u.avatar_decoration_url, u.timezone,u.banner_url,
                m.prefix, a.timestamp, a.display_name, a.reason
            FROM staff_ranks srk
            JOIN roles r
                ON r.guild_id = srk.guild_id AND r.role_id = srk.role_id
            LEFT JOIN staff_roles sr
                ON sr.guild_id = srk.guild_id AND sr.role_id = srk.role_id
            LEFT JOIN staffs s
                ON s.guild_id = sr.guild_id AND s.staff_id = sr.staff_id AND s.retired = 0
            LEFT JOIN users u ON u.user_id = s.staff_id
            LEFT JOIN members m ON m.member_id = s.staff_id AND m.guild_id = s.guild_id
            LEFT JOIN afk a ON a.member_id = s.staff_id AND a.guild_id = s.guild_id
            WHERE srk.guild_id = ?
            ORDER BY srk.priority, s.name
            """,
            (guild_id,),
        )

        guild = GuildObject(id=guild_id, prefix=self.get_prefix(guild_id))
        groups: dict[int, RoleStaffGroup] = {}
        for row in rows:
            group = groups.setdefault(
                row["role_id"],
                RoleStaffGroup(
                    role_id=row["role_id"], role_type=row["role_type"], priority=row["priority"]
                ),
            )
            if row["staff_id"] is not None:
                afk = AFK.from_row(row) if row["timestamp"] is not None else None
                group.staff.append(StaffProfile.from_row(row, guild, afk))

        return StaffOverview(
            counts={row["role_type"]: StaffCounts.from_row(row) for row in count_rows},
            roles=list(groups.values()),
        )

    async def fetch_staff_summary(self, guild_id: int) -> StaffCounts:
        row = await self.fetch_one(
            """
            SELECT
                COUNT(DISTINCT CASE WHEN s.retired = 0 THEN s.staff_id END) AS total_staffs,
                COUNT(DISTINCT CASE WHEN s.retired = 0 AND s.on_loa = 1 THEN s.staff_id END) AS loa_staffs,
                COUNT(DISTINCT CASE WHEN s.retired = 0 AND s.on_loa = 0 THEN s.staff_id END) AS active_staffs
            FROM staff_ranks srk
            JOIN roles r
                ON r.guild_id = srk.guild_id AND r.role_id = srk.role_id
            LEFT JOIN staff_roles sr
                ON sr.guild_id = srk.guild_id AND sr.role_id = srk.role_id
            LEFT JOIN staffs s
                ON s.guild_id = sr.guild_id AND s.staff_id = sr.staff_id
            WHERE srk.guild_id = ?
            """,
            (guild_id,),
        )
        return StaffCounts.from_row(row) if row else StaffCounts()

    async def fetch_staffs_from_rank(
        self, guild_id: int, role_id: int, page_size: int = 5, page: int = 1
    ) -> Page[StaffProfile]:
        count_row = await self.fetch_one(
            """
            SELECT COUNT(*) AS total
            FROM staff_roles sr
            JOIN staffs s ON s.staff_id = sr.staff_id AND s.guild_id = sr.guild_id
            WHERE sr.guild_id = ? AND sr.role_id = ? AND s.retired = 0
            """,
            (guild_id, role_id),
        )
        rows = await self.fetch_all(
            """
            SELECT s.staff_id, s.guild_id, s.name, s.joined_on, s.on_loa, s.retired, s.stale,
                   s.responsibility, s.staff_id AS user_id,
                   u.username, u.global_name, u.avatar_url, u.avatar_decoration_url, u.timezone, u.banner_url,
                   m.prefix, a.timestamp, a.display_name, a.reason
            FROM staff_roles sr
            JOIN staffs s ON s.staff_id = sr.staff_id AND s.guild_id = sr.guild_id
            LEFT JOIN users u ON u.user_id = s.staff_id
            LEFT JOIN members m ON m.member_id = s.staff_id AND m.guild_id = s.guild_id
            LEFT JOIN afk a ON a.member_id = s.staff_id AND a.guild_id = s.guild_id
            WHERE sr.guild_id = ? AND sr.role_id = ? AND s.retired = 0
            ORDER BY s.name
            LIMIT ? OFFSET ?
            """,
            (guild_id, role_id, page_size, (page - 1) * page_size),
        )

        guild = GuildObject(id=guild_id, prefix=self.get_prefix(guild_id))
        return Page(
            items=[
                StaffProfile.from_row(
                    row, guild, AFK.from_row(row) if row["timestamp"] is not None else None
                )
                for row in rows
            ],
            page=page,
            page_size=page_size,
            total_count=count_row["total"] if count_row else 0,
        )

    async def fetch_loa_staffs(self, guild_id: int, role_type: str) -> list[Staff]:
        rows = await self.fetch_all(
            """
            SELECT DISTINCT s.staff_id, s.guild_id, s.name, s.joined_on, s.on_loa, s.retired,
                            s.stale, s.responsibility, s.staff_id AS user_id,
                            u.username, u.global_name, u.avatar_url, u.avatar_decoration_url, u.timezone, u.banner_url,
                            m.prefix, a.timestamp, a.display_name, a.reason
            FROM staffs s
            LEFT JOIN users u ON u.user_id = s.staff_id
            LEFT JOIN members m ON m.member_id = s.staff_id AND m.guild_id = s.guild_id
            LEFT JOIN afk a ON a.member_id = s.staff_id AND a.guild_id = s.guild_id
            JOIN staff_roles sr ON s.staff_id = sr.staff_id AND s.guild_id = sr.guild_id
            JOIN roles r        ON sr.role_id = r.role_id   AND sr.guild_id = r.guild_id
            WHERE s.on_loa = 1 AND s.guild_id = ? AND r.role_type = ?
            """,
            (guild_id, role_type),
        )
        guild = GuildObject(id=guild_id, prefix=self.get_prefix(guild_id))
        return [
            Staff.from_row(row, guild, AFK.from_row(row) if row["timestamp"] is not None else None)
            for row in rows
        ]

    async def assert_staff_role_permission(
        self, staff_id: int, updated_by: int, guild_id: int
    ) -> int:
        target_rows = await self.fetch_all(
            """
            SELECT srk.priority
            FROM staff_roles sr
            JOIN roles r
                ON sr.role_id = r.role_id AND sr.guild_id = r.guild_id
            LEFT JOIN staff_ranks srk
                ON srk.role_id = r.role_id AND srk.guild_id = r.guild_id
            WHERE sr.staff_id = ? AND sr.guild_id = ? AND r.role_type IN ('staff', 'higher_staff')
            """,
            (staff_id, guild_id),
        )
        if not target_rows:
            raise LilyError(f"Target user <@{staff_id}> has no assigned staff roles.")

        target_priorities = [r["priority"] for r in target_rows if r["priority"] is not None]
        if not target_priorities:
            raise LilyError(
                f"Target user <@{staff_id}> has staff roles, but none of them have a rank configured."
            )

        updater_row = await self.fetch_one(
            """
            SELECT srk.priority
            FROM staff_roles sr
            JOIN roles r
                ON sr.role_id = r.role_id AND sr.guild_id = r.guild_id
            JOIN staff_ranks srk
                ON srk.role_id = r.role_id AND srk.guild_id = r.guild_id
            WHERE sr.staff_id = ? AND sr.guild_id = ? AND r.role_type IN ('staff', 'higher_staff')
            ORDER BY srk.priority ASC
            LIMIT 1
            """,
            (updated_by, guild_id),
        )
        if not updater_row:
            raise LilyError(f"Updater <@{updated_by}> has no ranked staff roles.")

        if min(target_priorities) <= updater_row["priority"]:
            raise LilyError(
                "You cannot perform this action on a staff member with an equal or higher rank."
            )
        return updater_row["priority"]

    async def add_staff(
        self,
        staff_id: int,
        guild_id: int,
        name: str,
        avatar_url: str,
        role_id: int | None = None,
    ) -> StaffRoleChanges:
        await self.ensure_member(staff_id, guild_id)
        existing = await self.get_staff(staff_id, guild_id)

        if role_id is not None and role_id not in await self.get_staff_ranks(guild_id):
            raise LilyError("The given role is not a valid staff rank.")
        if existing and not (existing.retired or existing.stale):
            raise LilyError("Staff entry already exists")

        today = datetime.now().strftime("%d/%m/%Y")
        await self.execute(
            "UPDATE users SET avatar_url = ? WHERE user_id = ?", (avatar_url, staff_id)
        )

        if existing:
            await self.execute(
                """
                UPDATE staffs
                SET retired = 0, stale = 0, name = ?, joined_on = ?
                WHERE staff_id = ? AND guild_id = ?
                """,
                (name, today, staff_id, guild_id),
            )
        else:
            await self.execute(
                """
                INSERT INTO staffs (
                    staff_id, name, guild_id, on_loa, retired, stale,
                    responsibility, joined_on
                )
                VALUES (?, ?, ?, 0, 0, 0, 'None', ?)
                """,
                (staff_id, name, guild_id, today),
            )

        initial_role = role_id
        if initial_role is None:
            lowest = await self.fetch_one(
                """
                SELECT r.role_id
                FROM roles r
                JOIN staff_ranks srk
                    ON srk.guild_id = r.guild_id AND srk.role_id = r.role_id
                WHERE r.guild_id = ? AND r.role_type = 'staff'
                ORDER BY srk.priority DESC
                LIMIT 1
                """,
                (guild_id,),
            )
            initial_role = lowest["role_id"] if lowest else None

        roles_to_add = set(await self.get_role_of_type(guild_id, "staff_base"))
        if initial_role is not None:
            await self.execute(
                "INSERT OR IGNORE INTO staff_roles (staff_id, guild_id, role_id) VALUES (?, ?, ?)",
                (staff_id, guild_id, initial_role),
            )
            roles_to_add.add(initial_role)

        staff = await self.get_staff(staff_id, guild_id)
        assert staff is not None
        return StaffRoleChanges(staff=staff, roles_to_add=list(roles_to_add))

    async def remove_staff(self, staff_id: int, guild_id: int) -> StaffRoleChanges:
        staff = await self.get_staff(staff_id, guild_id)
        if staff is None:
            raise LilyError("Staff not found")
        if staff.retired:
            raise LilyError("Staff is already retired")

        await self.execute(
            "UPDATE staffs SET retired = 1 WHERE staff_id = ? AND guild_id = ?",
            (staff_id, guild_id),
        )

        role_rows = await self.fetch_all(
            "SELECT role_id FROM staff_roles WHERE staff_id = ? AND guild_id = ?",
            (staff_id, guild_id),
        )
        roles_to_remove = {r["role_id"] for r in role_rows}
        roles_to_remove.update(await self.get_role_of_type(guild_id, "staff_base"))

        await self.execute(
            "DELETE FROM staff_roles WHERE staff_id = ? AND guild_id = ?", (staff_id, guild_id)
        )
        return StaffRoleChanges(
            staff=replace(staff, retired=True), roles_to_remove=list(roles_to_remove)
        )

    async def edit_staff(
        self,
        staff_id: int,
        guild_id: int,
        name: Optional[str],
        joined_on: Optional[str],
        timezone: Optional[str],
        responsibility: Optional[str],
    ) -> Edit[StaffProfile]:
        before = await self.get_staff_profile(staff_id, guild_id)
        if before is None:
            raise LilyError(f"No staff found with ID {staff_id}")

        fields = {
            k: v
            for k, v in {"name": name, "joined_on": joined_on, "responsibility": responsibility}.items()
            if v is not None
        }
        if not fields and not timezone:
            raise LilyError("No fields provided to update")

        if fields:
            await self.execute(
                f"""
                UPDATE staffs
                SET {", ".join(f"{k} = ?" for k in fields)}
                WHERE staff_id = ? AND guild_id = ?
                """,
                (*fields.values(), staff_id, guild_id),
            )

        if timezone:
            await self.ensure_member(staff_id, guild_id)
            await self.execute(
                "UPDATE users SET timezone = ? WHERE user_id = ?", (timezone, staff_id),
            )

        after = await self.get_staff_profile(staff_id, guild_id)
        assert after is not None
        return Edit(before=before, after=after)

    async def update_staff(
        self,
        guild_id: int,
        staff_id: int,
        update_type: str,
        reason: str,
        updated_by: int,
        elevated: bool = False,
        rank_id: int | None = None,
    ) -> RankUpdate:
        if staff_id == updated_by and not elevated:
            raise LilyError("You cannot update yourself.")
        if update_type not in ("promotion", "demotion"):
            raise LilyError("Invalid update_type.")
        promotion = update_type == "promotion"

        current = await self.fetch_one(
            """
            SELECT sr.role_id, srk.priority
            FROM staff_roles sr
            JOIN roles r
                ON sr.role_id = r.role_id AND sr.guild_id = r.guild_id
            JOIN staff_ranks srk
                ON srk.role_id = r.role_id AND srk.guild_id = r.guild_id
            WHERE sr.staff_id = ? AND sr.guild_id = ? AND r.role_type = 'staff'
            ORDER BY srk.priority ASC
            LIMIT 1
            """,
            (staff_id, guild_id),
        )
        if not current:
            raise LilyError("No ranked staff role assigned.")

        updater_priority = (
            None
            if elevated
            else await self.assert_staff_role_permission(staff_id, updated_by, guild_id)
        )

        if rank_id is not None:
            target = await self.fetch_one(
                """
                SELECT r.role_id, srk.priority
                FROM roles r
                JOIN staff_ranks srk
                    ON srk.role_id = r.role_id AND srk.guild_id = r.guild_id
                WHERE r.guild_id = ? AND r.role_type = 'staff' AND r.role_id = ?
                LIMIT 1
                """,
                (guild_id, rank_id),
            )
            if not target:
                raise LilyError("The given role is not a valid staff rank.")
            if promotion and target["priority"] >= current["priority"]:
                raise LilyError("That rank is not higher than the staff member's current rank.")
            if not promotion and target["priority"] <= current["priority"]:
                raise LilyError("That rank is not lower than the staff member's current rank.")
        else:
            operator, order = ("<", "DESC") if promotion else (">", "ASC")
            target = await self.fetch_one(
                f"""
                SELECT r.role_id, srk.priority
                FROM roles r
                JOIN staff_ranks srk
                    ON srk.role_id = r.role_id AND srk.guild_id = r.guild_id
                WHERE r.guild_id = ? AND r.role_type = 'staff' AND srk.priority {operator} ?
                ORDER BY srk.priority {order}
                LIMIT 1
                """,
                (guild_id, current["priority"]),
            )
            if not target:
                raise LilyError(f"Already at {'highest' if promotion else 'lowest'} role.")

        if updater_priority is not None and target["priority"] < updater_priority:
            raise LilyError("You cannot update someone beyond your own role priority.")
        if target["role_id"] == current["role_id"]:
            raise LilyError("Staff already holds that rank.")

        await self.execute(
            """
            UPDATE staff_roles
            SET role_id = ?
            WHERE staff_id = ? AND guild_id = ? AND role_id = ?
            """,
            (target["role_id"], staff_id, guild_id, current["role_id"]),
        )
        update_id = await self.execute(
            """
            INSERT INTO rank_updates (
                guild_id, staff_id, updated_by, old_role_id, new_role_id, update_type, reason
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (guild_id, staff_id, updated_by, current["role_id"], target["role_id"], update_type, reason),
        )

        row = await self.fetch_one(
            """
            SELECT id, guild_id, staff_id, updated_by, update_type,
                   old_role_id, new_role_id, reason, timestamp
            FROM rank_updates
            WHERE id = ?
            """,
            (update_id,),
        )
        return RankUpdate.from_row(row)

    async def get_rank_updates(
        self,
        guild_id: int,
        *,
        staff_id: int | None = None,
        updated_by: int | None = None,
        update_type: str | None = None,
        old_role_id: int | None = None,
        new_role_id: int | None = None,
        after: datetime | None = None,
        before: datetime | None = None,
        page: int = 1,
        page_size: int = 5,
    ) -> Page[RankUpdate]:
        conditions = ["guild_id = ?"]
        params: list[Any] = [guild_id]

        for column, value in (
            ("staff_id", staff_id),
            ("updated_by", updated_by),
            ("update_type", update_type),
            ("old_role_id", old_role_id),
            ("new_role_id", new_role_id),
        ):
            if value is not None:
                conditions.append(f"{column} = ?")
                params.append(value)

        if after is not None:
            conditions.append("timestamp >= ?")
            params.append(after.strftime("%Y-%m-%d %H:%M:%S"))
        if before is not None:
            conditions.append("timestamp < ?")
            params.append(before.strftime("%Y-%m-%d %H:%M:%S"))

        where_clause = " AND ".join(conditions)

        count_row = await self.fetch_one(
            f"SELECT COUNT(*) AS total FROM rank_updates WHERE {where_clause}", tuple(params)
        )
        rows = await self.fetch_all(
            f"""
            SELECT id, guild_id, staff_id, updated_by, update_type,
                   old_role_id, new_role_id, reason, timestamp
            FROM rank_updates
            WHERE {where_clause}
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            tuple(params) + (page_size, (page - 1) * page_size),
        )

        return Page(
            items=[RankUpdate.from_row(row) for row in rows],
            page=page,
            page_size=page_size,
            total_count=count_row["total"] if count_row else 0,
        )

    # ----------------------------------------------------------------------- #
    # Strikes
    # ----------------------------------------------------------------------- #

    async def strike_staff(
        self,
        staff_id: int,
        guild_id: int,
        issued_by: int,
        reason: str,
        type: str,
        expiry_date: str,
    ) -> Strike:
        """``expiry_date`` is ``"none"`` or ``"<days>d"`` (e.g. ``"30d"``)."""
        await self.ensure_staff(issued_by, guild_id)
        await self.ensure_staff(staff_id, guild_id)
        await self.assert_staff_role_permission(staff_id, issued_by, guild_id)

        now = datetime.now(UTC)
        expires_on = (
            None
            if expiry_date == "none"
            else (now + timedelta(days=int(expiry_date[:-1]))).isoformat()
        )

        strike_id = await self.execute(
            """
            INSERT INTO strikes (issued_by_id, issued_to_id, reason, date, guild_id, type, expiry_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (issued_by, staff_id, reason, now.isoformat(), guild_id, type, expires_on),
        )
        return Strike(
            id=strike_id,  # type: ignore[arg-type]
            guild_id=guild_id,
            issued_by_id=issued_by,
            issued_to_id=staff_id,
            reason=reason,
            date=now.isoformat(),
            expiry_date=expires_on,
            type=type,
        )

    async def get_strike(self, strike_id: int, guild_id: int) -> Strike | None:
        row = await self.fetch_one(
            """
            SELECT strike_id, guild_id, issued_by_id, issued_to_id, reason, date, expiry_date, type
            FROM strikes
            WHERE strike_id = ? AND guild_id = ?
            """,
            (strike_id, guild_id),
        )
        return Strike.from_row(row) if row else None

    async def remove_strike(self, strike_id: int, guild_id: int) -> Strike:
        strike = await self.get_strike(strike_id, guild_id)
        if strike is None:
            raise LilyError(f"No strike with ID `{strike_id}` found")

        await self.execute(
            "DELETE FROM strikes WHERE strike_id = ? AND guild_id = ?", (strike_id, guild_id)
        )
        return strike

    async def edit_strike(
        self, strike_id: int, guild_id: int, staff_id: int, new_reason: str
    ) -> Edit[Strike]:
        before = await self.get_strike(strike_id, guild_id)
        if before is None:
            raise LilyError(f"No strike with ID `{strike_id}` found")
        if before.issued_by_id != staff_id:
            raise LilyError("Only the staff who issued the strike can edit it.")

        await self.execute(
            "UPDATE strikes SET reason = ? WHERE strike_id = ? AND guild_id = ?",
            (new_reason, strike_id, guild_id),
        )
        return Edit(before=before, after=replace(before, reason=new_reason))

    async def get_strike_types(self, guild_id: int) -> list[str]:
        rows = await self.fetch_all(
            "SELECT DISTINCT type FROM strikes WHERE type IS NOT NULL AND guild_id = ?",
            (guild_id,),
        )
        return [row[0] for row in rows]

    async def fetch_staff_strikes(
        self, 
        staff_id: int, 
        guild_id: int, 
        *, 
        page: int = 1, 
        page_size: int = 3
    ) -> Page[Strike]:
        count_row = await self.fetch_one(
            "SELECT COUNT(*) AS total FROM strikes WHERE issued_to_id = ? AND guild_id = ?",
            (staff_id, guild_id),
        )
        rows = await self.fetch_all(
            """
            SELECT strike_id, guild_id, issued_by_id, issued_to_id, reason, date, expiry_date, type
            FROM strikes
            WHERE issued_to_id = ? AND guild_id = ?
            ORDER BY strike_id DESC
            LIMIT ? OFFSET ?
            """,
            (staff_id, guild_id, page_size, (page - 1) * page_size),
        )

        return Page(
            items=[Strike.from_row(row) for row in rows],
            page=page,
            page_size=page_size,
            total_count=count_row["total"] if count_row else 0,
        )

    # ----------------------------------------------------------------------- #
    # LOA
    # ----------------------------------------------------------------------- #

    async def add_loa(
        self, guild_id: int, staff_id: int, reason: str, loa_issued_by: int
    ) -> StaffRoleChanges:
        if not staff_id:
            raise LilyError("Missing staff_id")
        if staff_id == loa_issued_by:
            raise LilyError("You cannot assign LOA to yourself")

        staff = await self.get_staff(staff_id, guild_id)
        if staff is None:
            raise LilyError("Staff not found")
        if staff.on_loa:
            raise LilyError("Staff is already on LOA")

        await self.assert_staff_role_permission(staff_id, loa_issued_by, guild_id)

        await self.execute(
            "UPDATE staffs SET on_loa = 1 WHERE staff_id = ? AND guild_id = ?",
            (staff_id, guild_id),
        )

        started_on = datetime.now(UTC).isoformat()
        leave_id = await self.execute(
            """
            INSERT INTO leaves (staff_id, reason, issued_by, guild_id, started_on)
            VALUES (?, ?, ?, ?, ?)
            """,
            (staff_id, reason, loa_issued_by, guild_id, started_on),
        )

        role_rows = await self.fetch_all(
            "SELECT role_id FROM staff_roles WHERE staff_id = ? AND guild_id = ?",
            (staff_id, guild_id),
        )
        roles_to_remove = [r["role_id"] for r in role_rows]
        roles_to_remove += await self.get_role_of_type(guild_id, "staff_base")

        return StaffRoleChanges(
            staff=replace(staff, on_loa=True),
            roles_to_add=await self.get_role_of_type(guild_id, "staff_loa"),
            roles_to_remove=roles_to_remove,
            leave=Leave(
                id=leave_id,  # type: ignore[arg-type]
                guild_id=guild_id,
                staff_id=staff_id,
                issued_by=loa_issued_by,
                reason=reason,
                started_on=started_on,
            ),
        )

    async def remove_loa(self, staff_id: int, guild_id: int) -> StaffRoleChanges:
        if not staff_id:
            raise LilyError("Missing staff_id")

        staff = await self.get_staff(staff_id, guild_id)
        if staff is None:
            raise LilyError("Staff not found")
        if not staff.on_loa:
            raise LilyError("Staff is not on LOA")

        await self.execute(
            "UPDATE staffs SET on_loa = 0 WHERE staff_id = ? AND guild_id = ?",
            (staff_id, guild_id),
        )

        leave_row = await self.fetch_one(
            """
            SELECT leave_id, guild_id, staff_id, issued_by, reason, days, started_on, ended_on
            FROM leaves
            WHERE staff_id = ? AND guild_id = ?
            ORDER BY leave_id DESC
            LIMIT 1
            """,
            (staff_id, guild_id),
        )
        leave = Leave.from_row(leave_row) if leave_row else None
        if leave:
            ended_on = datetime.now(UTC).isoformat()
            await self.execute(
                "UPDATE leaves SET ended_on = ? WHERE leave_id = ?", (ended_on, leave.id)
            )
            leave = replace(leave, ended_on=ended_on)

        role_rows = await self.fetch_all(
            "SELECT role_id FROM staff_roles WHERE staff_id = ? AND guild_id = ?",
            (staff_id, guild_id),
        )
        roles_to_add = [r["role_id"] for r in role_rows]
        roles_to_add += await self.get_role_of_type(guild_id, "staff_base")

        return StaffRoleChanges(
            staff=replace(staff, on_loa=False),
            roles_to_add=roles_to_add,
            roles_to_remove=await self.get_role_of_type(guild_id, "staff_loa"),
            leave=leave,
        )

    async def loa_list(self, staff_id: int, guild_id: int) -> list[Leave]:
        rows = await self.fetch_all(
            """
            SELECT leave_id, guild_id, staff_id, issued_by, reason, days, started_on, ended_on
            FROM leaves
            WHERE staff_id = ? AND guild_id = ?
            ORDER BY leave_id DESC
            """,
            (staff_id, guild_id),
        )
        return [Leave.from_row(row) for row in rows]

    async def delete_loa(self, leave_id: int) -> None:
        await self.execute("DELETE FROM leaves WHERE leave_id = ?", (leave_id,))

    async def add_loa_pending(
        self, staff_id: int, guild_id: int, message_id: int, reason: str, days: str
    ) -> None:
        await self.ensure_staff(staff_id, guild_id)
        await self.execute(
            """
            INSERT INTO leaves_pending (staff_id, guild_id, message_id, reason, days)
            VALUES (?, ?, ?, ?, ?)
            """,
            (staff_id, guild_id, message_id, reason, days),
        )

    async def get_loa_pending(self, staff_id: int, guild_id: int) -> PendingLeave | None:
        row = await self.fetch_one(
            """
            SELECT lp.id, lp.staff_id, lp.guild_id, lp.message_id, lp.reason, lp.days,
                   u.avatar_url, u.avatar_decoration_url, u.banner_url FROM leaves_pending lp LEFT JOIN users u ON u.user_id = lp.staff_id
            WHERE lp.staff_id = ? AND lp.guild_id = ?
            LIMIT 1
            """,
            (staff_id, guild_id),
        )
        return PendingLeave.from_row(row) if row else None

    async def fetch_all_loa_pending(self) -> list[PendingLeave]:
        rows = await self.fetch_all(
            """
            SELECT lp.id, lp.staff_id, lp.guild_id, lp.message_id, lp.reason, lp.days,
                   u.avatar_url, u.banner_url, u.avatar_decoration_url FROM leaves_pending lp LEFT JOIN users u ON u.user_id = lp.staff_id
            """
        )
        return [PendingLeave.from_row(row) for row in rows]

    async def delete_loa_pending(self, staff_id: int, guild_id: int) -> None:
        await self.execute(
            "DELETE FROM leaves_pending WHERE staff_id = ? AND guild_id = ?",
            (staff_id, guild_id),
        )

    # ----------------------------------------------------------------------- #
    # Quotas
    # ----------------------------------------------------------------------- #

    async def add_staff_quota(
        self, 
        guild_id: int, 
        role_id: int, 
        min_msg: int, 
        min_ms: int, 
        check_by: Literal["1d", "7d", "30d"] | None
    ) -> StaffQuota:
        if check_by not in ("1d", "7d", "30d", None):
            raise LilyError("Invalid parameter type passed (check_by)")

        await self.configure_role(guild_id, role_id=role_id, overwrite=False)

        quota_id = await self.execute(
            """
            INSERT INTO staff_quota (role_id, guild_id, min_msg, min_ms, check_by)
            VALUES (?, ?, ?, ?, ?)
            """,
            (role_id, guild_id, min_msg, min_ms, check_by),
        )
        return StaffQuota(
            id=quota_id,  # type: ignore[arg-type]
            guild_id=guild_id,
            role_id=role_id,
            min_msg=min_msg,
            min_ms=min_ms,
            check_by=check_by,
            active=True
        )

    async def get_quotas(
        self,
        guild_id: int | None = None,
        *,
        quota_id: int | None = None,
        role_id: int | None = None,
        check_by: str | None = None,
    ) -> list[StaffQuota]:
        """All quotas matching the given filters (no filter = every quota in every guild)."""
        conditions, params = [], []
        for column, value in (
            ("guild_id", guild_id),
            ("quota_id", quota_id),
            ("role_id", role_id),
            ("check_by", check_by),
        ):
            if value is not None:
                conditions.append(f"{column} = ?")
                params.append(value)

        rows = await self.fetch_all(
            f"""
            SELECT quota_id, guild_id, role_id, min_msg, min_ms,
                   on_quota_passed, on_quota_failed, check_by, active
            FROM staff_quota
            {'WHERE ' + ' AND '.join(conditions) if conditions else ''}
            ORDER BY quota_id
            """,
            tuple(params),
        )
        return [StaffQuota.from_row(row) for row in rows]

    async def remove_staff_quota(self, guild_id: int, quota_id: int) -> StaffQuota:
        quotas = await self.get_quotas(guild_id, quota_id=quota_id)
        if not quotas:
            raise LilyError(f"No quota found with id {quota_id} for this guild")

        await self.execute(
            "DELETE FROM staff_quota WHERE quota_id = ? AND guild_id = ?", (quota_id, guild_id)
        )
        return quotas[0]

    async def edit_staff_quota(
        self,
        guild_id: int,
        quota_id: int,
        *,
        min_msg: int | None = None,
        min_ms: int | None = None,
        check_by: str | None = None,
        on_quota_passed: str | None = None,
        on_quota_failed: str | None = None,
    ) -> None:
        if check_by is not None and check_by not in ("1d", "7d", "30d"):
            raise LilyError("Invalid parameter type passed (check_by)")

        updates, params = [], []

        for column, value in (
            ("min_msg", min_msg),
            ("min_ms", min_ms),
            ("check_by", check_by),
            ("on_quota_passed", on_quota_passed),
            ("on_quota_failed", on_quota_failed),
        ):
            if value is not None:
                updates.append(f"{column} = ?")
                params.append(value)

        if not updates:
            return

        params.extend((quota_id, guild_id))

        await self.execute(
            f"""
            UPDATE staff_quota
            SET {", ".join(updates)}
            WHERE quota_id = ? AND guild_id = ?
            """,
            tuple(params),
            row_count=True
        )

    async def evaluate_quotas(
        self, guild_id: int, *, staff_id: int | None = None, quota_id: int | None = None
    ) -> list[QuotaResult]:
        conditions = ["q.guild_id = ?", "s.retired = 0"]
        params: list[Any] = [guild_id]

        if staff_id is not None:
            staff = await self.get_staff(staff_id, guild_id)
            if staff is None or staff.retired:
                raise LilyError("This user is not an active staff member.")
            conditions.append("s.staff_id = ?")
            params.append(staff_id)
        else:
            conditions.append("s.on_loa = 0")

        if quota_id is not None:
            conditions.append("q.quota_id = ?")
            params.append(quota_id)

        conditions.append("q.active = 1")

        rows = await self.fetch_all(
            f"""
            SELECT
                s.staff_id, s.guild_id, s.name, s.joined_on, s.on_loa, s.retired, s.stale,
                s.responsibility, s.staff_id AS user_id,
                u.username, u.global_name, u.avatar_url, u.avatar_decoration_url, u.timezone, u.banner_url,
                m.prefix, a.timestamp, a.display_name, a.reason,
                q.quota_id, q.role_id, q.min_msg, q.min_ms,
                q.on_quota_passed, q.on_quota_failed, q.check_by,q.active,
                COALESCE(msg.daily_messages, 0)   AS daily_messages,
                COALESCE(msg.weekly_messages, 0)  AS weekly_messages,
                COALESCE(msg.monthly_messages, 0) AS monthly_messages
            FROM staff_quota q
            JOIN staff_roles sr
                ON sr.guild_id = q.guild_id AND sr.role_id = q.role_id
            JOIN staffs s
                ON s.guild_id = sr.guild_id AND s.staff_id = sr.staff_id
            LEFT JOIN users u ON u.user_id = s.staff_id
            LEFT JOIN members m ON m.member_id = s.staff_id AND m.guild_id = s.guild_id
            LEFT JOIN afk a ON a.member_id = s.staff_id AND a.guild_id = s.guild_id
            LEFT JOIN messages msg
                ON msg.guild_id = s.guild_id AND msg.member_id = s.staff_id
            WHERE {' AND '.join(conditions)}
            ORDER BY s.staff_id, q.quota_id
            """,
            tuple(params),
        )

        message_columns = {"1d": "daily_messages", "7d": "weekly_messages", "30d": "monthly_messages"}
        mod_stats: dict[int, ModStats] = {}
        results: list[QuotaResult] = []

        guild = GuildObject(id=guild_id, prefix=self.get_prefix(guild_id))
        for row in rows:
            quota = StaffQuota.from_row(row)
            afk = AFK.from_row(row) if row["timestamp"] is not None else None
            staff = Staff.from_row(row, guild, afk)

            period = (quota.check_by or "7d").strip().lower()
            if period not in message_columns:
                period = "7d"

            if staff.member.id not in mod_stats:
                mod_stats[staff.member.id] = await self.fetch_mod_stats(guild_id, staff.member.id)

            results.append(
                QuotaResult(
                    quota=quota,
                    staff=staff,
                    period=period,  # type: ignore[arg-type]
                    messages=int(row[message_columns[period]]),
                    mod_stats=mod_stats[staff.member.id].count(period),  # type: ignore[arg-type]
                )
            )

        return results

    async def create_quota_history(
        self,
        quota_id: int,
        staff_id: int,
        guild_id: int,
        status: Literal["pass", "fail"],
        timestamp: str,
    ) -> StaffQuotaHistory:
        if status not in ("pass", "fail"):
            raise ValueError("status must be either 'pass' or 'fail'")

        history_id = await self.execute(
            """
            INSERT INTO staff_quota_history (quota_id, staff_id, guild_id, status, timestamp)
            VALUES (?, ?, ?, ?, ?)
            """,
            (quota_id, staff_id, guild_id, status, timestamp),
        )
        return StaffQuotaHistory(
            id=history_id,  # type: ignore[arg-type]
            quota_id=quota_id,
            staff_id=staff_id,
            guild_id=guild_id,
            status=status,
            timestamp=timestamp,
        )

    async def get_staff_quota_history(
        self,
        staff_id: int,
        guild_id: int,
        limit: int = 10,
        *,
        quota_id: int | None = None,
        include_quota: bool = False,
    ) -> list[StaffQuotaHistory]:
        if limit < 1:
            raise ValueError("limit must be >= 1")

        conditions = ["h.guild_id = ?", "h.staff_id = ?"]
        params: list[Any] = [guild_id, staff_id]

        if quota_id is not None:
            conditions.append("h.quota_id = ?")
            params.append(quota_id)

        quota_columns = join = ""
        if include_quota:
            quota_columns = """,
                q.quota_id        AS q_quota_id,
                q.guild_id        AS q_guild_id,
                q.role_id         AS q_role_id,
                q.active          AS q_active,
                q.min_msg         AS q_min_msg,
                q.min_ms          AS q_min_ms,
                q.on_quota_passed AS q_on_quota_passed,
                q.on_quota_failed AS q_on_quota_failed,
                q.check_by        AS q_check_by"""
            join = """
            LEFT JOIN staff_quota q
                ON q.quota_id = h.quota_id AND q.guild_id = h.guild_id"""

        rows = await self.fetch_all(
            f"""
            SELECT h.id, h.quota_id, h.staff_id, h.guild_id, h.status, h.timestamp
                {quota_columns}
            FROM staff_quota_history h{join}
            WHERE {' AND '.join(conditions)}
            ORDER BY h.id DESC
            LIMIT ?
            """,
            (*params, limit),
        )

        history: list[StaffQuotaHistory] = []
        for row in rows:
            entry = StaffQuotaHistory.from_row(row)
            if include_quota and row["q_quota_id"] is not None:
                entry = replace(
                    entry,
                    quota=StaffQuota(
                        id=row["q_quota_id"],
                        guild_id=row["q_guild_id"],
                        role_id=row["q_role_id"],
                        active=row["q_active"],
                        min_msg=row["q_min_msg"],
                        min_ms=row["q_min_ms"],
                        on_quota_passed=row["q_on_quota_passed"],
                        on_quota_failed=row["q_on_quota_failed"],
                        check_by=row["q_check_by"],
                    ),
                )
            history.append(entry)
        return history

    # ----------------------------------------------------------------------- #
    # Messages / XP / leaderboard
    # ----------------------------------------------------------------------- #

    async def set_xp_boost(self, guild_id: int, role_id: int, multiplier: float) -> None:
        await self.execute(
            """
            INSERT INTO xp_boosts (guild_id, role_id, multiplier)
            VALUES (?, ?, ?)
            ON CONFLICT(guild_id, role_id) DO UPDATE SET multiplier = excluded.multiplier
            """,
            (guild_id, role_id, multiplier),
        )

    async def remove_xp_boost(self, guild_id: int, role_id: int) -> None:
        await self.execute(
            "DELETE FROM xp_boosts WHERE guild_id = ? AND role_id = ?", (guild_id, role_id)
        )

    async def fetch_boosted_roles(self, guild_id: int) -> dict[int, float]:
        rows = await self.fetch_all(
            "SELECT role_id, multiplier FROM xp_boosts WHERE guild_id = ?", (guild_id,)
        )
        return {row["role_id"]: row["multiplier"] for row in rows}

    def get_xp_multiplier(
        self, member_role_ids: set[int], boosted_roles: dict[int, float]
    ) -> float:
        return max(
            (mult for role_id, mult in boosted_roles.items() if role_id in member_role_ids),
            default=1.0,
        )

    async def update_user(
        self,
        member_id: int,
        guild_id: int,
        name: str | None = None,
        display_name: str | None = None,
        avatar_url: str | None = None,
        avatar_decoration_url: str | None = None,
        banner_url: str | None = None
    ) -> None:
        await self.execute(
            """
            INSERT INTO users (
                user_id,
                username,
                global_name,
                avatar_url,
                avatar_decoration_url,
                banner_url
            )
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                username = COALESCE(excluded.username, users.username),
                global_name = COALESCE(excluded.global_name, users.global_name),
                avatar_url = COALESCE(excluded.avatar_url, users.avatar_url),
                avatar_decoration_url = COALESCE(excluded.avatar_decoration_url, users.avatar_decoration_url),
                banner_url = COALESCE(excluded.banner_url, users.banner_url)
            """,
            (
                member_id,
                name,
                display_name,
                avatar_url,
                avatar_decoration_url,
                banner_url
            ),
        )

        await self.execute(
            """
            INSERT INTO members (member_id, guild_id, name) VALUES (?, ?, ?)
            ON CONFLICT(member_id, guild_id) DO UPDATE SET name = COALESCE(excluded.name, name)
            """,
            (member_id, guild_id, name),
        )

    async def update_message(
        self,
        staff_id: int,
        guild_id: int,
        member_role_ids: set[int],
        boosted_roles: dict[int, float]
    ) -> LevelUp | None:
        await self.ensure_member(staff_id, guild_id)
        xp_gain = round(1 * self.get_xp_multiplier(member_role_ids, boosted_roles))

        row = await self.fetch_one(
            """
            INSERT INTO messages (
                member_id, guild_id,
                daily_messages, weekly_messages, monthly_messages, total_messages, total_xp
            )
            VALUES (?, ?, 1, 1, 1, 1, ?)
            ON CONFLICT(member_id, guild_id) DO UPDATE SET
                daily_messages   = daily_messages   + 1,
                weekly_messages  = weekly_messages  + 1,
                monthly_messages = monthly_messages + 1,
                total_messages   = total_messages   + 1,
                total_xp         = total_xp         + excluded.total_xp
            RETURNING total_xp
            """,
            (staff_id, guild_id, xp_gain),
        )

        new_total_xp = row["total_xp"]
        old_level = level_from_messages(new_total_xp - xp_gain)
        new_level = level_from_messages(new_total_xp)

        if new_level > old_level:
            return LevelUp(
                old_level=old_level,
                new_level=new_level,
                progress=dict(get_level_progress(new_total_xp)),
            )
        return None

    async def reset_messages(self, type: Literal["daily", "weekly", "monthly"]) -> None:
        if type not in ("daily", "weekly", "monthly"):
            raise ValueError("type must be 'daily', 'weekly' or 'monthly'")
        await self.execute(f"UPDATE messages SET {type}_messages = 0")

    async def get_messages(self, guild_id: int, member_id: int) -> MessageCount:
        row = await self.fetch_one(
            """
            SELECT daily_messages, weekly_messages, monthly_messages, total_messages, total_xp
            FROM messages
            WHERE guild_id = ? AND member_id = ?
            """,
            (guild_id, member_id),
        )
        return MessageCount.from_row(row) if row else MessageCount()

    async def leaderboard(
        self,
        guild_id: int,
        leaderboard_type: int,
        target: int,
        page: int = 1,
        per_page: int = 10,
    ) -> Leaderboard:
        """``leaderboard_type``: 0 daily, 1 weekly, 2 monthly, 3 total."""
        column = {0: "daily_messages", 1: "weekly_messages", 2: "monthly_messages", 3: "total_messages"}.get(
            leaderboard_type
        )
        if column is None:
            raise LilyError("Invalid leaderboard type")

        page = max(1, page)
        offset = (page - 1) * per_page

        total_row = await self.fetch_one(
            "SELECT COUNT(*) AS count FROM messages WHERE guild_id = ?", (guild_id,)
        )
        rows = await self.fetch_all(
            f"""
            SELECT m.member_id, m.name, u.avatar_url, u.banner_url, u.avatar_decoration_url,msg.{column} AS messages
            FROM messages msg
            INNER JOIN members m
                ON m.member_id = msg.member_id AND m.guild_id = msg.guild_id
            LEFT JOIN users u ON u.user_id = msg.member_id
            WHERE msg.guild_id = ?
            ORDER BY msg.{column} DESC
            LIMIT ? OFFSET ?
            """,
            (guild_id, per_page, offset),
        )
        target_row = await self.fetch_one(
            f"""
            SELECT member_id, name, avatar_url, messages, rank FROM (
                SELECT
                    m.member_id, m.name, u.avatar_url, msg.{column} AS messages,
                    ROW_NUMBER() OVER (ORDER BY msg.{column} DESC) AS rank
                FROM messages msg
                INNER JOIN members m
                    ON m.member_id = msg.member_id AND m.guild_id = msg.guild_id
            LEFT JOIN users u ON u.user_id = msg.member_id
                WHERE msg.guild_id = ?
            ) ranked
            WHERE member_id = ?
            """,
            (guild_id, target),
        )

        return Leaderboard(
            type=column.removesuffix("_messages"),
            page=Page(
                items=[
                    LeaderboardEntry(
                        rank=rank,
                        member_id=row["member_id"],
                        count=row["messages"],
                        name=row["name"],
                        avatar_url=row["avatar_url"],
                    )
                    for rank, row in enumerate(rows, start=offset + 1)
                ],
                page=page,
                page_size=per_page,
                total_count=total_row["count"] if total_row else 0,
            ),
            target=(
                LeaderboardEntry(
                    rank=target_row["rank"],
                    member_id=target_row["member_id"],
                    count=target_row["messages"],
                    name=target_row["name"],
                    avatar_url=target_row["avatar_url"],
                )
                if target_row
                else None
            ),
        )

    # ----------------------------------------------------------------------- #
    # Custom role mapping
    # ----------------------------------------------------------------------- #

    async def get_role_mapping(self, member_id: int, guild_id: int) -> list[int]:
        rows = await self.fetch_all(
            "SELECT role_id FROM roles_customize WHERE member_id = ? AND guild_id = ?",
            (member_id, guild_id),
        )
        return [row["role_id"] for row in rows]

    async def add_role_mapping(self, member_id: int, guild_id: int, role_id: int) -> None:
        await self.execute(
            """
            INSERT INTO roles_customize (member_id, guild_id, role_id)
            VALUES (?, ?, ?)
            ON CONFLICT(member_id, guild_id, role_id) DO NOTHING
            """,
            (member_id, guild_id, role_id),
        )

    async def remove_role_mapping(self, member_id: int, guild_id: int, role_id: int) -> None:
        await self.execute(
            "DELETE FROM roles_customize WHERE member_id = ? AND guild_id = ? AND role_id = ?",
            (member_id, guild_id, role_id),
        )

    # ----------------------------------------------------------------------- #
    # Analytics
    # ----------------------------------------------------------------------- #

    async def get_staffs_timezone_coverage(self, guild_id: int) -> dict[str, int]:
        rows = await self.fetch_all(
            """
            SELECT u.timezone, COUNT(*) AS count
            FROM staffs s
            JOIN users u ON u.user_id = s.staff_id
            WHERE u.timezone IS NOT NULL AND s.guild_id = ? AND s.retired = 0
            GROUP BY u.timezone
            """,
            (guild_id,),
        )
        return {row["timezone"]: row["count"] for row in rows}

    # ----------------------------------------------------------------------- #
    # Moderation acronyms
    # ----------------------------------------------------------------------- #

    async def get_moderation_acronyms(self, member_id: int, guild_id: int) -> dict[str, str]:
        row = await self.fetch_one(
            "SELECT acronyms FROM acronyms WHERE member_id = ? AND guild_id = ?",
            (member_id, guild_id),
        )
        return json.loads(row[0] or "{}") if row else {}

    async def set_moderation_acronym(
        self, member_id: int, guild_id: int, key: str, value: str
    ) -> dict[str, str]:
        """Add or update an acronym. Returns the member's full mapping."""
        data = await self.get_moderation_acronyms(member_id, guild_id)
        data[key.lower().strip()] = value

        await self.execute(
            """
            INSERT INTO acronyms (member_id, guild_id, acronyms)
            VALUES (?, ?, ?)
            ON CONFLICT(member_id, guild_id)
            DO UPDATE SET acronyms = excluded.acronyms
            """,
            (member_id, guild_id, json.dumps(data)),
        )
        return data

    async def remove_moderation_acronym(
        self, member_id: int, guild_id: int, key: str
    ) -> dict[str, str]:
        """Returns the member's remaining mapping."""
        data = await self.get_moderation_acronyms(member_id, guild_id)
        if data.pop(key.lower().strip(), None) is None:
            raise LilyError(f"No acronym named `{key}` found")

        await self.execute(
            "UPDATE acronyms SET acronyms = ? WHERE member_id = ? AND guild_id = ?",
            (json.dumps(data), member_id, guild_id),
        )
        return data

    # ----------------------------------------------------------------------- #
    # Tags
    # ----------------------------------------------------------------------- #

    async def add_tag(self, name: str, content: str, created_by: int) -> Tag:
        name = name.strip().lower()
        created = await self.execute(
            "INSERT INTO tags (name, content, created_by) VALUES (?, ?, ?) "
            "ON CONFLICT(name) DO NOTHING",
            (name, content, created_by),
            row_count=True,
        )
        if not created:
            raise LilyError(f"Tag `{name}` already exists")
        return Tag(name=name, content=content, created_by=created_by)

    async def get_tag(self, name: str) -> Tag | None:
        row = await self.fetch_one(
            "SELECT name, content, created_by FROM tags WHERE name = ?",
            (name.strip().lower(),),
        )
        return Tag.from_row(row) if row else None

    async def update_tag(self, name: str, content: str) -> Edit[Tag]:
        before = await self.get_tag(name)
        if before is None:
            raise LilyError(f"Tag `{name.strip().lower()}` not found")

        await self.execute("UPDATE tags SET content = ? WHERE name = ?", (content, before.name))
        return Edit(before=before, after=replace(before, content=content))

    async def delete_tag(self, name: str) -> Tag:
        tag = await self.get_tag(name)
        if tag is None:
            raise LilyError(f"Tag `{name.strip().lower()}` not found")

        await self.execute("DELETE FROM tags WHERE name = ?", (tag.name,))
        return tag

    async def search_tags(
        self, query: str, limit: int = 5, score_cutoff: int = 60
    ) -> list[str]:
        rows = await self.fetch_all("SELECT name FROM tags")
        matches = process.extract(
            query.strip().lower(),
            [r["name"] for r in rows],
            scorer=fuzz.WRatio,
            limit=limit,
            score_cutoff=score_cutoff,
        )
        return [name for name, _score, _idx in matches]



    async def block_user(
        self,
        guild_id: int,
        member_id: int,
        blocked_by: int,
        reason: str,
        type: str,
    ) -> bool:
        rowcount = await self.execute(
            "INSERT INTO blocked_users (guild_id, member_id, blocked_by, reason, type) "
            "VALUES (?, ?, ?, ?, ?) "
            "ON CONFLICT (guild_id, member_id, type) DO NOTHING",
            (guild_id, member_id, blocked_by, reason, type),
            row_count=True,
        )
        if rowcount is None:
            raise RuntimeError("execute() returned no rowcount despite row_count=True")
        return rowcount > 0

    async def get_block_status(
        self,
        guild_id: int,
        member_id: int,
        type: str,
    ) -> BlockedUser:
        row = await self.fetch_one(
            """
            SELECT blocked_by, reason, blocked_at
            FROM blocked_users
            WHERE guild_id = ? AND member_id = ? AND type = ?
            """,
            (guild_id, member_id, type),
        )

        if row is None:
            return BlockedUser(blocked=False)

        return BlockedUser(
            blocked=True,
            blocked_by=row[0],
            reason=row[1],
            blocked_at=row[2],
        )