# Chat CindyTee 💌

A ChatGPT-style chat app with a warm, validating personality. Installable as an app on any phone or computer (PWA), free to host on Vercel, powered by Google Gemini's free API tier.

## What it does

- Chat interface that works in any browser
- "Install app" on iPhone/Android/desktop — lives on the home screen like a real app
- CindyTee persona: always listens, always validates, warm + a little playful
- Chat history saved locally on the device
- Cartoon mascot of Cindy (floats, bounces when she replies, with a floating heart and sparkle)

## Local dev

Put your key in `.env` (see `.env.example`), then:

```bash
npm run dev
```

Open http://localhost:3000. This serves the app and runs the real chat backend locally. No installs needed.

## Deploy (free)

1. Push this folder to a GitHub repo.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the repo.
3. In project settings → **Environment Variables**, add:
   - `GEMINI_API_KEY` = your free key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
4. Deploy. You'll get a `https://....vercel.app` URL that works everywhere.

## Set her API key

- Free key: https://aistudio.google.com/apikey (sign in with Google, no card needed)
- Default models are `gemini-3.5-flash-lite`, then `gemini-3.1-flash-lite`, then `gemini-3.8-flash`. If one is busy or slow, the next is tried automatically. Override with `GEMINI_MODEL` (comma-separated list).
- Free-tier limits are shown at https://aistudio.google.com/rate-limit and reset daily at midnight Pacific time.
- On the free tier, Google may use chats to improve its products. Adding billing in AI Studio turns that off and raises the limits.

## Customize CindyTee's personality

Edit `api/persona.js` — that's her whole personality in one prompt. Redeploy and she's updated everywhere.

## Mascot

`mascot.png` is CindyTee's cartoon face, cut to a circle with a transparent background (made from `cindy.jpg`, which is git-ignored). It's used in the header and on the welcome screen via the `<template id="cindy-mascot">` in `index.html`. To change her look, replace `mascot.png` with another square PNG with a transparent background. The app icons in `icons/` use the same face.

## Files

| File | Purpose |
|---|---|
| `index.html` | Chat UI + mascot |
| `styles.css` | Red theme, bubbles, animations |
| `app.js` | Chat logic, history, mascot life, service worker |
| `api/chat.js` | Serverless endpoint → Gemini API |
| `api/persona.js` | CindyTee's personality prompt |
| `dev.mjs` | Local test server (`npm run dev`) |
| `manifest.webmanifest` + `sw.js` | Makes it installable (PWA) |
| `mascot.png` | CindyTee's face (circle, transparent background) |
| `icons/` | App icons for home screens |
