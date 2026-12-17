# OddsHub

Dark, responsive soccer odds dashboard powered by OpticOdds API v3.

## Requirements
- Python 3.11+
- An OpticOdds API key

## Run locally
1. Create and activate a virtual environment.
2. Install dependencies: `pip install -r requirements.txt`
3. Copy `.env.example` to `.env` and set `OPTICODDS_API_KEY`.
4. Start the server: `uvicorn app.main:app --reload`
5. Open http://127.0.0.1:8000

The browser talks only to the FastAPI backend. The OpticOdds key is never sent to the browser.

## API integration notes
The backend proxies requests to OpticOdds and normalizes common response shapes for the UI. OpticOdds endpoint paths and query parameters can vary by API plan/version; check your account's current v3 documentation and adjust `app/opticodds.py` if necessary. No sample or fabricated odds are displayed: an empty state is shown when the API returns no fixtures/markets.

## Security
- Keep `.env` private. Never commit real API keys.
- Configure `OPTICODDS_API_KEY` as a deployment secret in production.
- Restrict CORS before exposing the service publicly.
- Add authentication/rate limiting before offering this dashboard to multiple users.
