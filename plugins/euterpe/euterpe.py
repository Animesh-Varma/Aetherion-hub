"""Aetherion plugin: share your current track as a Note, or an idle Note with when you last listened.

When the device exposes a playing media session, Euterpe uses that live now-playing track
without network polling. Otherwise it checks the public community Last.fm RSS feed
(lfm.xiffy.nl) using only a Last.fm username; no Last.fm API key or Pro subscription is needed.
A live now-playing row (no pubDate) counts as playing. A recent scrobble (with pubDate) only
updates the last-listened time for the idle note and is never shown as currently playing.
Official Last.fm API reads now require Pro.
"""
import hashlib
import json
import re
import time
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any, Callable, Dict, List, Optional

from aetherion.plugins import PluginLogger
from aetherion.ui import (
    AppPickerField,
    BoolField,
    DropdownField,
    GifPickerField,
    StringField,
    StylePickerField,
    UIBuilder,
)

PLUGIN_ID = "euterpe"
PLUGIN_TITLE = "Euterpe"
PLUGIN_DESCRIPTION = "Show your current track as a Note, or an idle Note with when you last listened, with themes, normal colors and text + GIF idle fallbacks."
PLUGIN_VERSION = "1.0.0"
PLUGIN_AUTHOR = "Animesh Varma"
PLUGIN_ACTION_LABEL = "Update note"
PLUGIN_PERMISSIONS = {
    "actions": ["media.read", "notes.create", "notes.read"],
    "network_domains": ["lfm.xiffy.nl"],
    "storage": True,
    "secrets": [],
    "background_work": True,
}
PLUGIN_CONFIRM_RUN = True
PLUGIN_CONFIRM_TITLE = "Update your note?"
PLUGIN_CONFIRM_MESSAGE = "This replaces your current note with your current track or idle note."

STYLE_OPTIONS = [
    {"id": "default", "label": "Default", "background_hex": "", "text_hex": ""},
    {"id": "mint", "label": "Mint", "background_hex": "#81fa8d", "text_hex": "#132020"},
    {"id": "sky", "label": "Sky", "background_hex": "#9fe8ee", "text_hex": "#132020"},
    {"id": "blush", "label": "Blush", "background_hex": "#ffd3ee", "text_hex": "#132020"},
    {"id": "disco", "label": "Disco", "background_hex": "#ff3fd5", "text_hex": "#132020"},
]
STYLE_PROTOCOL = {
    "mint": ("#81fa8d", "eoy_2026_battery"),
    "sky": ("#9fe8ee", "eoy_2026_poop"),
    "blush": ("#ffd3ee", "eoy_2026_zzz"),
    "disco": ("#ff3fd5", "eoy_2026_disco_ball"),
}
STYLE_TEXT_HEX = "#132020"
COLOR_OPTIONS = [
    {"id": "default", "label": "Default", "background_hex": "", "text_hex": ""},
    {"id": "white", "label": "White", "background_hex": "#FFFFFF", "text_hex": "#111111"},
    {"id": "black", "label": "Black", "background_hex": "#121212", "text_hex": "#FFFFFF"},
    {"id": "gray", "label": "Gray", "background_hex": "#3A3A3C", "text_hex": "#FFFFFF"},
    {"id": "red", "label": "Red", "background_hex": "#FF3B30", "text_hex": "#FFFFFF"},
    {"id": "orange", "label": "Orange", "background_hex": "#FF9500", "text_hex": "#111111"},
    {"id": "yellow", "label": "Yellow", "background_hex": "#FFCC00", "text_hex": "#111111"},
    {"id": "green", "label": "Green", "background_hex": "#34C759", "text_hex": "#111111"},
    {"id": "teal", "label": "Teal", "background_hex": "#30B0C7", "text_hex": "#111111"},
    {"id": "blue", "label": "Blue", "background_hex": "#0A84FF", "text_hex": "#FFFFFF"},
    {"id": "purple", "label": "Purple", "background_hex": "#AF52DE", "text_hex": "#FFFFFF"},
    {"id": "pink", "label": "Pink", "background_hex": "#FF2D55", "text_hex": "#FFFFFF"},
]
COLOR_PROTOCOL = {
    item["id"]: (item["background_hex"], item["text_hex"])
    for item in COLOR_OPTIONS
    if item["id"] != "default"
}
STYLE_OPTIONS.extend(item for item in COLOR_OPTIONS if item["id"] != "default")

IDLE_MODES = [
    "Text",
    "GIF",
    "Text + GIF",
    "Text + theme",
    "GIF + theme",
    "Text + GIF + theme",
]
USERNAME_PATTERN = re.compile(r"^[A-Za-z0-9_.-]{1,64}$")
_AUTO_REFRESH_SECONDS = 6 * 60 * 60
_LAST_AUTO_SIGNATURE: Optional[str] = None
_LAST_AUTO_AT: float = 0.0
_LAST_LOCAL_TRACK: Optional[tuple] = None
_LOCAL_PLAYBACK_OBSERVED: bool = False
LAST_LISTENED_MEMORY_KEY = "last_listened_at_ms"
DEFAULT_IDLE_TEXT = "Not listening to anything right now\nLast listened at {last_listened_at}"
POLL_MINUTES_OPTIONS = ["1 min", "5 min", "10 min", "15 min", "30 min", "60 min"]
MONTH_ABBREVIATIONS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
POLL_MINUTES_DEFAULT = "5 min"
LASTFM_FEED_BASE = "https://lfm.xiffy.nl/"
LIVE_LOOKUP_MIN_INTERVAL_MS = 8000
_LAST_LIVE_LOOKUP_AT_MS = 0
VISIBILITIES = {
    "friends": "FRIENDS",
    "all": "FRIENDS",
    "close friends": "CLOSE_FRIENDS",
    "close_friends": "CLOSE_FRIENDS",
    "closefriends": "CLOSE_FRIENDS",
}
MUSIC_STRING_FIELDS = (
    "audio_asset_id",
    "audio_cluster_id",
    "browse_session_id",
    "alacorn_session_id",
)
MUSIC_INT_FIELDS = ("start_time", "duration", "audio_apply_source")


def build_ui() -> UIBuilder:
    return UIBuilder(
        title=PLUGIN_TITLE,
        description=PLUGIN_DESCRIPTION,
        settings={
            "music_apps": AppPickerField(
                label="Music apps",
                description="Choose the music apps allowed to provide local now-playing. " +
                "If none are selected, Euterpe ignores local media and uses the Last.fm fallback. " +
                "Installed and observed music apps appear here.",
                persistent=True,
            ),
            "username": StringField(
                label="Last.fm username",
                default="",
                description="Required for the Last.fm fallback when no selected music app is playing; " +
                "reads the public RSS feed at lfm.xiffy.nl (no API key). A live now-playing row counts " +
                "as playing; a recent scrobble only updates the last-listened time for idle notes.",
                persistent=True,
            ),
            "playing_text": StringField(
                label="Note text when a track is found",
                default="Currently listening to {title} — {artist}",
                description="Placeholders: {title}, {artist}, {album}. Uses your current device track, " +
                "or a live Last.fm now-playing row when the device is not playing; recent scrobbles only " +
                "update the last-listened time for the idle note. Newlines are preserved.",
                persistent=True,
                multiline=True,
            ),
            "attach_music": BoolField(
                label="Attach matching music",
                default=True,
                description="When a track is found, search the music catalog by title/artist and attach " +
                "the closest match to the Note. Matching is approximate and may attach an unintended or " +
                "close match; turn this off to keep the Note text only. Idle notes never attach music.",
                persistent=True,
            ),
            "poll_minutes": DropdownField(
                label="Last.fm fallback polling interval",
                options=POLL_MINUTES_OPTIONS,
                default=POLL_MINUTES_DEFAULT,
                description="Applies only to Last.fm fallback network polling when live now-playing is " +
                "unavailable and background auto-sync is opted in. Local now-playing stays event-driven " +
                "with zero network polling. Host clamps to 60–3600 seconds and preserves adaptive backoff.",
                persistent=True,
            ),
            "lastfm_fallback": BoolField(
                label="Use Last.fm fallback",
                default=True,
                description="On by default. When no selected music app is playing, reads the public feed at lfm.xiffy.nl with your username. A live now-playing row (no pubDate) can update the playing note; otherwise the latest scrobble only updates the last-listened time for the idle note and never counts as playing.",
                persistent=True,
            ),
            "style": StylePickerField(
                label="Theme",
                options=STYLE_OPTIONS,
                default="default",
                description="Pick an animated theme or a normal color. Colors also work with music and GIF notes.",
                persistent=True,
            ),
            "idle_mode": DropdownField(
                label="Idle",
                options=IDLE_MODES,
                default="Text",
                description="Idle note when nothing is playing. Text + GIF sends both together; theme modes apply your theme/color.",
                persistent=True,
            ),
            "idle_text": StringField(
                label="Idle text",
                default=DEFAULT_IDLE_TEXT,
                description="Shown when nothing is playing. Default is two lines: 'Not listening to anything right now' then " +
                "'Last listened at {last_listened_at}'. Template variables: {last_listened_hm} (hours + minutes, e.g. '2 hours 15 mins'; " +
                "under 1 hour '45 mins'), {last_listened_mins} (total whole minutes, e.g. '135 mins'), " +
                "{last_listened_at} (12-hour local time, e.g. '3 dec 4:54 AM'), {last_listened_at_24} " +
                "(24-hour local time, e.g. '3 dec 16:54'). Unknown/no recorded timestamp -> 'never'. " +
                "Recent Last.fm scrobbles update the last-listened time without becoming a playing track. " +
                "Newlines are preserved. Used by Text, Text + GIF, Text + theme and Text + GIF + theme idle modes.",
                persistent=True,
                multiline=True,
            ),
            "idle_gif": GifPickerField(
                label="Idle GIF",
                description="Used by GIF, Text + GIF, GIF + theme and Text + GIF + theme idle modes when no track is found. " +
                "Your idle GIF choice is stored as a non-sensitive config value for automatic idle notes; " +
                "per-note pickers in Set Note remain ephemeral.",
                persistent=True,
            ),
            "visibility": DropdownField(
                label="Share with",
                options=["Friends", "Close friends"],
                default="Friends",
                description="Who can see your note.",
                persistent=True,
            ),
            "comments_enabled": BoolField(
                label="Allow comments",
                default=True,
                description="Let people comment on your note.",
                persistent=True,
            ),
        },
    )


def _clean_music(raw: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(raw, dict):
        return None
    cleaned: Dict[str, Any] = {}
    for key in MUSIC_STRING_FIELDS:
        value = raw.get(key)
        if not isinstance(value, str) or not value.strip():
            return None
        cleaned[key] = value.strip()
    for key in MUSIC_INT_FIELDS:
        value = raw.get(key)
        if isinstance(value, bool) or not isinstance(value, int):
            return None
        cleaned[key] = value
    lyrics = raw.get("selected_lyrics")
    if isinstance(lyrics, str) and lyrics:
        cleaned["selected_lyrics"] = lyrics
    return cleaned


def _clean_gif(raw: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(raw, dict):
        return None
    gif_id = raw.get("gif_media_id")
    if not isinstance(gif_id, str) or not gif_id.strip():
        return None
    payload: Dict[str, Any] = {"gif_media_id": gif_id.strip()}
    if isinstance(raw.get("is_sticker"), bool):
        payload["is_sticker"] = raw["is_sticker"]
    return payload


def _style_payload(options: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    style_id = str(options.get("style") or "default").strip().lower()
    if style_id in ("", "default"):
        return None
    if style_id in STYLE_PROTOCOL:
        background_hex, activation = STYLE_PROTOCOL[style_id]
        text_hex = STYLE_TEXT_HEX
    elif style_id in COLOR_PROTOCOL:
        background_hex, text_hex = COLOR_PROTOCOL[style_id]
        activation = "user_led_customization"
    else:
        raise ValueError("Pick a valid theme or normal color.")
    return {
        "text_color_hex": text_hex,
        "secondary_text_color_hex": text_hex,
        "background_color_hex": background_hex,
        "activation_type": activation,
    }


def _visibility(options: Dict[str, Any]) -> str:
    raw = str(options.get("visibility") or "Friends").strip()
    normalized = VISIBILITIES.get(raw.lower())
    if normalized is None:
        raise ValueError("Share with must be Friends or Close friends.")
    return normalized


def _lastfm_feed_url(username: str, now_ms: Optional[int] = None) -> str:
    if not USERNAME_PATTERN.match(username):
        raise ValueError("Enter a valid Last.fm username (letters, numbers, _, - or .).")
    url = LASTFM_FEED_BASE + urllib.parse.quote(username, safe="")
    if now_ms is not None:
        url += "?cb=" + str(int(now_ms))
    return url


def _live_lookup_due(now_ms: int) -> bool:
    if _LAST_LIVE_LOOKUP_AT_MS <= 0:
        return True
    if now_ms < _LAST_LIVE_LOOKUP_AT_MS:
        return True
    return now_ms - _LAST_LIVE_LOOKUP_AT_MS >= LIVE_LOOKUP_MIN_INTERVAL_MS


def _local_name(tag: Any) -> str:
    text = str(tag)
    return text.rsplit("}", 1)[-1] if "}" in text else text


def _selected_apps(raw: Any) -> List[str]:
    if not isinstance(raw, (list, tuple)):
        return []
    result: List[str] = []
    for item in raw:
        if not isinstance(item, str):
            continue
        package = item.strip()
        if not package or len(package) > 200 or not re.match(r"^[A-Za-z0-9_.]+$", package):
            continue
        if package not in result:
            result.append(package)
    return result


def _truthy_flag(raw: Any) -> Optional[bool]:
    if raw is None:
        return None
    text = str(raw).strip().lower()
    if text in ("1", "true", "yes", "on"):
        return True
    if text in ("0", "false", "no", "off"):
        return False
    return None


def _parse_feed_item(item: Any) -> Optional[Dict[str, Any]]:
    fields: Dict[str, str] = {}
    pubdate = ""
    explicit_now_playing: Optional[bool] = None
    for attr_name, attr_value in item.attrib.items():
        name = _local_name(attr_name).lower().replace("_", "")
        if name == "nowplaying":
            flag = _truthy_flag(attr_value)
            if flag is not None:
                explicit_now_playing = flag
    for child in list(item):
        name = _local_name(child.tag).lower().replace("_", "")
        value = "".join(child.itertext()).strip()
        if name == "nowplaying":
            flag = _truthy_flag(value)
            if flag is not None:
                explicit_now_playing = flag
            continue
        if name in ("pubdate", "published", "updated", "date") and value and not pubdate:
            pubdate = value
            continue
        if name == "title" and value and "title" not in fields:
            fields["title"] = value
        elif name == "artist" and value and "artist" not in fields:
            fields["artist"] = value
        elif name == "track" and value and "track" not in fields:
            fields["track"] = value
        elif name == "album" and value and "album" not in fields:
            fields["album"] = value
    title = fields.get("track", "").strip()
    artist = fields.get("artist", "").strip()
    if (not title or not artist) and fields.get("title"):
        parts = fields["title"].split(" - ", 1)
        if len(parts) == 2:
            artist = artist or parts[0].strip()
            title = title or parts[1].strip()
        else:
            title = title or fields["title"].strip()
    if not title:
        return None
    has_pubdate = bool(pubdate)
    now_playing = explicit_now_playing if explicit_now_playing is not None else (not has_pubdate)
    published_at_ms = None
    if not now_playing and has_pubdate:
        published_at_ms = _parse_pubdate_ms(pubdate)
    return {
        "title": title,
        "artist": artist,
        "album": fields.get("album", "").strip(),
        "now_playing": now_playing,
        "published_at_ms": published_at_ms,
    }


def _extract_track(xml_text: Any, username: Optional[str] = None) -> Optional[Dict[str, Any]]:
    if not isinstance(xml_text, str) or not xml_text.strip():
        raise ValueError("Last.fm feed was empty. Check the username and try again.")
    try:
        root = ET.fromstring(xml_text)
    except Exception:
        raise ValueError("Last.fm feed was not readable. Try again later.")
    if _local_name(root.tag).lower() == "error":
        raise ValueError("Last.fm feed rejected the request.")
    channel = None
    for child in list(root):
        if _local_name(child.tag).lower() == "channel":
            channel = child
            break
    if channel is None:
        raise ValueError("Last.fm feed was not readable. Try again later.")
    channel_title = ""
    for child in list(channel):
        if _local_name(child.tag).lower() == "title":
            channel_title = "".join(child.itertext()).strip()
            break
    if not channel_title:
        raise ValueError("Last.fm feed did not include a channel title.")
    lowered_title = channel_title.lower()
    if " - the end" in lowered_title or lowered_title in ("the end", "error"):
        raise ValueError("Last.fm feed rejected the request.")
    if username and lowered_title != (username + " - recent tracks").lower():
        raise ValueError("Last.fm feed did not match this username.")
    now_playing_track: Optional[Dict[str, Any]] = None
    recent_track: Optional[Dict[str, Any]] = None
    for item in list(channel):
        if _local_name(item.tag).lower() != "item":
            continue
        parsed = _parse_feed_item(item)
        if parsed is None:
            continue
        if parsed.get("now_playing"):
            if now_playing_track is None:
                now_playing_track = parsed
        elif recent_track is None:
            recent_track = parsed
    return now_playing_track if now_playing_track is not None else recent_track


def _parse_pubdate_ms(raw: Any) -> Optional[int]:
    if not isinstance(raw, str) or not raw.strip():
        return None
    text = raw.strip()
    parsed = None
    try:
        parsed = parsedate_to_datetime(text)
    except Exception:
        parsed = None
    if parsed is None:
        try:
            parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except Exception:
            return None
    if parsed is None:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    value = int(parsed.timestamp() * 1000)
    return value if value > 0 else None


def _coerce_timestamp_ms(raw: Any) -> Optional[int]:
    if raw is None or isinstance(raw, bool):
        return None
    if isinstance(raw, (int, float)):
        value = int(raw)
    elif isinstance(raw, str):
        try:
            value = int(float(raw.strip()))
        except Exception:
            return None
    else:
        return None
    return value if value > 0 else None


def _load_last_listened(sdk: Any) -> Optional[int]:
    try:
        response = sdk.misc.memory_retrieve(LAST_LISTENED_MEMORY_KEY)
        if not isinstance(response, dict) or response.get("status") != "SUCCESS":
            return None
        data = response.get("data") if isinstance(response.get("data"), dict) else {}
        if data.get("found") is False:
            return None
        return _coerce_timestamp_ms(data.get("value"))
    except Exception:
        return None


def _save_last_listened(sdk: Any, timestamp_ms: Optional[int]) -> None:
    if timestamp_ms is None:
        return
    try:
        sdk.misc.memory_save(LAST_LISTENED_MEMORY_KEY, int(timestamp_ms))
    except Exception:
        pass


def _minutes_since(timestamp_ms: Optional[int], now_ms: int) -> Optional[int]:
    if timestamp_ms is None or timestamp_ms <= 0:
        return None
    return max(0, int((now_ms - timestamp_ms) // 60000))


def _format_last_listened_hm(timestamp_ms: Optional[int], now_ms: int) -> str:
    total = _minutes_since(timestamp_ms, now_ms)
    if total is None:
        return "never"
    if total < 60:
        return f"{total} min" if total == 1 else f"{total} mins"
    hours, minutes = divmod(total, 60)
    hour_part = f"{hours} hour" if hours == 1 else f"{hours} hours"
    minute_part = f"{minutes} min" if minutes == 1 else f"{minutes} mins"
    return f"{hour_part} {minute_part}"


def _format_last_listened_mins(timestamp_ms: Optional[int], now_ms: int) -> str:
    total = _minutes_since(timestamp_ms, now_ms)
    if total is None:
        return "never"
    return f"{total} min" if total == 1 else f"{total} mins"


def _last_listened_local_datetime(timestamp_ms: Optional[int], tz: Any = None) -> Optional[datetime]:
    ts = _coerce_timestamp_ms(timestamp_ms)
    if ts is None:
        return None
    try:
        # tz=None uses the device's local timezone; tests may pass an explicit tz for determinism.
        return datetime.fromtimestamp(ts / 1000.0, tz=tz) if tz is not None else datetime.fromtimestamp(ts / 1000.0)
    except Exception:
        return None


def _format_last_listened_at(timestamp_ms: Optional[int], tz: Any = None) -> str:
    local = _last_listened_local_datetime(timestamp_ms, tz)
    if local is None:
        return "never"
    month = MONTH_ABBREVIATIONS[local.month - 1]
    hour12 = local.hour % 12 or 12
    suffix = "AM" if local.hour < 12 else "PM"
    return f"{local.day} {month} {hour12}:{local.minute:02d} {suffix}"


def _format_last_listened_at_24(timestamp_ms: Optional[int], tz: Any = None) -> str:
    local = _last_listened_local_datetime(timestamp_ms, tz)
    if local is None:
        return "never"
    month = MONTH_ABBREVIATIONS[local.month - 1]
    return f"{local.day} {month} {local.hour:02d}:{local.minute:02d}"


def _format_idle_text(
    template: str,
    last_listened_at_ms: Optional[int],
    now_ms: int,
    tz: Any = None,
) -> str:
    text = str(template or "")
    text = text.replace("{last_listened_hm}", _format_last_listened_hm(last_listened_at_ms, now_ms))
    text = text.replace("{last_listened_mins}", _format_last_listened_mins(last_listened_at_ms, now_ms))
    text = text.replace("{last_listened_at_24}", _format_last_listened_at_24(last_listened_at_ms, tz))
    text = text.replace("{last_listened_at}", _format_last_listened_at(last_listened_at_ms, tz))
    return text.strip()


def _format_text(template: str, track: Dict[str, str]) -> str:
    text = template.replace("{title}", track["title"])
    text = text.replace("{artist}", track["artist"])
    text = text.replace("{album}", track.get("album", ""))
    return text.strip()


def _normalize_track_part(raw: Any) -> str:
    return " ".join(str(raw or "").lower().replace("’", "'").split())


def _track_log_label(track: Dict[str, Any]) -> str:
    """Short single-line track label for local plugin logs (no usernames or IDs)."""
    title = " ".join(str(track.get("title") or "").split())[:120]
    artist = " ".join(str(track.get("artist") or "").split())[:120]
    if title and artist:
        return f"{title} — {artist}"
    return title or artist or "Unknown track"


def run(
    sdk: Any,
    options: Dict[str, Any],
    log: Optional[Callable[[str], None]] = None,
) -> Dict[str, Any]:
    options = options or {}
    logger = PluginLogger(sdk, log)
    try:
        global _LAST_LOCAL_TRACK, _LAST_AUTO_SIGNATURE, _LAST_AUTO_AT
        global _LOCAL_PLAYBACK_OBSERVED
        username = str(options.get("username") or "").strip()
        style = _style_payload(options)
        visibility = _visibility(options)
        comments_enabled = bool(options.get("comments_enabled", True))
        auto_sync = bool(options.get("_auto_sync", False))
        idle_check = bool(options.get("_idle_check", False))
        allow_lastfm_fallback = bool(options.get("lastfm_fallback", True))
        attach_music = bool(options.get("attach_music", True))
        selected_apps = _selected_apps(options.get("music_apps"))
        now_ms = int(time.time() * 1000)
        last_listened_at_ms = _load_last_listened(sdk)
        host_last_played_at_ms: Optional[int] = None

        source = "lastfm"
        track: Optional[Dict[str, Any]] = None
        recent_scrobble: Optional[Dict[str, Any]] = None
        media_status_known = False
        media_response = None
        try:
            media_response = sdk.media.now_playing()
        except Exception:
            media_response = None
        if isinstance(media_response, dict) and media_response.get("status") == "SUCCESS":
            media_data = media_response.get("data") if isinstance(media_response.get("data"), dict) else {}
            raw_track = media_data.get("track") if isinstance(media_data.get("track"), dict) else None
            host_playing = bool(media_data.get("playing") and raw_track is not None)
            if selected_apps:
                host_last_played_at_ms = _coerce_timestamp_ms(media_data.get("last_played_at_ms"))
            if host_playing and raw_track is not None:
                title = str(raw_track.get("title") or "").strip()
                artist = str(raw_track.get("artist") or "").strip()
                album = str(raw_track.get("album") or "").strip()
                package = str(
                    raw_track.get("package_name")
                    or media_data.get("package_name")
                    or raw_track.get("package")
                    or ""
                ).strip()
                if selected_apps and title and package in selected_apps:
                    track = {
                        "title": title,
                        "artist": artist,
                        "album": album,
                        "now_playing": True,
                        "source": "device",
                        "package_name": package,
                        "app_label": str(raw_track.get("app_label") or media_data.get("app_label") or ""),
                    }
                    source = "device"
                    media_status_known = True
                    _LOCAL_PLAYBACK_OBSERVED = True
                elif selected_apps:
                    logger("Ignoring local media from an unselected app.")
                else:
                    logger("Ignoring local media; no music apps selected.")
            elif media_data.get("media_access") is True and selected_apps:
                # Notification access works and selected music apps are configured;
                # the host confirms nothing is playing, so write the idle note.
                media_status_known = True

        if (
            track is None
            and not (idle_check and selected_apps)
            and not media_status_known
            and allow_lastfm_fallback
        ):
            if not username:
                raise ValueError(
                    "Add your Last.fm username in settings to use the Last.fm fallback."
                )
            if not _live_lookup_due(now_ms):
                logger("Last.fm lookup throttled.")
                return {
                    "ok": True,
                    "action": "notes.create",
                    "status": "SUCCESS",
                    "message": "Last.fm lookup throttled.",
                    "skipped": True,
                    "has_music": False,
                    "has_gif": False,
                    "playing": False,
                }
            global _LAST_LIVE_LOOKUP_AT_MS
            _LAST_LIVE_LOOKUP_AT_MS = now_ms
            if not auto_sync:
                logger("Checking Last.fm…")
            net_response = sdk.net.get_text(_lastfm_feed_url(username, now_ms))
            if not isinstance(net_response, dict) or net_response.get("status") != "SUCCESS":
                error = None
                if isinstance(net_response, dict):
                    error = net_response.get("error_message")
                raise ValueError(str(error or "Could not reach Last.fm."))
            data = net_response.get("data") if isinstance(net_response.get("data"), dict) else {}
            feed_entry = _extract_track(data.get("text"), username=username)
            if feed_entry is not None:
                if feed_entry.get("now_playing"):
                    feed_entry["source"] = "lastfm"
                    track = feed_entry
                else:
                    recent_scrobble = feed_entry

        if track is not None:
            label = _track_log_label(track)
            if source == "device":
                package = str(track.get("package_name") or "").strip()
                suffix = f" [{package}]" if package else ""
                logger(f"Using selected music app now-playing: {label}{suffix}.")
            else:
                logger(f"Using Last.fm now-playing: {label}.")
        elif recent_scrobble is not None:
            logger(
                "Latest Last.fm recent scrobble: "
                + _track_log_label(recent_scrobble)
                + " (updating last-listened time only; not now playing)."
            )
        if track is None:
            if media_status_known:
                logger("Nothing is playing on this device; using the idle note.")
            else:
                logger("No playing track found; using the idle note.")

        loaded_last_listened_at_ms = last_listened_at_ms
        if track is not None and source == "device":
            last_listened_at_ms = now_ms
        elif track is not None and source == "lastfm":
            last_listened_at_ms = now_ms
        elif recent_scrobble is not None:
            published_ms = recent_scrobble.get("published_at_ms")
            if isinstance(published_ms, int) and published_ms > 0:
                last_listened_at_ms = published_ms
        elif host_last_played_at_ms is not None:
            last_listened_at_ms = host_last_played_at_ms

        gif: Optional[Dict[str, Any]] = None
        if track is not None:
            template = str(options.get("playing_text") or "Currently listening to {title} — {artist}")
            text = _format_text(template, track)
            if not text:
                raise ValueError("Add text for when a track is found.")
            color_intent: Any = style if style is not None else "default"
        else:
            mode = str(options.get("idle_mode") or "Text").strip()
            if mode not in IDLE_MODES:
                raise ValueError("Pick a valid idle mode.")
            text = _format_idle_text(
                str(options.get("idle_text") or ""),
                last_listened_at_ms,
                now_ms,
            )
            text_required = mode in ("Text", "Text + GIF", "Text + theme", "Text + GIF + theme")
            use_gif = mode in ("GIF", "Text + GIF", "GIF + theme", "Text + GIF + theme")
            if text_required and not text:
                raise ValueError("Add idle text or change the idle mode.")
            if use_gif:
                gif = _clean_gif(options.get("idle_gif"))
                if gif is None:
                    if auto_sync:
                        # An automatic run without a persisted idle GIF falls back to a text
                        # idle note instead of failing.
                        gif = None
                        if not text:
                            text = _format_idle_text(DEFAULT_IDLE_TEXT, last_listened_at_ms, now_ms)
                    else:
                        raise ValueError("Pick an idle GIF or change the idle mode.")
            if not text and gif is None:
                raise ValueError("Add idle text or pick an idle GIF.")
            color_intent = style if style is not None else ("gif" if gif is not None else "default")

        # Avoid replacing an existing note with an idle note when no selected-app playback has
        # actually been observed (for example after a process restart or cold auto-sync tick).
        # The host's explicit two-minute idle check and manual runs are still honored.
        if (
            auto_sync
            and track is None
            and bool(selected_apps)
            and not idle_check
            and not _LOCAL_PLAYBACK_OBSERVED
            and _LAST_AUTO_SIGNATURE is None
        ):
            if last_listened_at_ms is not None and last_listened_at_ms != loaded_last_listened_at_ms:
                _save_last_listened(sdk, last_listened_at_ms)
            logger("No playback observed yet; skipping idle note update.")
            return {
                "ok": True,
                "action": "notes.create",
                "status": "SUCCESS",
                "message": "Skipped idle update until playback is seen.",
                "skipped": True,
                "has_music": False,
                "has_gif": False,
                "playing": False,
            }

        if source == "device" and track is not None:
            _LAST_LOCAL_TRACK = (
                _normalize_track_part(track.get("title", "")),
                _normalize_track_part(track.get("artist", "")),
            )
        elif (
            auto_sync
            and source == "lastfm"
            and track is not None
            and _LAST_LOCAL_TRACK is not None
        ):
            fallback_key = (
                _normalize_track_part(track.get("title", "")),
                _normalize_track_part(track.get("artist", "")),
            )
            if fallback_key == _LAST_LOCAL_TRACK:
                logger("Ignoring the previous local track from the fallback feed.")
                return {
                    "ok": True,
                    "action": "notes.create",
                    "status": "SUCCESS",
                    "message": "Ignoring previously played local track.",
                    "skipped": True,
                    "has_music": False,
                    "has_gif": False,
                    "playing": True,
                }
            _LAST_LOCAL_TRACK = None

        if last_listened_at_ms is not None and last_listened_at_ms != loaded_last_listened_at_ms:
            _save_last_listened(sdk, last_listened_at_ms)

        if track is not None:
            signature_text = text
        else:
            # Relative idle templates ({last_listened_hm}/{last_listened_mins}) must not trigger
            # a new note write on every poll; refresh is bounded by the 6-hour auto refresh.
            # Static/absolute idle text uses the rendered text so unchanged notes are not
            # rewritten again when only timestamp metadata differs between polls.
            raw_idle_template = str(options.get("idle_text") or "")
            relative_idle = (
                "{last_listened_hm}" in raw_idle_template
                or "{last_listened_mins}" in raw_idle_template
            )
            if relative_idle:
                signature_text = f"idle-relative|{mode}|{raw_idle_template}|{int(last_listened_at_ms or 0)}"
            else:
                signature_text = f"idle-rendered|{mode}|{text}"

        signature_payload = {
            "username": username,
            "selected_apps": selected_apps,
            "source": source,
            "track": track,
            "text": signature_text,
            "style_or_color": style,
            "attach_music": attach_music if track is not None else False,
            "gif": gif,
            "visibility": visibility,
            "comments_enabled": comments_enabled,
            "lastfm_fallback": allow_lastfm_fallback,
        }
        signature = hashlib.sha256(
            json.dumps(signature_payload, sort_keys=True, default=str).encode("utf-8")
        ).hexdigest()
        if (
            auto_sync
            and signature == _LAST_AUTO_SIGNATURE
            and (time.time() - _LAST_AUTO_AT) < _AUTO_REFRESH_SECONDS
        ):
            logger("Note already up to date.")
            return {
                "ok": True,
                "action": "notes.create",
                "status": "SUCCESS",
                "message": "Note already up to date.",
                "skipped": True,
                "has_music": False,
                "has_gif": gif is not None,
                "playing": track is not None,
            }

        music: Optional[Dict[str, Any]] = None
        if track is not None and attach_music:
            logger("Looking for matching music…")
            try:
                music_response = sdk.notes.find_music(
                    title=str(track.get("title") or ""),
                    artist=str(track.get("artist") or ""),
                    album=str(track.get("album") or "").strip() or None,
                )
            except Exception:
                music_response = None
            if isinstance(music_response, dict) and music_response.get("status") == "SUCCESS":
                data = music_response.get("data") if isinstance(music_response.get("data"), dict) else {}
                music = _clean_music(data.get("music"))
            if music is not None:
                logger("Attaching matched music.")
            else:
                logger("No music match found; posting the note without music.")

        if track is not None:
            color = style if style is not None else "default"
        else:
            color = color_intent

        logger("Updating your note…")
        response = sdk.notes.create(
            text=text,
            color=color,
            music=music,
            gif=gif,
            visibility=visibility,
            comments_enabled=comments_enabled,
        )
        status = response.get("status") if isinstance(response, dict) else None
        if status != "SUCCESS":
            error = None
            if isinstance(response, dict):
                error = response.get("error_message")
            error = str(error or "Could not update your note.")
            logger("Could not update your note.")
            return {"ok": False, "action": "notes.create", "status": status, "error": error}
        if auto_sync:
            _LAST_AUTO_SIGNATURE = signature
            _LAST_AUTO_AT = time.time()
        if track is None:
            _LOCAL_PLAYBACK_OBSERVED = False
        logger("Note updated.")
        return {
            "ok": True,
            "action": "notes.create",
            "status": status,
            "response": response,
            "message": "Note updated.",
            "has_music": music is not None,
            "has_gif": gif is not None,
            "playing": track is not None,
        }
    except Exception as exc:
        message = str(exc) or "Plugin error"
        logger("Could not update your note.")
        return {"ok": False, "action": "notes.create", "error": message}
