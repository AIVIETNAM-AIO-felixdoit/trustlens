import { analyzeRules, highlightHTML, CATEGORIES } from './rules.js';
import { loadModel, classify, isReady } from './ai.js';
import { initDojo } from './dojo.js';
import { initAssistant, setContext } from './assistant.js';

const $ = (s) => document.querySelector(s);
const SAMPLES = {
  bank: `NORTHBANK ALERT: Unusual sign-in detected on your account. Your account will be suspended within 24 hours. Verify your identity immediately at http://n0rthbank-verify.top/login and confirm your OTP code to keep access.`,
  parcel: `QuickShip: Your parcel is on hold at our depot due to an unpaid customs fee of $2.99. Pay within 12 hours or it will be returned: bit.ly/qs-redeliver`,
  job: `Hi! I'm Linda, recruiter from a digital agency. We have a part-time job for you: like videos on TikTok and earn up to $300 per day. No experience needed! Daily pay, small registration fee of $50 to start. Reply YES.`,
  family: `Hi Mum, this is my new number, I broke my phone 😩 I need help urgently, I have to pay a bill today and my bank app is locked. Can you transfer $850? I'll pay you back tomorrow. Please don't tell Dad yet.`,
  legit: `Hey! Are we still on for dinner at 7 tonight? I booked a table at the Thai place near campus. Let me know if you're running late 🙂`,
  vi: `[THÔNG BÁO] Tài khoản ngân hàng của quý khách sẽ bị khóa trong vòng 2 giờ do chưa cập nhật thông tin. Vui lòng truy cập vietcombank-xacthuc.xyz và nhập mã OTP để xác minh tài khoản.`,
};

/* ---------- AI model ---------- */
const chip = $('#aiChip'), status = $('#aiStatus');
loadModel((pct) => { status.textContent = `AI engine: loading ${pct}%`; })
  .then(() => { chip.classList.add('ready'); status.textContent = 'AI engine ready · on-device'; })
  .catch((e) => { console.error(e); status.textContent = 'AI offline · pattern engine only'; });

/* ---------- tabs ---------- */
let mode = 'text';
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
  mode = t.dataset.tab;
  $('#tab-text').classList.toggle('hidden', mode !== 'text');
  $('#tab-image').classList.toggle('hidden', mode !== 'image');
}));
document.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', () => {
  $('#msg').value = SAMPLES[b.dataset.sample];
  $('#msg').focus();
}));

/* ---------- screenshot OCR ---------- */
let imageSrc = null;
const drop = $('#drop'), file = $('#file');
function setImage(src) {
  imageSrc = src;
  $('#preview').src = src;
  $('#preview').classList.remove('hidden');
  $('#dropInner').classList.add('hidden');
  $('#ocrStatus').textContent = 'Screenshot ready. Press Analyze.';
}
file.addEventListener('change', () => { const f = file.files[0]; if (f) setImage(URL.createObjectURL(f)); });
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) setImage(URL.createObjectURL(f)); });
$('#sampleShot').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); setImage('samples/scam-sms.png'); });

async function runOCR() {
  $('#scanline').classList.remove('hidden');
  $('#ocrStatus').textContent = 'Reading text with on-device OCR…';
  try {
    const { data } = await Tesseract.recognize(imageSrc, 'eng', {
      logger: (m) => { if (m.status === 'recognizing text') $('#ocrStatus').textContent = `OCR neural net reading… ${Math.round(m.progress * 100)}%`; },
    });
    const text = data.text.replace(/\n{2,}/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
    $('#ocrStatus').textContent = `✓ Extracted ${text.split(/\s+/).length} words from the screenshot`;
    return text;
  } finally { $('#scanline').classList.add('hidden'); }
}

/* ---------- analysis ---------- */
const btn = $('#analyzeBtn');
btn.addEventListener('click', analyze);
$('#msg').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) analyze(); });

let last = null;
async function analyze() {
  let text = '';
  btn.classList.add('loading');
  btn.querySelector('span').textContent = 'Analyzing…';
  try {
    if (mode === 'image') {
      if (!imageSrc) return toast('Add a screenshot first');
      text = await runOCR();
    } else {
      text = $('#msg').value.trim();
    }
    if (!text) return toast('Paste a message first');

    const rules = analyzeRules(text);
    let ai = null;
    if (isReady() || chip.classList.contains('ready')) {
      try { ai = await classify(text); } catch (e) { console.error(e); }
    } else {
      btn.querySelector('span').textContent = 'Waiting for AI model…';
      try { ai = await Promise.race([classify(text), new Promise((r) => setTimeout(() => r(null), 15000))]); } catch {}
    }
    const score = fuse(rules, ai);
    last = { text, rules, ai, score };
    render(last);
  } finally {
    btn.classList.remove('loading');
    btn.querySelector('span').textContent = 'Analyze with AI';
  }
}

function fuse(rules, ai) {
  if (!ai) return rules.score;
  // the language model is trusted fully only when the pattern engine finds concrete evidence
  const gate = rules.score >= 15 ? 1 : rules.score > 0 ? 0.6 : 0.35;
  let s = 0.55 * rules.score + 0.45 * ai.score * gate;
  if (rules.score >= 60) s = Math.max(s, rules.score * 0.95);       // strong hard evidence
  if (rules.score < 10 && ai.normal > 0.6) s = Math.min(s, 15);      // clearly normal chat
  return Math.max(1, Math.min(99, Math.round(s)));
}

function verdictOf(score) {
  if (score >= 65) return { cls: 'danger', label: '🚨 High-risk scam', color: '#f43f5e', line: 'Do not reply, click or pay. This message matches several known scam tactics.' };
  if (score >= 30) return { cls: 'warn', label: '⚠️ Suspicious', color: '#fbbf24', line: 'Some warning signs. Verify through an official channel before acting.' };
  return { cls: 'safe', label: '✅ Looks safe', color: '#34d399', line: 'No strong scam signals found. Stay alert if anything feels off.' };
}

function render({ text, rules, ai, score }) {
  $('#emptyState').classList.add('hidden');
  const rep = $('#report');
  rep.classList.add('hidden'); void rep.offsetWidth; rep.classList.remove('hidden');

  const v = verdictOf(score);
  const arc = $('#gArc');
  arc.style.stroke = v.color; arc.style.color = v.color;
  arc.style.strokeDashoffset = 527.8;
  requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.strokeDashoffset = 527.8 * (1 - score / 100); }));
  countUp($('#gNum'), score);
  const vd = $('#verdict'); vd.className = 'verdict ' + v.cls; vd.textContent = v.label;
  $('#verdictLine').textContent = v.line;

  $('#highlight').innerHTML = highlightHTML(text, rules.hits);

  // AI signals
  const sig = $('#signals');
  if (ai) {
    sig.innerHTML = ai.signals.map((s) => {
      const pct = Math.round(s.p * 100);
      const cls = s.cat === 'normal' ? 'cool' : pct >= 60 ? 'hot' : '';
      const name = s.cat === 'normal' ? '💬 Normal conversation' : `${CATEGORIES[s.cat].icon} ${CATEGORIES[s.cat].name}`;
      return `<div class="sig"><div class="sig-top"><span>${name}</span><b>${pct}%</b></div><div class="bar"><i class="${cls}" data-w="${pct}"></i></div></div>`;
    }).join('') + `<p class="muted" style="margin-top:4px">MobileBERT zero-shot · fused AI score <b>${ai.score}</b> + pattern score <b>${rules.score}</b></p>`;
    requestAnimationFrame(() => requestAnimationFrame(() => sig.querySelectorAll('.bar i').forEach((i) => { i.style.width = i.dataset.w + '%'; })));
  } else {
    sig.innerHTML = '<p class="muted">AI model still loading. Showing the pattern engine result only.</p>';
  }

  // links
  $('#links').innerHTML = rules.links.length ? rules.links.map((l) => l.flags.length
    ? `<div class="link-item"><code>${escape(l.url)}</code><ul>${l.flags.map((f) => `<li>${escape(f)}</li>`).join('')}</ul></div>`
    : `<div class="link-item ok"><code>${escape(l.url)}</code><ul><li>No phishing traits detected</li></ul></div>`).join('')
    : '<p class="muted">No links found in this message.</p>';

  // reasons
  const cats = new Set(Object.keys(rules.cats));
  if (ai) ai.signals.forEach((s) => { if (s.cat !== 'normal' && s.p > 0.75 && rules.score >= 20) cats.add(s.cat); });
  const reasons = [...cats].map((c) => `<li><i>${CATEGORIES[c].icon}</i><div><b>${CATEGORIES[c].name}</b><span>${CATEGORIES[c].why}</span></div></li>`);
  $('#reasons').innerHTML = reasons.length ? reasons.join('') : '<li><i>✅</i><div><b>No scam tactics detected</b><span>The message reads like normal conversation.</span></div></li>';

  $('#advice').innerHTML = adviceFor(cats, score).map((a) => `<li>${a}</li>`).join('');
  last.cats = cats; last.verdict = v;
  setContext({
    text, score, verdict: v.label.replace(/^\W+/, ''),
    tactics: [...cats].map((c) => CATEGORIES[c].name),
    links: rules.links.map((l) => ({ url: l.url, flags: l.flags })),
    signals: ai ? ai.signals.map((s) => ({ name: s.cat === 'normal' ? 'Normal conversation' : CATEGORIES[s.cat].name, p: s.p })) : [],
  });
  if (window.innerWidth < 960) $('#result').scrollIntoView({ behavior: 'smooth' });
}

function adviceFor(cats, score) {
  if (score < 30) return ['No action needed. Reply as normal.', 'If the sender later asks for money or codes, check again.'];
  const a = [];
  if (cats.has('link')) a.push('<b>Don\'t tap the link.</b> Type the official website address yourself.');
  if (cats.has('credentials')) a.push('<b>Never share OTP codes or passwords</b>, not even with "bank staff".');
  if (cats.has('money')) a.push('<b>Don\'t send money or gift cards.</b> Pause and verify first.');
  if (cats.has('family')) a.push('<b>Call your relative on their old, known number</b> to confirm it\'s really them.');
  if (cats.has('impersonation')) a.push('Contact the organization using the number <b>on their official website or your card</b>.');
  a.push('Block the sender and report the message as spam/scam.');
  a.push('Already paid or shared details? <b>Call your bank immediately</b> and report it to the police.');
  return a;
}

function countUp(el, to) {
  const t0 = performance.now(), d = 1100;
  const step = (t) => { const k = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- read aloud & share ---------- */
$('#speakBtn').addEventListener('click', () => {
  if (!last) return;
  speechSynthesis.cancel();
  const parts = [`TrustLens verdict: ${last.verdict.label.replace(/[^\w\s-]/g, '')}. Risk score ${last.score} out of 100.`, last.verdict.line];
  [...last.cats].slice(0, 3).forEach((c) => parts.push(`${CATEGORIES[c].name}. ${CATEGORIES[c].why}`));
  const u = new SpeechSynthesisUtterance(parts.join(' '));
  u.rate = 0.92;
  speechSynthesis.speak(u);
  toast('🔊 Reading the report aloud');
});
$('#shareBtn').addEventListener('click', async () => {
  if (!last) return;
  const msg = `⚠️ TrustLens check: "${last.text.slice(0, 90)}…" scored ${last.score}/100 (${last.verdict.label.replace(/^\W+/, '')}). Red flags: ${[...last.cats].map((c) => CATEGORIES[c].name).join(', ') || 'none'}. Don't click links or send money. Verify via official channels.`;
  try { if (navigator.share) await navigator.share({ text: msg }); else { await navigator.clipboard.writeText(msg); toast('📋 Warning copied. Paste it in your family chat'); } }
  catch { toast('📋 Warning ready to share'); }
});

let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600); }

initDojo((text) => analyzeRules(text));
initAssistant();
window.TrustLens = { SAMPLES, analyze };
