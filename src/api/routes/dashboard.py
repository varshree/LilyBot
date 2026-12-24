from fastapi import APIRouter, Depends, Query
from datetime import datetime, timedelta, timezone
from ..dependencies import current_user, GuildPermissions, LilyBot
from ..types.dashboard import ActivityItem, Overview, OverviewStats, Server, Team
from ..types.nav import NavSection, NavItem, NavLeaf, NavNode

import discord

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


USER_NAVIGATION = [
    NavSection(title="Me", items=[
        NavItem(id="overview", label="Overview", icon="layout-dashboard", path="/dashboard"),
        NavItem(id="settings", label="Settings", icon="settings", path="/dashboard/settings"),
    ]),

    NavSection(title="Activity", items=[
        NavItem(id="cases", label="My Cases", icon="shield-alert", path="/dashboard/cases"),
        NavItem(id="tickets", label="My Tickets", icon="ticket", path="/dashboard/tickets"),
        NavItem(id="applications", label="Applications", icon="clipboard-list", path="/dashboard/applications")
    ]),

    NavSection(title="Account", items=[
        NavItem(id="privacy", label="Privacy & Data", icon="lock", path="/dashboard/privacy"),
    ]),
]

GUILD_NAVIGATION = [
    NavSection(title="Management", items=[
            NavItem(id="staff", label="Staff", icon="users", children=[
                NavLeaf(id="quota", label="Quota", icon="target",
                        path="/dashboard/staff/quota", permission="quota.manage"),
                NavLeaf(id="applications", label="Applications", icon="file-text",
                        path="/dashboard/staff/applications", permission="applications.manage"),
            ]),
        ]),
]

@router.get("/me", response_model=list[NavSection], dependencies=[Depends(current_user)])
async def my_dashboard():
    return USER_NAVIGATION

@router.get("/guilds/{guild_id}", response_model=list[NavSection])
async def guild_dashboard(permissions: GuildPermissions):
    return filter_navigation(GUILD_NAVIGATION, permissions)

@router.get("/me/overview")
async def overview(bot: LilyBot, user=Depends(current_user)) -> Overview:
    user_id = int(user["id"])
    _user = await bot.get_db.get_user(user_id)
    servers = []

    now = datetime.now(timezone.utc)

    def ago(**delta: float) -> datetime:
        return now - timedelta(**delta)

    activity = [
        ActivityItem(id="application-1", type="application", title="Staff application submitted",
                     server_name="Lily Development Server", created_at=ago(hours=3)),
    ]

    for guild_id in user.get("guild_ids", []):
        guild = bot.get_guild(int(guild_id))
        if guild is None:  
            continue

        member = guild.get_member(user_id)
        if member is None:  
            try:
                member = await guild.fetch_member(user_id)
            except discord.HTTPException:
                continue

        if not member.guild_permissions.manage_guild:
            continue

        servers.append(Server(
            id=str(guild.id),
            name=guild.name,
            icon_url=guild.icon.with_size(512).url if guild.icon else None,
            member_count=guild.member_count or 0,
            prefix="?",
        ))

    cases = await bot.get_db.get_user_case_count(user_id)
    tickets_opened = await bot.get_db.get_opener_ticket_stats(user_id)
    tickets_currently_open = await bot.get_db.get_tickets_count(user_id=user_id)
    appeals_open = await bot.get_db.get_appeal_count(
        user_id=user_id,
        status="pending"
    )
    applications_taken = await bot.get_db.app_management_db.get_applications_count(
        user_id=user_id,
        in_progress=False
    )
    applications_pending = await bot.get_db.app_management_db.get_applications_count(
            user_id=user_id,
            in_progress=True
        )
    assert isinstance(appeals_open, int)

    user_teams: list[Team] = []
    for guild_id, role_id in await bot.get_db.get_user_teams(user_id):
        guild = bot.get_guild(guild_id)
        if guild is None:
            continue
        role = guild.get_role(role_id) if role_id else None
        user_teams.append(Team(
            id=str(guild.id),
            server=Server(
                id=str(guild.id),
                name=guild.name,
                icon_url=guild.icon.with_size(512).url if guild.icon else None,
                member_count=guild.member_count or 0,
                prefix=bot.get_db.get_prefix(guild.id),
            ),
            role=role.name if role else None,
            icon_url=role.icon.url if role and role.icon else None,
        ))

    return Overview(
        timezone=_user.timezone if _user else None,
        prefix="?",
        stats=OverviewStats(
            cases=cases,
            tickets_opened=tickets_opened.get("Total", 0),
            applications_taken=applications_taken,
            appeals_open=appeals_open,
            tickets_open=tickets_currently_open,
            applications_pending=applications_pending,
        ),
        servers=servers,
        teams=user_teams,
        notifications=[],
        activity=[],
    )

@router.get("/me/cases")
async def get_cases(
    bot: LilyBot,
    user=Depends(current_user),
    page: int = Query(1, ge=1),
    guild_id: int | None = None,
    case_type: str | None = None,
):
    cases = await bot.get_db.fetch_mod_logs(
        guild_id=guild_id,
        target_user_id=int(user["id"]),
        mod_type=case_type or "all",
        page=page,
        page_size=10,
    )

    return {
        "cases": [
            {
                "id": case.id,
                "guild": (
                    {
                        "id": str(guild.id),
                        "name": guild.name,
                        "icon_url": guild.icon.with_size(512).url if guild.icon else None,
                    }
                    if (guild := bot.get_guild(case.guild_id))
                    else {
                        "id": str(case.guild_id),
                        "name": "Unknown Server",
                        "icon_url": None,
                    }
                ),
                "case_type": case.mod_type,
                "reason": case.reason,
                "timestamp": case.timestamp,
                "created_at": case.created_at.isoformat() if case.created_at else None,
            }
            for case in cases.items
        ],
        "pagination": {
            "page": cases.page,
            "page_size": cases.page_size,
            "total_count": cases.total_count,
            "max_page": cases.max_page,
            "has_prev": cases.has_prev,
            "has_next": cases.has_next,
        },
    }

CASE_TYPES = (
    "warn", "mute", "unmute", "quarantine",
    "quarantine_release", "ban", "unban",
)

@router.get("/me/cases/stats")
async def get_case_stats(bot: LilyBot, user=Depends(current_user)):
    by_type = {}
    for case_type in CASE_TYPES:
        result = await bot.get_db.fetch_mod_logs(
            guild_id=None,
            target_user_id=int(user["id"]),
            mod_type=case_type,
            page=1,
            page_size=1,
        )
        by_type[case_type] = result.total_count

    return {"total": sum(by_type.values()), "by_type": by_type}

TICKET_TYPES: list[str] = ["Support", "Report", "Appeal"]

@router.get("/me/tickets/types")
async def get_ticket_types(bot: LilyBot, user=Depends(current_user)):
    ticket_types = await bot.get_db.get_ticket_types_by_user(int(user["id"]))
    return {"types": ticket_types}


@router.get("/me/tickets/stats")
async def get_ticket_stats(bot: LilyBot, user=Depends(current_user)):
    stats = await bot.get_db.get_opener_ticket_stats(int(user["id"]))
    total = stats.pop("Total")
    return {"total": total, "by_type": stats}


@router.get("/me/tickets/{ticket_id}")
async def get_ticket(ticket_id: str, bot: LilyBot, user=Depends(current_user)):
    return {
        "id": ticket_id,
        "guild": {"id": "0", "name": "Mock Server", "icon_url": None},
        "ticket_type": "Support",
        "reason": "Mock reason",
        "timestamp": 1767225600,
    }

@router.get("/me/tickets")
async def get_tickets(
    bot: LilyBot,
    user=Depends(current_user),
    page: int = Query(1, ge=1),
    guild_id: int | None = None,
    ticket_type: str | None = None,
):
    tickets = await bot.get_db.get_ticket_logs(
        guild_id,
        opened_user_id=int(user["id"]),
        ticket_type=None if ticket_type in (None, "all") else ticket_type,
        page=page,
        page_size=10,
    )

    return {
        "tickets": [
            {
                "id": str(ticket.id),
                "guild": (
                    {
                        "id": str(guild.id),
                        "name": guild.name,
                        "icon_url": guild.icon.with_size(512).url if guild.icon else None,
                    }
                    if (guild := bot.get_guild(ticket.guild_id))
                    else {
                        "id": str(ticket.guild_id),
                        "name": "Unknown Server",
                        "icon_url": None,
                    }
                ),
                "ticket_type": ticket.ticket_type,
                "reason": ticket.reason,
                "timestamp": ticket.timestamp,
            }
            for ticket in tickets.items
        ],
        "pagination": {
            "page": tickets.page,
            "page_size": tickets.page_size,
            "total_count": tickets.total_count,
            "max_page": tickets.max_page,
            "has_prev": tickets.has_prev,
            "has_next": tickets.has_next,
        },
    }


def filter_navigation(navigation: list[NavSection], permissions: set[str]) -> list[NavSection]:
    def allowed(node: NavNode) -> bool:
        return node.permission is None or node.permission in permissions

    sections = []
    for section in navigation:
        items = []
        for item in filter(allowed, section.items):
            children = [child for child in item.children if allowed(child)]
            if item.children and not children:
                continue
            items.append(item.model_copy(update={"children": children}))
        if items:
            sections.append(NavSection(title=section.title, items=items))
    return sections