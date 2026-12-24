from pydantic import BaseModel, Field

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