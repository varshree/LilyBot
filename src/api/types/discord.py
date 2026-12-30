from typing import Annotated
from pydantic import Field

Snowflake = Annotated[str, Field(pattern=r"^\d{1,20}$")]