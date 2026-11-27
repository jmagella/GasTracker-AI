# Milepost

Photo-based gas mileage tracker. Snap the odometer and pump; it reads the numbers, logs the station, and charts MPG and price over time. Data stays on your phone (localStorage); export anytime as CSV.

## Deploy
1. Push this folder to GitHub, import it in Vercel (no build settings needed).
2. In Vercel > Settings > Environment Variables add:
   - `ANTHROPIC_API_KEY` (required, for photo reading)
   - `ACCESS_CODE` (optional passcode so only you can use the endpoint)
3. Open the URL in Safari on your iPhone > Share > Add to Home Screen.

Without the API key, everything still works with manual entry.

## MPG math
Uses the full-tank method: MPG = miles since the last full fill / gallons added since then. Uncheck "Filled to full" for partial fills.
