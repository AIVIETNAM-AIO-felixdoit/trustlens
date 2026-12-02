// On-device transformer: zero-shot scam-tactic classification with Transformers.js (ONNX Runtime Web / WASM)
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.0/dist/transformers.min.js';

env.allowLocalModels = false;

export const MODEL_ID = 'Xenova/mobilebert-uncased-mnli';

// label -> category, weight of evidence
export const AI_LABELS = [
  { label: 'urgent pressure or a threat',              cat: 'urgency',       w: 0.55 },
  { label: 'a request for money or payment',           cat: 'money',         w: 0.8 },
  { label: 'a request for a password or secret code',  cat: 'credentials',   w: 0.9 },
  { label: 'a prize, reward or easy money offer',      cat: 'prize',         w: 0.7 },
  { label: 'a message pretending to be a company',     cat: 'impersonation', w: 0.5 },
  { label: 'a casual chat between friends',           cat: 'normal',        w: 0 },
];

let clf = null;
let loading = null;

export function loadModel(onProgress) {
  if (loading) return loading;
  const files = {};
  loading = pipeline('zero-shot-classification', MODEL_ID, {
    dtype: 'q8',
    progress_callback: (p) => {
      if (p.status === 'progress' && p.total) {
        files[p.file] = [p.loaded, p.total];
        const [l, t] = Object.values(files).reduce((a, [x, y]) => [a[0] + x, a[1] + y], [0, 0]);
        onProgress?.(Math.round((l / t) * 100));
      }
    },
  }).then((p) => { clf = p; return p; });
  return loading;
}

export const isReady = () => !!clf;

export async function classify(text) {
  if (!clf) await loading;
  const input = text.slice(0, 1200);
  const out = await clf(input, AI_LABELS.map(l => l.label), {
    multi_label: true,
    hypothesis_template: 'This message contains {}.',
  });
  const probs = {};
  out.labels.forEach((lab, i) => { probs[lab] = out.scores[i]; });
  const signals = AI_LABELS.map(l => ({ ...l, p: probs[l.label] ?? 0 }));
  const normal = signals.find(s => s.cat === 'normal').p;
  // noisy-OR fusion of scam evidence, discounted by "normal conversation" likelihood
  let notScam = 1;
  for (const s of signals) if (s.w) notScam *= 1 - s.p * s.w;
  const scam = (1 - notScam) * (1 - 0.45 * normal);
  return { signals, normal, score: Math.round(scam * 100) };
}
