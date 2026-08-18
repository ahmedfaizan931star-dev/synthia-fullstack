# Synthia // Procedural Ambient Soundscape Orchestrator

A production-grade full-stack Web Audio synthesis platform powered by HTML5, CSS3, JavaScript DSP, and Node.js Serverless Functions configured for 100% free hosting on Vercel.

---

## 🌟 Architecture & Features

- **Frontend**: High-precision Web Audio API oscillator bank (Sine, Triangle, Sawtooth), Biquad lowpass filtering, LFO modulation, Pink Noise atmospheric texture, and stereo delay feedback network.
- **Canvas Visualizer**: 60 FPS real-time audio FFT spectrum frequency visualizer, oscilloscope waveform, and particle galaxy bursting on touch harmonic drift.
- **Backend**: Node.js serverless functions under `/api/` handling procedural mood compilation, presets storage, telemetry stats, and likes.
- **Keyboard & Touch Input**: Melodic keyboard pads mapped to keys `A-K` with real-time polyphonic note triggering.
- **Vercel Ready**: Pre-configured `vercel.json` and standalone `server.js`.

---

## 🚀 Quickstart Local Run

```bash
# Run with native Node.js
node server.js

# Open in browser
# http://localhost:3000
```

---

## 📡 API Endpoints

- `GET /api/presets` — Retrieve saved community atmospheric soundscapes.
- `POST /api/presets` — Save a custom synthesized preset or register a like/upvote.
- `POST /api/synthesize` — Natural language mood prompt compiler that returns mathematical DSP audio coefficients.
- `GET /api/stats` — Real-time telemetry and engine uptime stats.
