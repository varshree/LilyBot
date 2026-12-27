from ..types.nav import NavSection, NavItem, NavLeaf, Permission
from ..types.permissions import (
    ADMIN,
    MANAGE_GUILD,
    APPEALS,
    RANKS,
    FORMS,
    PANELS,
    LEVELING,
    CUSTOM_ROLES,
    perm,
    any_perm,
)


USER_NAVIGATION = [
    NavSection(title="Me", items=[
        NavItem(
            id="overview",
            label="Overview",
            icon="layout-dashboard",
            path="/dashboard",
        ),
        NavItem(
            id="settings",
            label="Settings",
            icon="settings",
            path="/dashboard/settings",
        ),
    ]),

    NavSection(title="Activity", items=[
        NavItem(
            id="cases",
            label="My Cases",
            icon="shield-alert",
            path="/dashboard/cases",
        ),
        NavItem(
            id="tickets",
            label="My Tickets",
            icon="ticket",
            path="/dashboard/tickets",
        ),
        NavItem(
            id="applications",
            label="Applications",
            icon="clipboard-list",
            path="/dashboard/applications",
        ),
    ]),

    NavSection(title="Account", items=[
        NavItem(
            id="privacy",
            label="Privacy & Data",
            icon="lock",
            path="/dashboard/privacy",
        ),
    ]),
]


def page(
    id: str,
    label: str,
    icon: str,
    path: str,
    permissions: Permission,
) -> NavLeaf:
    return NavLeaf(
        id=id,
        label=label,
        icon=icon,
        path=path,
        permissions=permissions,
    )


def link(
    id: str,
    label: str,
    icon: str,
    path: str,
    permissions: Permission,
) -> NavItem:
    return NavItem(
        id=id,
        label=label,
        icon=icon,
        path=path,
        permissions=permissions,
    )


def feature(
    id: str,
    label: str,
    icon: str,
    path: str,
    extra: list[NavLeaf] | None = None,
    main: str = "Overview",
    *,
    permissions: Permission,
    config: Permission = ADMIN,
) -> NavItem:
    return NavItem(
        id=id,
        label=label,
        icon=icon,
        children=[
            page(
                id=f"{id}_overview",
                label=main,
                icon="layout-dashboard",
                path=path,
                permissions=permissions,
            ),
            *(extra or []),
            page(
                id=f"{id}_config",
                label="Configuration",
                icon="settings",
                path=f"{path}/configuration",
                permissions=config,
            ),
        ],
    )


GUILD_NAVIGATION = [
    NavSection(title="Moderation", items=[
        feature(
            id="moderation",
            label="Server Moderation",
            icon="shield",
            path="/dashboard/guilds/{guild_id}/moderation",
            extra=[
                page(
                    id="cases",
                    label="Cases",
                    icon="gavel",
                    path="/dashboard/guilds/{guild_id}/moderation/cases",
                    permissions=any_perm(
                        "modlogs",
                        "case_edit",
                        "case_delete",
                        discord=("moderate_members", "ban_members"),
                    ),
                ),
            ],
            permissions=perm("moderation_insights"),
            config=perm("mod_dashboard", discord=MANAGE_GUILD),
        ),
        feature(
            id="appeals",
            label="Appeals",
            icon="scale",
            path="/dashboard/guilds/{guild_id}/appeals",
            main="Queue",
            permissions=APPEALS,
            config=APPEALS,
        ),
    ]),

    NavSection(title="Staff", items=[
        link(
            id="staff",
            label="Team",
            icon="users",
            path="/dashboard/guilds/{guild_id}/staff",
            permissions=any_perm(
                "staff_list",
                "staff_data",
                "staff_add",
                "staff_edit",
                "staff_remove",
                discord=("manage_guild", "administrator")
            ),
        ),
        feature(
            id="ranks",
            label="Ranks",
            icon="award",
            path="/dashboard/guilds/{guild_id}/staff/ranks",
            extra=[
                page(
                    id="rank_history",
                    label="History",
                    icon="history",
                    path="/dashboard/guilds/{guild_id}/staff/ranks/history",
                    permissions=any_perm("rank_history", discord=("manage_guild", "administrator")),
                ),
            ],
            permissions=RANKS,
            config=perm("rank_configure"),
        ),
        feature(
            id="quota",
            label="Quota",
            icon="target",
            path="/dashboard/guilds/{guild_id}/staff/quota",
            permissions=any_perm(
                "quota_evaluate",
                "quota_manage",
                discord=("manage_guild", "administrator")
            ),
            config=perm("quota_manage"),
        ),
        feature(
            id="infractions",
            label="Infractions",
            icon="triangle-alert",
            path="/dashboard/guilds/{guild_id}/staff/infractions",
            permissions=any_perm(
                "strike_show",
                "strike_add",
                "strike_edit",
                "strike_remove",
            ),
        ),
        feature(
            id="loa",
            label="Leave",
            icon="calendar-off",
            path="/dashboard/guilds/{guild_id}/staff/loa",
            permissions=any_perm(
                "loa_show",
                "loa_add",
                "loa_remove",
                "loa_delete",
            ),
        ),
    ]),

    NavSection(title="Applications", items=[
        feature(
            id="application_forms",
            label="Forms",
            icon="clipboard-list",
            path="/dashboard/guilds/{guild_id}/applications/forms",
            main="All Forms",
            permissions=FORMS,
            config=perm("application_management"),
        ),
        link(
            id="application_submissions",
            label="Submissions",
            icon="inbox",
            path="/dashboard/guilds/{guild_id}/applications/submissions",
            permissions=any_perm(
                "application_staff",
                "application_management",
            ),
        ),
        link(
            id="application_blocked",
            label="Blocked Applicants",
            icon="user-x",
            path="/dashboard/guilds/{guild_id}/applications/blocked",
            permissions=perm("applicant_block_unblock"),
        ),
    ]),

    NavSection(title="Tickets", items=[
        link(
            id="tickets",
            label="All Tickets",
            icon="ticket",
            path="/dashboard/guilds/{guild_id}/tickets",
            permissions=any_perm(
                "ticket_retrieve",
                "ticket_stats",
                "ticket_update",
                "ticket_close",
            ),
        ),
        feature(
            id="ticket_panels",
            label="Panels",
            icon="panel-top",
            path="/dashboard/guilds/{guild_id}/tickets/panels",
            main="All Panels",
            permissions=PANELS,
            config=PANELS,
        ),
        link(
            id="ticket_blocked",
            label="Blocked Users",
            icon="ban",
            path="/dashboard/guilds/{guild_id}/tickets/blocked",
            permissions=perm("ticket_block"),
        ),
    ]),

    NavSection(title="Community", items=[
        feature(
            id="leveling",
            label="Leveling",
            icon="trending-up",
            path="/dashboard/guilds/{guild_id}/community/leveling",
            permissions=LEVELING,
            config=LEVELING,
        ),
        link(
            id="tags",
            label="Tags",
            icon="tag",
            path="/dashboard/guilds/{guild_id}/community/tags",
            permissions=perm("tag", discord=MANAGE_GUILD),
        ),
        feature(
            id="custom_roles",
            label="Custom Roles",
            icon="palette",
            path="/dashboard/guilds/{guild_id}/community/roles",
            permissions=CUSTOM_ROLES,
            config=CUSTOM_ROLES,
        ),
    ]),

    NavSection(title="Administration", items=[
        link(
            id="general",
            label="General",
            icon="sliders-horizontal",
            path="/dashboard/guilds/{guild_id}/settings",
            permissions=any_perm(
                "dashboard",
                "set_prefix",
                "set_channel",
                discord=MANAGE_GUILD,
            ),
        ),
        link(
            id="roles",
            label="Roles & Access",
            icon="key-round",
            path="/dashboard/guilds/{guild_id}/settings/roles",
            permissions=ADMIN,
        ),
    ]),
]