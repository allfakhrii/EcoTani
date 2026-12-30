from __future__ import annotations

import re
from typing import Any, Optional
import requests

from app.core.config import settings

UUID_PATTERN = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.IGNORECASE
)


def _build_headers(auth_header: Optional[str] = None) -> dict[str, str]:
    api_key = settings.SUPABASE_ANON_KEY or settings.SUPABASE_SECRET_KEY
    headers = {
        "apikey": api_key,
        "Content-Type": "application/json",
    }
    if auth_header:
        headers["Authorization"] = auth_header
    elif settings.SUPABASE_SECRET_KEY:
        headers["Authorization"] = f"Bearer {settings.SUPABASE_SECRET_KEY}"
    elif api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    return headers


def fetch_crop_with_criteria(
    crop_query: str, auth_header: Optional[str] = None
) -> Optional[dict[str, Any]]:
    if not settings.SUPABASE_URL:
        return None
    url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/tanaman"
    params: dict[str, str] = {"select": "*,kriteria_tanaman(*)", "limit": "1"}
    if UUID_PATTERN.match(crop_query):
        params["id"] = f"eq.{crop_query}"
    else:
        params["nama"] = f"ilike.*{crop_query}*"

    res = requests.get(url, headers=_build_headers(auth_header), params=params, timeout=8)
    if not res.ok:
        return None
    rows = res.json()
    return rows[0] if isinstance(rows, list) and rows else None


def fetch_land_by_id(
    land_id: str, auth_header: Optional[str] = None
) -> Optional[dict[str, Any]]:
    if not settings.SUPABASE_URL:
        return None
    url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/lahan"
    params = {"id": f"eq.{land_id}", "select": "*", "limit": "1"}
    res = requests.get(url, headers=_build_headers(auth_header), params=params, timeout=8)
    if not res.ok:
        return None
    rows = res.json()
    return rows[0] if isinstance(rows, list) and rows else None


def fetch_cached_climate_insight(
    land_id: str, auth_header: Optional[str] = None
) -> Optional[dict[str, Any]]:
    if not settings.SUPABASE_URL:
        return None
    url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/climate_insights"
    params = {"lahan_id": f"eq.{land_id}", "select": "*", "limit": "1"}
    res = requests.get(url, headers=_build_headers(auth_header), params=params, timeout=8)
    if not res.ok:
        return None
    rows = res.json()
    return rows[0] if isinstance(rows, list) and rows else None


def upsert_climate_insight(
    payload: dict[str, Any], auth_header: Optional[str] = None
) -> Optional[dict[str, Any]]:
    if not settings.SUPABASE_URL:
        return None
    url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/climate_insights"
    headers = {
        **_build_headers(auth_header),
        "Prefer": "resolution=merge-duplicates,return=representation",
    }
    res = requests.post(
        url, headers=headers, params={"on_conflict": "lahan_id"}, json=payload, timeout=8
    )
    if not res.ok:
        return None
    rows = res.json()
    return rows[0] if isinstance(rows, list) and rows else None
