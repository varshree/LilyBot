from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from ..dependencies import current_user, GuildPermissions

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


class NavNode(BaseModel):
    id: str
    label: str
    icon: str
    permission: str | None = Field(default=None, exclude=True)


class NavLeaf(NavNode):
    path: str


class NavItem(NavNode):
    path: str | None = None
    children: list[NavLeaf] = []

class NavSection(BaseModel):
    title: str
    items: list[NavItem]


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