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
            icon="squares-four",
            path="/dashboard",
        ),
        NavItem(
            id="settings",
            label="Settings",
            icon="gear",
            path="/dashboard/settings",
        ),
    ]),

    NavSection(title="Activity", items=[
        NavItem(
            id="cases",
            label="My Cases",
            icon="shield-warning",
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
            icon="clipboard-text",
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

GUILD_NAVIGATION = [
    NavSection(title="Server", items=[
        NavItem(
            id="personalize",
            label="Personalize Lily",
            icon="flower",
            path="/dashboard/guilds/{guild_id}/lily",
            permissions=perm(discord=("administrator",))
        ),
        NavItem(
            id="permissions",
            label="Command Permissions",
            icon="shield-check",
            path="/dashboard/guilds/{guild_id}/permissions",
            permissions=any_perm("set_permission", discord=("administrator",))
        )
    ]),
    NavSection(title="Moderation", items=[
        NavItem(
            id="moderation",
            label="Server Moderation",
            icon="shield",
            children=[
                NavLeaf(
                    id="moderation_overview",
                    label="Overview",
                    icon="squares-four",
                    path="/dashboard/guilds/{guild_id}/moderation",
                    permissions=perm("modlogs", "case_list", "moderation_insights", lily_mode="any"),
                ),
                NavLeaf(
                    id="cases",
                    label="Cases",
                    icon="gavel",
                    path="/dashboard/guilds/{guild_id}/cases",
                    permissions=any_perm(
                        "modlogs",
                        "case_list"
                        "case_edit",
                        "case_delete",
                        discord=("moderate_members", "ban_members"),
                    ),
                ),
                NavLeaf(
                    id="moderation_config",
                    label="Configuration",
                    icon="gear",
                    path="/dashboard/guilds/{guild_id}/moderation/configuration",
                    permissions=perm("mod_dashboard", discord=MANAGE_GUILD),
                ),
            ],
        ),
        NavItem(
            id="appeals",
            label="Appeals",
            icon="scales",
            children=[
                NavLeaf(
                    id="appeals_overview",
                    label="Queue",
                    icon="squares-four",
                    path="/dashboard/guilds/{guild_id}/appeals",
                    permissions=APPEALS,
                ),
                NavLeaf(
                    id="appeals_config",
                    label="Configuration",
                    icon="gear",
                    path="/dashboard/guilds/{guild_id}/appeals/configuration",
                    permissions=APPEALS,
                ),
            ],
        ),
    ]),

    NavSection(title="Staff", items=[
        NavItem(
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
                discord=("manage_guild", "administrator"),
            ),
        ),
        NavItem(
            id="ranks",
            label="Ranks",
            icon="medal",
            children=[
                NavLeaf(
                    id="ranks_overview",
                    label="Overview",
                    icon="squares-four",
                    path="/dashboard/guilds/{guild_id}/staff/ranks",
                    permissions=RANKS,
                ),
                NavLeaf(
                    id="rank_history",
                    label="History",
                    icon="clock-counter-clockwise",
                    path="/dashboard/guilds/{guild_id}/staff/ranks/history",
                    permissions=any_perm(
                        "rank_history",
                        discord=("manage_guild", "administrator"),
                    ),
                )
            ],
        ),
        NavItem(
            id="quota",
            label="Quotas",
            icon="target",
            path="/dashboard/guilds/{guild_id}/staff/quota",
            permissions=any_perm(
                "quota_evaluate",
                "quota_manage",
                discord=("manage_guild", "administrator"),
            )
        ),
        NavItem(
            id="infractions",
            label="Infractions",
            icon="warning",
            path="/dashboard/guilds/{guild_id}/staff/infractions",
            permissions=any_perm(
                "strike_show",
                "strike_add",
                "strike_edit",
                "strike_remove",
                discord=("manage_guild", "administrator")
            )
        ),
        NavItem(
            id="loa",
            label="Leave",
            icon="calendar-x",
            children=[
                NavLeaf(
                    id="loa_overview",
                    label="Overview",
                    icon="squares-four",
                    path="/dashboard/guilds/{guild_id}/staff/loa",
                    permissions=any_perm(
                        "loa_show",
                        "loa_add",
                        "loa_remove",
                        "loa_delete",
                    ),
                ),
                NavLeaf(
                    id="loa_config",
                    label="Configuration",
                    icon="gear",
                    path="/dashboard/guilds/{guild_id}/staff/loa/configuration",
                    permissions=ADMIN,
                ),
            ],
        ),
    ]),

    NavSection(title="Applications", items=[
        NavItem(
            id="application_forms",
            label="Forms",
            icon="clipboard-text",
            children=[
                NavLeaf(
                    id="application_forms_overview",
                    label="All Forms",
                    icon="squares-four",
                    path="/dashboard/guilds/{guild_id}/applications/forms",
                    permissions=FORMS,
                ),
                NavLeaf(
                    id="application_forms_config",
                    label="Configuration",
                    icon="gear",
                    path="/dashboard/guilds/{guild_id}/applications/forms/configuration",
                    permissions=perm("application_management"),
                ),
            ],
        ),
        NavItem(
            id="application_submissions",
            label="Submissions",
            icon="tray",
            path="/dashboard/guilds/{guild_id}/applications/submissions",
            permissions=any_perm(
                "application_staff",
                "application_management",
            ),
        ),
        NavItem(
            id="application_blocked",
            label="Blocked Applicants",
            icon="user-minus",
            path="/dashboard/guilds/{guild_id}/applications/blocked",
            permissions=perm("applicant_block_unblock"),
        ),
    ]),

    NavSection(title="Ticketing System", items=[
        NavItem(
            id="ticket_configuration",
            label="Configure Tickets",
            icon="ticket",
            path="/dashboard/guilds/{guild_id}/ticket",
            permissions=any_perm(
                "ticket_dashboard"
            ),
        ),
        NavItem(
            id="ticket_blocked",
            label="Blocked Users",
            icon="prohibit",
            path="/dashboard/guilds/{guild_id}/ticket/blocked",
            permissions=perm("ticket_block"),
        ),
    ]),

    NavSection(title="Community", items=[
        NavItem(
            id="leveling",
            label="Leveling",
            icon="trend-up",
            children=[
                NavLeaf(
                    id="leveling_overview",
                    label="Overview",
                    icon="squares-four",
                    path="/dashboard/guilds/{guild_id}/community/leveling",
                    permissions=LEVELING,
                ),
                NavLeaf(
                    id="leveling_config",
                    label="Configuration",
                    icon="gear",
                    path="/dashboard/guilds/{guild_id}/community/leveling/configuration",
                    permissions=LEVELING,
                ),
            ],
        ),
        NavItem(
            id="tags",
            label="Tags",
            icon="tag",
            path="/dashboard/guilds/{guild_id}/community/tags",
            permissions=perm("tag", discord=MANAGE_GUILD),
        ),
        NavItem(
            id="custom_roles",
            label="Custom Roles",
            icon="palette",
            children=[
                NavLeaf(
                    id="custom_roles_overview",
                    label="Overview",
                    icon="squares-four",
                    path="/dashboard/guilds/{guild_id}/community/roles",
                    permissions=CUSTOM_ROLES,
                ),
                NavLeaf(
                    id="custom_roles_config",
                    label="Configuration",
                    icon="gear",
                    path="/dashboard/guilds/{guild_id}/community/roles/configuration",
                    permissions=CUSTOM_ROLES,
                ),
            ],
        ),
    ]),

    NavSection(title="Administration", items=[
        NavItem(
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
        NavItem(
            id="roles",
            label="Roles & Access",
            icon="key",
            path="/dashboard/guilds/{guild_id}/settings/roles",
            permissions=ADMIN,
        ),
    ]),
]