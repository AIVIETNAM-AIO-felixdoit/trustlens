# 🛡️ TrustLens: See through scams before they see you

TrustLens is an AI scam shield for the people scammers target most: elderly parents and grandparents, and students far from home. Paste a suspicious text or drop a screenshot. TrustLens scores the risk, **highlights every red flag inside the message**, and explains it in plain language.

🌐 **Live demo:** https://trustlens-lime.vercel.app/

▶️ **Demo video:** https://youtu.be/ayTKipYnePU

[![TrustLens demo](video/TrustLens_thumbnail.png)](https://youtu.be/ayTKipYnePU)

## Features
- **Risk score + highlighted red flags**: urgency, payment requests, OTP/password requests, prizes, fake jobs, impersonation, secrecy, "Hi Mum" family scripts
- **Link inspection**: lookalike domains (`n0rthbank`), brand-in-wrong-domain, risky TLDs, shorteners, raw IPs, punycode
- **Screenshot OCR**: reads text from screenshots in the browser
- **AI Assistant (LLM)**: explains the result and answers follow-ups ("I already clicked, what now?") in the user's language
- **Vietnamese support**, **read-aloud** for elderly users, **one-tap family warning**
- **Scam Dojo**: an 8-round training game to build scam-spotting instincts

## How it works
| Layer | Technology |
|---|---|
| Zero-shot scam-tactic classifier | `Xenova/mobilebert-uncased-mnli` via Transformers.js (ONNX Runtime Web / WASM), runs **on device** |
| OCR | Tesseract.js (LSTM), runs **on device** |
| Fraud-pattern engine | 60+ English & Vietnamese patterns + URL heuristics (`js/rules.js`) |
| Score fusion | Gated fusion of transformer evidence (noisy-OR) and pattern evidence (`js/app.js`) |
| AI Assistant | OpenRouter LLM (default: free `nvidia/nemotron-3-ultra-550b-a55b:free`, falls back to Gemma 4) behind a serverless proxy (`api/chat.js`) |

**Privacy:** scoring never leaves the device. The assistant is opt-in and clearly says it sends the message to a cloud model. The API key stays on the server.

## Run locally
```bash
cp .env.example .env      # add your OPENROUTER_API_KEY
npm start                 # http://localhost:3000
```
No build step and no dependencies (Node 18+). Without a key, everything except the assistant still works.

## Deploy (Vercel)
Import the repo in Vercel, add the `OPENROUTER_API_KEY` environment variable, and deploy. `api/chat.js` becomes the serverless function automatically.

## Project structure
```
index.html, css/style.css     UI
js/app.js                     analysis flow, fusion, rendering
js/ai.js                      on-device transformer (Transformers.js)
js/rules.js                   fraud-pattern + URL engine
js/assistant.js               streaming LLM chat UI
js/dojo.js                    Scam Dojo game
api/chat.js                   serverless LLM proxy (OpenRouter)
server.js                     local dev server
video/                        promo video pipeline (Playwright + ffmpeg + edge-tts)
```

Built for the ML Empowerment Build Challenge 4.0. TrustLens is an educational aid. When in doubt, contact the organization through its official number.
