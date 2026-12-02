// TrustLens fraud-pattern engine: explainable heuristics (English + Vietnamese)

export const CATEGORIES = {
  urgency:       { icon: '⏰', name: 'False urgency',          weight: 18, why: 'Scammers rush you with deadlines or threats so you act before you think.' },
  money:         { icon: '💸', name: 'Payment request',        weight: 24, why: 'Asks you to pay, transfer or buy gift cards/crypto. Real organizations rarely ask this by text.' },
  credentials:   { icon: '🔑', name: 'Asks for secrets',       weight: 28, why: 'Requests passwords, OTP codes, card or ID numbers. No real bank or agency will ever ask for these.' },
  prize:         { icon: '🎁', name: 'Too good to be true',    weight: 18, why: 'Promises prizes or rewards you never entered for, a classic bait.' },
  job:           { icon: '💼', name: 'Fake job / easy money',  weight: 20, why: 'High pay for little work is the hook behind task scams and money-mule recruitment.' },
  impersonation: { icon: '🎭', name: 'Impersonation',          weight: 12, why: 'Claims to be a bank, courier, police or government office, borrowing their trust.' },
  secrecy:       { icon: '🤫', name: 'Secrecy pressure',       weight: 16, why: 'Asks you to keep it secret, which isolates you from people who could warn you.' },
  family:        { icon: '👪', name: 'Family-emergency script', weight: 16, why: '"New number" or emergency stories are used to impersonate relatives and ask for money.' },
  link:          { icon: '🔗', name: 'Dangerous link',         weight: 22, why: 'The link has traits of phishing sites: lookalike names, risky domains or hidden destinations.' },
};

const P = (cat, re, tip) => ({ cat, re, tip });
export const PATTERNS = [
  // urgency
  P('urgency', /\b(urgent(ly)?|immediately|right away|act now|asap|final (notice|warning|reminder)|last (chance|warning)|expire[sd]? (today|soon|tonight)|will be (suspended|locked|blocked|closed|deactivated|terminated)|(has|have) been (suspended|locked|blocked|restricted)|within (\d+|24|48) ?(hours?|hrs?|minutes?|mins?)|today only|before midnight)\b/gi, 'Pressure to act fast'),
  P('urgency', /(khẩn( cấp)?|ngay lập tức|gấp|trong vòng \d+ ?(giờ|phút)|bị (khóa|khoá|tạm khóa|đình chỉ|phong tỏa)|sẽ bị (khóa|khoá|hủy|huỷ)|hết hạn)/gi, 'Gây áp lực thời gian'),
  // money
  P('money', /\b(gift ?cards?|itunes cards?|steam cards?|wire (transfer|the money)|western union|moneygram|bitcoin|btc|crypto(currency)?|usdt|(small|processing|delivery|redelivery|customs|release|clearance|registration|unlock) fee|pay (a |the )?(fee|deposit)|send (me )?(money|\$\s?\d+)|transfer (the )?(money|funds|\$\s?\d+)|deposit (of )?\$?\d+)\b/gi, 'Asks for money'),
  P('money', /[$£€]\s?\d[\d,]*(\.\d\d)?/g, 'Money amount'),
  P('money', /(chuyển khoản|chuyển tiền|nạp tiền|phí (xử lý|giao hàng|mở khóa|hồ sơ)|đặt cọc|\d+(\.\d{3})+ ?(đ|vnđ|vnd|đồng))/gi, 'Yêu cầu chuyển tiền'),
  // credentials
  P('credentials', /\b(password|passcode|otp|one[- ]time (code|password)|verification code|security code|pin( code)?|ssn|social security( number)?|card (number|details)|cvv|login (details|credentials)|confirm your (details|identity|account)|verify your (account|identity|details|information)|update your (payment|billing|account) (details|information))\b/gi, 'Asks for private info'),
  P('credentials', /(mật khẩu|mã otp|otp|mã xác (nhận|thực)|số thẻ|cccd|căn cước|xác minh tài khoản|cập nhật thông tin)/gi, 'Đòi thông tin bảo mật'),
  // prize
  P('prize', /\b(congratulations|congrats|you('ve| have)? (won|been selected|been chosen)|winner|prize|lottery|jackpot|free (iphone|gift|vacation|trip)|claim (your )?(reward|prize|gift|refund)|exclusive reward|lucky (draw|customer))\b/gi, 'Unexpected prize'),
  P('prize', /(trúng thưởng|chúc mừng|quà tặng|phần thưởng|may mắn được chọn)/gi, 'Trúng thưởng bất ngờ'),
  // job
  P('job', /\b(work from home|easy money|no experience (needed|required)|earn (up to )?\$?\d+[\w ]{0,20}(per|a|\/) ?(day|hour|week)|daily (pay|income)|commission|like (videos|posts)|rate (products|hotels)|part[- ]time (job|position).{0,30}(\$|pay))\b/gi, 'Unrealistic job offer'),
  P('job', /(việc nhẹ lương cao|làm tại nhà|hoa hồng|thu nhập \d+)/gi, 'Việc nhẹ lương cao'),
  // impersonation
  P('impersonation', /\b(your bank|bank account|account team|security (team|department)|fraud department|irs|tax (office|refund|authority)|police|customs|court|immigration|courier|parcel|package|delivery|shipment|support team|customer service)\b/gi, 'Claims to be an authority'),
  P('impersonation', /(ngân hàng|công an|bưu điện|hải quan|cơ quan thuế|tòa án|bưu kiện|đơn hàng)/gi, 'Mạo danh cơ quan'),
  // secrecy
  P('secrecy', /\b(don'?t tell (anyone|your)|keep (this|it) (a )?(secret|confidential|between us)|do not (share|discuss) (this|with))\b/gi, 'Asks for secrecy'),
  P('secrecy', /(đừng nói với ai|giữ bí mật)/gi, 'Yêu cầu giữ bí mật'),
  // family
  P('family', /\b(hi (mum|mom|dad|mama|papa)|this is my new number|new number|lost my phone|broke my phone|i'?m in trouble|had an accident|in (the )?hospital|need help urgently)\b/gi, 'Family emergency script'),
  P('family', /(mẹ ơi|bố ơi|số mới của con|con bị tai nạn|đang ở bệnh viện)/gi, 'Kịch bản người thân'),
];

const BRANDS = ['paypal','google','apple','amazon','microsoft','netflix','facebook','instagram','whatsapp','zalo','shopee','lazada','tiktok','vietcombank','techcombank','momo','dhl','fedex','ups','usps','northbank','quickship'];
const RISKY_TLDS = ['xyz','top','click','icu','buzz','monster','rest','cfd','sbs','cyou','loan','work','support','info','live','shop','online','site','vip','tk','ml','ga','cf','gq'];
const SHORTENERS = ['bit.ly','tinyurl.com','t.co','goo.gl','is.gd','cutt.ly','rb.gy','ow.ly','shorturl.at','tiny.cc','s.id'];

const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"')]+|[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|net|org|xyz|top|click|icu|info|live|shop|online|site|vip|support|vn|io|co|me|ly|gd|at|cc|cfd|sbs|buzz|tk|ml)(?:\/[^\s<>"')]*)?)/gi;

function lev(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return d[m][n];
}
const deleet = s => s.replace(/0/g,'o').replace(/1/g,'l').replace(/3/g,'e').replace(/4/g,'a').replace(/5/g,'s').replace(/7/g,'t').replace(/rn/g,'m').replace(/vv/g,'w');

export function inspectUrl(raw) {
  let s = raw.replace(/[.,;:!?]+$/, '');
  const flags = [];
  let score = 0;
  const url = /^https?:\/\//i.test(s) ? s : 'http://' + s;
  let host = '';
  try { host = new URL(url).hostname.toLowerCase(); } catch { host = s.toLowerCase(); }
  const parts = host.split('.');
  const tld = parts[parts.length - 1];
  const labels = parts.slice(0, -1).join('-').split(/[-.]/).filter(Boolean);

  if (/^https?:\/\//i.test(s) && s.toLowerCase().startsWith('http://')) { flags.push('Not encrypted (http, not https)'); score += 10; }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) { flags.push('Uses a raw IP address instead of a name'); score += 35; }
  if (host.includes('xn--')) { flags.push('Punycode, possibly disguised characters'); score += 30; }
  if (SHORTENERS.includes(host)) { flags.push('Link shortener hides the real destination'); score += 25; }
  if (RISKY_TLDS.includes(tld)) { flags.push(`".${tld}" domain is common in phishing campaigns`); score += 25; }
  if (parts.length > 4) { flags.push('Unusually many sub-domains'); score += 12; }
  if (s.includes('@')) { flags.push('"@" in link can hide the real site'); score += 25; }

  for (const lab of labels) {
    const clean = deleet(lab);
    for (const b of BRANDS) {
      if (lab === b) {
        const official = parts.slice(-2).join('.');
        if (!official.startsWith(b + '.')) { flags.push(`Uses the name "${b}" but the real domain is "${official}"`); score += 30; }
      } else if (clean === b || (b.length > 4 && lev(clean, b) === 1)) {
        flags.push(`Lookalike of "${b}" ("${lab}")`); score += 40;
      }
    }
    if (/^(secure|verify|verification|login|signin|update|account|support|confirm|wallet|billing|unlock|claim|refund|track)$/.test(lab)) {
      flags.push(`Bait word "${lab}" in the domain`); score += 10;
    }
  }
  const uniq = [...new Set(flags)];
  return { url: s, host, flags: uniq, score: Math.min(100, score) };
}

export function analyzeRules(text) {
  const hits = [];
  for (const p of PATTERNS) {
    p.re.lastIndex = 0;
    let m;
    while ((m = p.re.exec(text))) {
      if (!m[0].trim()) { p.re.lastIndex++; continue; }
      hits.push({ start: m.index, end: m.index + m[0].length, cat: p.cat, tip: p.tip, text: m[0] });
    }
  }
  const links = [];
  URL_RE.lastIndex = 0;
  let m;
  while ((m = URL_RE.exec(text))) {
    const info = inspectUrl(m[0]);
    links.push(info);
    if (info.score >= 20) hits.push({ start: m.index, end: m.index + info.url.length, cat: 'link', tip: info.flags[0] || 'Suspicious link', text: info.url });
  }

  // category scores
  const cats = {};
  for (const h of hits) cats[h.cat] = (cats[h.cat] || 0) + 1;
  let score = 0;
  for (const [c, n] of Object.entries(cats)) {
    if (c === 'link') continue;
    score += CATEGORIES[c].weight * (1 + Math.min(n - 1, 2) * 0.25);
  }
  const worstLink = links.reduce((a, l) => Math.max(a, l.score), 0);
  score += worstLink * 0.55;
  // combos that are strongly diagnostic
  if (cats.impersonation && (cats.credentials || cats.money)) score += 12;
  if (cats.urgency && (cats.credentials || cats.money || worstLink >= 20)) score += 10;
  if (cats.family && cats.money) score += 18;

  return { hits: dedupe(hits), cats, links, score: Math.min(100, Math.round(score)) };
}

function dedupe(hits) {
  hits.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const out = [];
  let lastEnd = -1;
  for (const h of hits) { if (h.start >= lastEnd) { out.push(h); lastEnd = h.end; } }
  return out;
}

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function highlightHTML(text, hits) {
  let html = '', i = 0;
  for (const h of hits) {
    html += esc(text.slice(i, h.start));
    html += `<mark class="flag c-${h.cat}" data-cat="${h.cat}" data-tip="${esc(CATEGORIES[h.cat].icon + ' ' + h.tip)}">${esc(text.slice(h.start, h.end))}</mark>`;
    i = h.end;
  }
  return html + esc(text.slice(i));
}
