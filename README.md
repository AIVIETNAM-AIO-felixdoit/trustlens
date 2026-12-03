<div align="center">

# TrustLens

**See through scams before they see you.**

An AI scam shield for the people scammers target most: elderly parents and grandparents, and students far from home.

[![Live demo](https://img.shields.io/badge/Live_demo-trustlens--lime.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://trustlens-lime.vercel.app/)
[![Demo video](https://img.shields.io/badge/Demo_video-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/ayTKipYnePU)

![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Transformers.js](https://img.shields.io/badge/Transformers.js-3.7-FFD21E?logo=huggingface&logoColor=black)
![ONNX Runtime Web](https://img.shields.io/badge/ONNX_Runtime-Web-005CED?logo=onnx&logoColor=white)
![Tesseract.js](https://img.shields.io/badge/OCR-Tesseract.js-3A7BD5)
![OpenRouter](https://img.shields.io/badge/LLM-Nemotron_3_via_OpenRouter-76B900?logo=nvidia&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)
![No build step](https://img.shields.io/badge/build_step-none-blueviolet)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Hackathon](https://img.shields.io/badge/ML_Empowerment-Build_Challenge_4.0-6D5CFF)

<a href="https://youtu.be/ayTKipYnePU"><img src="video/TrustLens_thumbnail_v2.png" alt="Watch the TrustLens demo" width="720"></a>

</div>

## What it does

Paste a suspicious text or drop a screenshot. TrustLens scores the risk, **highlights every red flag inside the message**, and explains it in plain language.

- **Risk score and highlighted red flags**: urgency, payment requests, OTP or password requests, prizes, fake jobs, impersonation, secrecy, "Hi Mum" family scripts
- **Link inspection**: lookalike domains (`n0rthbank`), a brand on the wrong domain, risky TLDs, shorteners, raw IPs, punycode
- **Screenshot OCR**: reads text from screenshots in the browser
- **AI assistant**: explains the result and answers follow-ups ("I already clicked, what now?") in the user's language
- **Vietnamese support**, **read-aloud** for elderly users, **one-tap family warning**
- **Scam Dojo**: an 8-round game that trains scam-spotting instincts

## Screenshots

| Scam detected | AI assistant |
|---|---|
| ![Scam result](video/gallery/2_scam_result.png) | ![AI assistant](video/gallery/4_ai_assistant.png) |
| **Vietnamese message** | **Scam Dojo** |
| ![Vietnamese](video/gallery/5_vietnamese.png) | ![Scam Dojo](video/gallery/6_scam_dojo.png) |

## How it works

| Layer | Technology |
|---|---|
| Zero-shot scam-tactic classifier | `Xenova/mobilebert-uncased-mnli` (q8) via Transformers.js and ONNX Runtime Web, runs **on device** |
| OCR | Tesseract.js (LSTM), runs **on device** |
| Fraud-pattern engine | 17 bilingual (EN + VI) pattern families in 9 weighted tactic categories, plus URL heuristics with lookalike detection (`js/rules.js`) |
| Score fusion | Noisy-OR over transformer evidence, gated by pattern evidence, damped by a "normal conversation" signal (`js/app.js`) |
| AI assistant | Free OpenRouter models (`nvidia/nemotron-3-ultra-550b-a55b:free`, falling back to Gemma 4), streamed over SSE through a serverless proxy (`api/chat.js`) |

**Privacy:** scoring never leaves the device. The assistant is opt-in and clearly says it sends the message to a cloud model. The API key stays on the server, and the proxy rate-limits each IP and caps input size.

## Run locally

```bash
cp .env.example .env      # add your OPENROUTER_API_KEY
npm start                 # http://localhost:3000
```

No build step and no dependencies (Node 18+). Without a key, everything except the assistant still works.

## Deploy on Vercel

Import the repo, choose the **Other** framework preset, add the `OPENROUTER_API_KEY` environment variable, and deploy. `api/chat.js` becomes a serverless function automatically.

## Project structure

```
index.html, css/style.css     UI
js/app.js                     analysis flow, score fusion, rendering
js/ai.js                      on-device transformer (Transformers.js)
js/rules.js                   fraud-pattern and URL engine
js/assistant.js               streaming LLM chat UI
js/dojo.js                    Scam Dojo game
api/chat.js                   serverless LLM proxy (OpenRouter)
server.js                     local dev server
video/                        promo video pipeline (Playwright, ffmpeg, edge-tts)
```

## License

[MIT](LICENSE) © 2026 Nguyen Vo Duy Tuan

---

Built for the ML Empowerment Build Challenge 4.0. TrustLens is an educational aid: when in doubt, contact the organization through its official number.
