# Billit

Billit is a cross-platform iOS and Android receipt-splitting app built with Expo, React Native, Expo Router, Zustand, and NativeWind.

It is branded from the provided SplitBill SA specification as **Billit**.

## Features included

- Home/start session screen with diner chips
- Receipt scanner screen using `expo-camera`
- Photo library import using `expo-image-picker`
- Gemini 2.5 Flash-Lite receipt extraction through a private Cloud Run endpoint
- Consistent receipt JSON for item claiming
- Claim/share item screen
- Manual entry fallback
- Tip selection with even/proportional tip modes
- Per-person summary screen
- WhatsApp deep-link sharing
- Clipboard copying
- SnapScan and Ozow deep-link placeholders
- ZAR formatting and 15% VAT constant

## Run locally

```bash
npm install
cp .env.example .env
npm run start
```

Add your deployed receipt AI endpoint in `.env`:

```bash
EXPO_PUBLIC_RECEIPT_AI_ENDPOINT=https://your-cloud-run-url.run.app
```

The Cloud Run function should keep `GEMINI_API_KEY` as a server-side environment variable and return receipt JSON from the endpoint.

## Important production notes

For production, keep `GEMINI_API_KEY` only in Cloud Run. The mobile app should only receive `EXPO_PUBLIC_RECEIPT_AI_ENDPOINT`.

The SnapScan and Ozow links are placeholders. Replace them with your merchant-approved payment URLs or SDK integration before release.

## Project structure

```text
app/
  _layout.tsx
  index.tsx
  scan.tsx
  claim.tsx
  tip.tsx
  summary.tsx
  manual.tsx
src/
  components/
  constants/
  store/
  types/
  utils/
```
