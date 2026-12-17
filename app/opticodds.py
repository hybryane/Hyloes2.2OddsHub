import os
from typing import Any
import httpx

BASE_URL = os.getenv("OPTICODDS_BASE_URL", "https://api.opticodds.com/api/v3").rstrip("/")
API_KEY = os.getenv("OPTICODDS_API_KEY", "")

class OpticOddsError(Exception):
    pass

async def get_data(path: str, params: dict[str, Any] | None = None) -> Any:
    if not API_KEY:
        raise OpticOddsError("OPTICODDS_API_KEY is not configured on the server.")
    headers = {"X-Api-Key": API_KEY, "Accept": "application/json"}
    async with httpx.AsyncClient(timeout=25) as client:
        response = await client.get(f"{BASE_URL}/{path.lstrip('/')}", headers=headers, params=params or {})
    if response.is_error:
        detail = response.text[:500]
        raise OpticOddsError(f"OpticOdds returned HTTP {response.status_code}: {detail}")
    return response.json()

def rows(payload: Any) -> list[dict]:
    """Extract a list from common API envelope shapes without inventing data."""
    if isinstance(payload, list):
        return [x for x in payload if isinstance(x, dict)]
    if isinstance(payload, dict):
        for key in ("data", "results", "sports", "fixtures", "odds", "markets", "sportsbooks"):
            value = payload.get(key)
            if isinstance(value, list):
                return [x for x in value if isinstance(x, dict)]
            if isinstance(value, dict):
                nested = rows(value)
                if nested:
                    return nested
    return []

def value(obj: dict, *keys, default=""):
    for key in keys:
        val = obj.get(key)
        if val is not None and val != "":
            return val
    return default
