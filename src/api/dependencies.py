from typing import TYPE_CHECKING, Annotated, cast

from fastapi import Depends, Request

if TYPE_CHECKING:
    from src.lily import Lily


def get_bot(request: Request) -> "Lily":
    return cast("Lily", request.app.state.bot)


LilyBot = Annotated["Lily", Depends(get_bot)]