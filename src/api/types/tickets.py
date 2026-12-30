from pydantic import BaseModel, Field, model_validator
from .discord import Snowflake
from src.core.database.integrations.bot_globals import TicketFieldType

from typing import Literal

class Appearance(BaseModel):
    title: str = Field(min_length=1, max_length=256)
    description: str | None = Field(None, max_length=4000)
    footer_text: str | None = Field(None, max_length=2048)
    thumbnail_url: str | None = Field(None, max_length=500, pattern=r"^https?://")


class Settings(BaseModel):
    logging_channel_id: Snowflake
    ticket_type: Literal["channel", "thread"]
    staff_role_ids: list[Snowflake] = Field(default_factory=list, max_length=25)


class NewPanel(BaseModel):
    channel_id: Snowflake
    logging_channel_id: Snowflake
    ticket_type: Literal["channel", "thread"]
    title: str = Field("Support", min_length=1, max_length=256)
    description: str | None = Field(None, max_length=4000)


class Details(BaseModel):
    label: str = Field(min_length=1, max_length=80)
    description: str | None = Field(None, max_length=100)
    emoji: str | None = Field(None, max_length=64)
    channel_id: Snowflake


class NewType(Details):
    ticket_base_name: str


class Options(BaseModel):
    channel_emoji: str | None = Field(None, max_length=64)
    ping_role_ids: list[Snowflake] = Field(default_factory=list, max_length=25)
    mention_staff_role: bool
    claim_system: bool


class FormField(BaseModel):
    label: str = Field(min_length=1, max_length=45)
    type: TicketFieldType
    description: str | None = Field(None, max_length=100)
    length: int | None = Field(None, ge=1, le=4000)
    options: list[str] = Field(default_factory=list)
    min_values: int | None = None
    max_values: int | None = None

    @model_validator(mode="after")
    def check_options(self):
        limits = {"selector": (2, 25), "radio_option": (2, 10), "check_box": (1, 10)}
        if self.type not in limits:
            return self
        low, high = limits[self.type]
        self.options = list(dict.fromkeys(o.strip() for o in self.options if o.strip()))
        if not low <= len(self.options) <= high:
            raise ValueError(f"{self.type} needs {low}-{high} unique options")
        if any(len(o) > 100 or "," in o for o in self.options):
            raise ValueError("Options must be at most 100 characters, without commas")
        if self.type == "selector" or (
            self.type == "check_box" and len(self.options) > 1
        ):
            self.min_values = 1 if self.min_values is None else self.min_values
            if self.max_values is None:
                self.max_values = len(self.options) if self.type == "check_box" else 1
            if not 1 <= self.min_values <= self.max_values <= len(self.options):
                raise ValueError(
                    "Selections must satisfy 1 <= min <= max <= number of options"
                )
        return self


class Fields(BaseModel):
    fields: list[FormField] = Field(min_length=1, max_length=5)