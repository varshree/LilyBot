from typing import Literal, Annotated
from discord import Permissions
from pydantic import BaseModel, ConfigDict, model_validator, Field

Mode = Literal["all", "any"]

class Permission(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    discord: frozenset[str] = frozenset()
    lily: frozenset[str] = frozenset()
    discord_mode: Mode = "all"
    lily_mode: Mode = "all"
    combine: Mode = "any"

    @model_validator(mode="after")
    def check(self):
        if not (self.discord or self.lily):
            raise ValueError("Empty requirement; use permissions=None instead")
        if unknown := self.discord - set(Permissions.VALID_FLAGS):
            raise ValueError(f"Unknown Discord permissions: {unknown}")
        return self

    def allows(self, discord_perms: Permissions, lily_perms: set[str]) -> bool:
        if discord_perms.administrator:
            return True
        ops = {"all": all, "any": any}
        results = [] 
        if self.discord:
            results.append(ops[self.discord_mode](getattr(discord_perms, p) for p in self.discord))
        if self.lily:
            results.append(ops[self.lily_mode](p in lily_perms for p in self.lily))
        return ops[self.combine](results)

def perm(
    *lily: str,
    discord: tuple[str, ...] = (),
    lily_mode: Mode = "all",
    discord_mode: Mode = "all",
    combine: Mode = "any",
) -> Permission:
    return Permission(
        lily=frozenset(lily),
        discord=frozenset(discord),
        lily_mode=lily_mode,
        discord_mode=discord_mode,
        combine=combine,
    )

def any_perm(*lily: str, discord: tuple[str, ...] = ()) -> Permission:
    return perm(*lily, discord=discord, lily_mode="any", discord_mode="any")

ADMIN = perm(discord=("administrator",))
MANAGE_GUILD = ("manage_guild",)
APPEALS = perm("mod_appeal_management", discord=MANAGE_GUILD)
RANKS = any_perm("rank_history", "rank_promote", "rank_demote")
FORMS = any_perm("application_dashboard", "application_management")
PANELS = perm("ticket_dashboard", discord=MANAGE_GUILD)
LEVELING = perm("leveling_management", discord=MANAGE_GUILD)
CUSTOM_ROLES = perm("configure_role", discord=("manage_roles",))


RoleId = Annotated[str, Field(pattern=r"^\d{17,20}$")]

class RoleChange(BaseModel):
    commands: list[str] = Field(min_length=1)
    add: list[RoleId] = []
    remove: list[RoleId] = []