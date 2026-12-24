from typing import Literal

from pydantic import AwareDatetime, BaseModel

class Server(BaseModel):
    id: str
    name: str
    icon_url: str | None
    member_count: int
    prefix: str

class Team(BaseModel):
    id: str
    server: Server
    role: str | None
    icon_url: str | None


class Notification(BaseModel):
    id: str
    title: str
    body: str
    created_at: AwareDatetime
    read: bool


class ActivityItem(BaseModel):
    id: str
    type: Literal["case", "ticket", "application", "rank"]
    title: str
    server_name: str
    created_at: AwareDatetime


class OverviewStats(BaseModel):
    cases: int | None
    tickets_opened: int | None
    applications_taken: int | None
    appeals_open: int | None
    tickets_open: int | None
    applications_pending: int | None


class Overview(BaseModel):
    timezone: str | None
    prefix: str | None
    stats: OverviewStats
    servers: list[Server]
    notifications: list[Notification]
    activity: list[ActivityItem]
    teams: list[Team]



