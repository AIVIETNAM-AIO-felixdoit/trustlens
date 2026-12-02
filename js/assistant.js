// TrustLens AI Assistant: streams LLM explanations from the /api/chat serverless proxy
const $ = (s) => document.querySelector(s);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function md(s) {
  const lines = esc(s).split('\n');
  let html = '', inList = false;
  for (const raw of lines) {
    const line = raw.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
    const li = line.match(/^\s*(?:[-•*]|\d+\.)\s+(.*)/);
    if (li) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${li[1]}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    if (line.trim()) html += `<p>${line}</p>`;
  }
  return html + (inList ? '</ul>' : '');
}

let ctx = null, history = [], busy = false, available = false;

export async function initAssistant() {
  try {
    const r = await fetch('api/chat');
    const j = await r.json();
    available = !!j.ok;
    if (j.model) $('#assistModel').textContent = `${j.model} · explains in your language`;
  } catch { available = false; }

  $('#assistGo').addEventListener('click', () => ask(null));
  document.querySelectorAll('#chatChips [data-q]').forEach((b) => b.addEventListener('click', () => ask(b.dataset.q)));
  $('#chatForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (v) { $('#chatIn').value = ''; ask(v); } });
}

export function setContext(c) {
  ctx = c; history = [];
  $('#assist').classList.toggle('hidden', !available);
  $('#chat').innerHTML = ''; $('#chat').classList.add('hidden');
  $('#chatTools').classList.add('hidden');
  $('#assistGo').classList.remove('hidden'); $('#assistGo').disabled = false;
}

function bubble(role, html) {
  const d = document.createElement('div');
  d.className = 'msg ' + (role === 'user' ? 'me' : 'ai');
  d.innerHTML = html;
  $('#chat').appendChild(d);
  $('#chat').scrollTop = $('#chat').scrollHeight;
  return d;
}

async function ask(question) {
  if (busy || !ctx) return;
  busy = true;
  $('#assistGo').classList.add('hidden');
  $('#chat').classList.remove('hidden');
  if (question) { history.push({ role: 'user', content: question }); bubble('user', esc(question)); }
  const out = bubble('assistant', '<span class="thinking"><i></i><i></i><i></i></span>');
  let text = '';
  try {
    const r = await fetch('api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: ctx, messages: history }),
    });
    if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error || 'Assistant unavailable');
    const reader = r.body.getReader(), dec = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) {
        if (!l.startsWith('data:')) continue;
        const data = l.slice(5).trim();
        if (data === '[DONE]') continue;
        try { const j = JSON.parse(data); const d = j.choices?.[0]?.delta?.content; if (d) { text += d; out.innerHTML = md(text) + '<span class="caret"></span>'; $('#chat').scrollTop = $('#chat').scrollHeight; } } catch {}
      }
    }
    out.innerHTML = md(text || 'Sorry, I could not answer that.');
    history.push({ role: 'assistant', content: text });
    if (history[0]?.role !== 'user') history.unshift({ role: 'user', content: 'Explain this result to me in simple words: is it a scam, why, and what should I do now?' });
  } catch (e) {
    out.innerHTML = `⚠️ ${esc(e.message)}`;
  } finally {
    busy = false;
    $('#chatTools').classList.remove('hidden');
  }
}
