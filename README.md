# Audio Companion

The product app lives at the repository root. The separate `exploratory-audio/` folder is an interaction prototype and is not part of this app.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Upload an MP3 to enter the listening room. A timestamped WebVTT transcript and episode metadata JSON are optional. Files are read locally in the browser for this UI build; there is no backend, transcript generation, visual generation, or AI agent connected yet. The canvas stays empty until real visual moments are supplied by that integration.

The optional metadata JSON accepts `title`, `creator`, `language`, and `chapters`. Each chapter has a numeric `start` time in seconds and a `title`.
