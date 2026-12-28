from pydantic import BaseModel, Field
from typing import Literal

class StaffQuotaCreate(BaseModel):
    role_id: int
    min_msg: int = Field(ge=0)
    min_ms: int = Field(ge=0)
    check_by: Literal["1d", "7d", "30d"] | None = None

class StaffQuotaUpdate(BaseModel):
    min_msg: int | None = Field(default=None, ge=0)
    min_ms: int | None = Field(default=None, ge=0)
    check_by: Literal["1d", "7d", "30d"] | None = None
    on_quota_passed: str | None = None
    on_quota_failed: str | None = None