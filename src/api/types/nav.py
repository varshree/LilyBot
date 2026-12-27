from pydantic import BaseModel, model_validator, Field
from .permissions import Permission

class NavNode(BaseModel):
    id: str
    label: str
    icon: str
    permissions: Permission | None = None


class NavLeaf(NavNode):
    path: str


class NavItem(NavNode):
    path: str | None = None
    children: list[NavLeaf] = Field(default_factory=list)

    @model_validator(mode="after")
    def path_or_children(self):
        if (self.path is None) != bool(self.children):
            raise ValueError("NavItem needs either a path or children, not both")
        return self

class NavSection(BaseModel):
    title: str
    items: list[NavItem]