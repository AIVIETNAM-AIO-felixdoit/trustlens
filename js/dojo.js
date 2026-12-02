// Scam Dojo: a quick training game to build scam-spotting instincts
const ROUNDS = [
  { from: '+1 (803) 555-0142', via: 'SMS', av: '#', scam: true,
    msg: 'QuickShip: We could not deliver your package. Reschedule now and pay the $1.50 redelivery fee: quickship-redeliver.click',
    why: 'Unexpected fee + risky ".click" domain + urgency. Couriers don\'t text you payment links for tiny fees.' },
  { from: 'Mai (roommate)', via: 'Zalo', av: 'M', scam: false,
    msg: 'Can you grab milk on the way home? I\'ll send you the money tonight 😊',
    why: 'Known contact, normal request, no link, no pressure. Everyday conversation.' },
  { from: 'Northbank Security', via: 'SMS', av: 'N', scam: true,
    msg: 'Northbank: a payment of $749.00 is pending. If this was not you, call our fraud team and read them the 6-digit code we just sent.',
    why: 'No bank will EVER ask you to read out a one-time code. That code is the key to your account.' },
  { from: 'Campus Library', via: 'Email', av: 'L', scam: false,
    msg: 'Reminder: "Intro to Machine Learning" is due back on Friday. You can renew it in the library app.',
    why: 'No link to click, no payment, no urgency trick. It points you to the official app you already use.' },
  { from: 'Unknown', via: 'WhatsApp', av: '?', scam: true,
    msg: 'Hi Dad, I dropped my phone in water, this is my new number. Can you help me pay a bill today? I\'ll explain later, please don\'t call, my mic is broken.',
    why: 'Classic "new number" family scam. "Don\'t call" prevents you from verifying. Call the old number!' },
  { from: 'HR Team · GlobalTalent', via: 'Telegram', av: 'G', scam: true,
    msg: 'Congratulations! You were selected for a remote job: rate hotels online, earn $200-$500 daily. No experience required. Pay a $30 activation deposit to start.',
    why: 'Task scam: easy money + "selected" without applying + paying to get a job. Real employers pay you, not the reverse.' },
  { from: 'Dr. Tran\'s Clinic', via: 'SMS', av: 'T', scam: false,
    msg: 'Your appointment is confirmed for Tue 9:30 AM. Reply C to confirm or call the clinic to reschedule.',
    why: 'Expected appointment, no link, no money, no secrets requested.' },
  { from: 'Tax Refund Office', via: 'Email', av: 'R', scam: true,
    msg: 'You are eligible for a tax refund of $412.80. Claim your refund before midnight by verifying your card details at www.tax-refund-claim.info',
    why: 'Tax offices don\'t collect card details via email links. Deadline + money bait + suspicious domain.' },
];

export function initDojo(score) {
  const $ = (s) => document.querySelector(s);
  let i = 0, pts = 0;
  const show = () => {
    const r = ROUNDS[i];
    $('#dojoRound').textContent = `Round ${i + 1} / ${ROUNDS.length}`;
    $('#dojoScore').textContent = `Score ${pts}`;
    $('#dojoBar').style.width = ((i + 1) / ROUNDS.length * 100) + '%';
    $('#dojoFrom').textContent = r.from; $('#dojoVia').textContent = r.via; $('#dojoAvatar').textContent = r.av;
    const b = $('#dojoMsg'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; b.textContent = r.msg;
    $('#dojoBtns').classList.remove('hidden'); $('#dojoReveal').classList.add('hidden');
  };
  document.querySelectorAll('#dojoBtns button').forEach((btn) => btn.addEventListener('click', () => {
    const r = ROUNDS[i];
    const right = (btn.dataset.guess === 'scam') === r.scam;
    if (right) pts += 1;
    const s = score(r.msg).score;
    const h = $('#revealHead');
    h.className = 'reveal-head ' + (right ? 'right' : 'wrong');
    h.textContent = (right ? '🎯 Correct! ' : '❌ Not quite. ') + (r.scam ? 'This is a SCAM.' : 'This one is legit.');
    $('#revealText').innerHTML = `${r.why}<br><small>TrustLens pattern score: <b>${s}/100</b></small>`;
    $('#dojoScore').textContent = `Score ${pts}`;
    $('#dojoBtns').classList.add('hidden'); $('#dojoReveal').classList.remove('hidden');
    $('#dojoNext').textContent = i === ROUNDS.length - 1 ? 'See my result →' : 'Next message →';
  }));
  $('#dojoNext').addEventListener('click', () => {
    i++;
    if (i < ROUNDS.length) return show();
    const rank = pts === 8 ? ['🛡️', 'Scam Shield Master'] : pts >= 6 ? ['🥷', 'Sharp Eye'] : pts >= 4 ? ['🔍', 'Getting There'] : ['🌱', 'Keep Training'];
    $('#dojoCard').innerHTML = `<div class="final"><div class="badge">${rank[0]}</div><div class="big">${pts}/8</div><h3>${rank[1]}</h3><p class="muted" style="margin:8px 0 6px">Share the Dojo with someone you love: parents, grandparents, younger siblings.</p><button class="cta small" onclick="location.reload()">Train again</button></div>`;
  });
  show();
}
