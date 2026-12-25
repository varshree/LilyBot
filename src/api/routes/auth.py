from __future__ import annotations

import logging
import os
import secrets
from urllib.parse import urlencode

import aiohttp
import discord
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from oauthcord import Client, OauthCordException, Scope, utils
from ..dependencies import LilyBot, current_user


logger = logging.getLogger("lily.auth")

router = APIRouter(prefix="/api/auth", tags=["auth"])


def create_oauth_client() -> Client | None:
    client_id = os.getenv("DISCORD_CLIENT_ID")
    client_secret = os.getenv("DISCORD_CLIENT_SECRET")
    redirect_uri = os.getenv("DISCORD_REDIRECT_URI")

    if not (client_id and client_secret and redirect_uri):
        logger.warning("Discord OAuth is not fully configured; sign in disabled.")
        return None

    return Client(
        client_id=client_id,
        client_secret=client_secret,
        redirect_uri=redirect_uri,
        scopes=[Scope.IDENTIFY, Scope.GUILDS],
    )


def get_oauth(request: Request) -> Client:
    client = getattr(request.app.state, "oauth", None)
    if client is None:
        raise HTTPException(503, "Discord sign in is not configured")
    return client


def frontend_redirect(error: str | None = None) -> RedirectResponse:
    url = os.getenv("FRONTEND_URL", "/")
    if error:
        url += "?" + urlencode({"auth_error": error})
    return RedirectResponse(url, status_code=303)


@router.get("/discord/login")
async def login(request: Request, oauth: Client = Depends(get_oauth)):
    state = utils.generate_state()
    request.session["oauth_state"] = state
    return RedirectResponse(oauth.get_authorization_url(state=state, prompt="none"))


@router.get("/discord/callback")
async def callback(
    request: Request,
    bot: LilyBot,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    oauth: Client = Depends(get_oauth),
):
    expected = request.session.pop("oauth_state", None)
    if not (state and expected and secrets.compare_digest(state.encode(), expected.encode())):
        return frontend_redirect("invalid_state")

    if error or not code:
        return frontend_redirect("access_denied")

    try:
        session = await oauth.exchange_token(code)
        user = await session.get_current_user()
        guilds = await session.get_current_user_guilds()
    except (OauthCordException, aiohttp.ClientError, TimeoutError):
        logger.exception("Discord OAuth exchange failed")
        return frontend_redirect("exchange_failed")

    request.session["user"] = {
        "id": str(user.id),
        "username": user.username,
        "global_name": user.global_name,
        "discriminator": user.discriminator,

        "avatar_url": str(user.avatar.url),
        "banner_url": str(user.banner.url) if user.banner else None,
        "accent_color": user.accent_color,

        "avatar_decoration": {
            "asset": str(user.avatar_decoration_data.asset.url),
        } if user.avatar_decoration_data else None,

        "collectibles": {
            "nameplate": {
                "asset": str(user.collectibles.nameplate.asset.url),
            } if user.collectibles and user.collectibles.nameplate else None,
        } if user.collectibles else None,

        "bot": user.bot,
        "system": user.system,
        "premium_type": user.premium_type.value,
        "guild_ids": [str(g.id) for g in guilds if bot.get_guild(int(g.id))]
    }
    return frontend_redirect()


@router.get("/me")
async def me(user: dict = Depends(current_user)):
    return user

@router.get("/guilds")
async def my_guilds(bot: LilyBot, user: dict = Depends(current_user)):
    guilds = (bot.get_guild(int(i)) for i in user.get("guild_ids", []))
    return [
        {
            "id": str(guild.id),
            "name": guild.name,
            "icon_url": guild.icon.url if guild.icon else None,
            "banner": guild.banner.url if guild.banner else None,
            "member_count": guild.approximate_member_count,
        }
        for guild in guilds
        if guild
    ]

@router.get("/guilds/{guild_id}")
async def get_guild(
    guild_id: int,
    bot: LilyBot,
    user: dict = Depends(current_user),
):
    if str(guild_id) not in user.get("guild_ids", []):
        raise HTTPException(status_code=403, detail="You don't have access to this guild.")

    guild = bot.get_guild(guild_id)

    if not guild:
        raise HTTPException(status_code=404, detail="Guild not found.")

    return {
        "id": str(guild.id),
        "name": guild.name,
        "icon_url": guild.icon.url if guild.icon else None,
        "banner": guild.banner.url if guild.banner else None,
        "member_count": guild.approximate_member_count,
    }

@router.post("/logout", status_code=204)
async def logout(request: Request) -> None:
    request.session.clear()