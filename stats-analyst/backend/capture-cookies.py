#!/usr/bin/env python3
# One-time helper: opens a real (headful) browser to sofascore.com so you can clear
# Cloudflare, then saves the FULL browser session — including HttpOnly cookies like
# cf_clearance that document.cookie cannot see — to backend/cookies.json.
#
# Usage:
#   cd stats-analyst/backend
#   python capture-cookies.py
# A Chromium window opens on sofascore.com. Wait until the site loads normally
# (solve any "Verify you are human" check), then press Enter in this terminal.
import asyncio
import json
from pathlib import Path

from playwright.async_api import async_playwright

OUT = Path(__file__).resolve().parent / "cookies.json"
START_URL = "https://www.sofascore.com/"


async def main():
    # Launch headful, let the user pass Cloudflare, then persist storage_state to cookies.json.
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context()
        page = await context.new_page()
        await page.goto(START_URL)
        print(f"\nA browser window opened at {START_URL}.")
        print("Browse until the site loads normally (solve any Cloudflare check),")
        print("then come back here and press Enter to save the session.")
        await asyncio.get_event_loop().run_in_executor(None, input)
        state = await context.storage_state()
        OUT.write_text(json.dumps(state, indent=2), encoding="utf-8")
        print(f"\nSaved {len(state.get('cookies', []))} cookies to {OUT}")
        print("The backend will now use these for SofaScore requests.")
        print("Note: cf_clearance expires in ~30 min to a few hours — re-run this when requests start 403ing again.")
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
