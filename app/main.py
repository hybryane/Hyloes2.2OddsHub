import os
from pathlib import Path
from typing import Any
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

load_dotenv()
from .opticodds import get_data, rows, value, OpticOddsError

app = FastAPI(title="OddsHub API", version="1.0.0")
STATIC = Path(__file__).parent / "static"
app.mount("/static", StaticFiles(directory=STATIC), name="static")

@app.get("/", response_class=HTMLResponse)
async def home():
    return (STATIC / "index.html").read_text(encoding="utf-8")

@app.get("/api/health")
async def health():
    return {"status": "ok", "api_key_configured": bool(os.getenv("OPTICODDS_API_KEY"))}

async def proxy(path: str, params: dict[str, Any] | None = None):
    try:
        return await get_data(path, params)
    except OpticOddsError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Unable to contact OpticOdds: {exc}")

@app.get("/api/sports")
async def sports():
    return await proxy("sports")

@app.get("/api/leagues")
async def leagues(sport: str = Query("soccer")):
    return await proxy("leagues", {"sport": sport})

@app.get("/api/sportsbooks")
async def sportsbooks():
    return await proxy("sportsbooks")

@app.get("/api/fixtures/active")
async def active_fixtures(sport: str = Query("soccer"), league: str | None = None):
    params = {"sport": sport}
    if league:
        params["league"] = league
    return await proxy("fixtures/active", params)

@app.get("/api/markets")
async def markets(sport: str = Query("soccer")):
    return await proxy("markets", {"sport": sport})

@app.get("/api/fixtures/odds")
async def fixture_odds(fixture_id: str = Query(...), sportsbook: str | None = None):
    params = {"fixture_id": fixture_id}
    if sportsbook:
        params["sportsbook"] = sportsbook
    return await proxy("fixtures/odds", params)

@app.get("/api/dashboard")
async def dashboard(sport: str = Query("soccer")):
    # Fetch independently so one unsupported optional endpoint does not hide the others.
    endpoints = {
        "sports": ("sports", {}),
        "leagues": ("leagues", {"sport": sport}),
        "sportsbooks": ("sportsbooks", {}),
        "fixtures": ("fixtures/active", {"sport": sport}),
        "markets": ("markets", {"sport": sport}),
    }
    result = {}
    for key, (path, params) in endpoints.items():
        try:
            result[key] = await get_data(path, params)
        except Exception as exc:
            result[key] = {"_error": str(exc)}
    return result
