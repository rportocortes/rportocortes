// Draws every card (light + dark) into profile/cards/ and writes README.md.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as si from 'simple-icons';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const P = (...a) => path.join(ROOT, ...a);
const cfg = JSON.parse(fs.readFileSync(P('profile/config.json'), 'utf8'));
const dataFile = P('profile/data/github.json');
const real = fs.existsSync(dataFile);
const gh = real ? JSON.parse(fs.readFileSync(dataFile, 'utf8')).data.user : null;
fs.mkdirSync(P('profile/cards'), { recursive: true });

// ---------- theme (inspired by bright royal blue + pixels) ----------
const T = {
  light: { card: '#FFFFFF', border: '#D6E2F7', text: '#0B1B3F', sub: '#5B6B8C',
    sq: ['#EAF1FD', '#C3D7FA', '#86ADF4', '#3E7BEA', '#1D4FC2'] },
  dark: { card: '#0B1220', border: '#1C2A47', text: '#EEF3FF', sub: '#8C9BBD',
    sq: ['#121C31', '#173A7A', '#2457C4', '#3E7BEA', '#8DB4FF'] },
};
const MONO = `ui-monospace,'JetBrains Mono',SFMono-Regular,Menlo,Consolas,monospace`;
const SANS = `'Segoe UI',Inter,Helvetica,Arial,sans-serif`;
const LOOP = 12; // seconds

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r2 = (n) => Math.round(n * 100) / 100;

// Every animated element uses the same loop: hidden until its delay, built, held, cleared.
let REDUCED_EXTRA = '';
function baseCss(extra = '') {
  const pct = (s) => r2((s / LOOP) * 100) + '%';
  return `<style>
.a{animation:pop ${LOOP}s infinite both;transform-box:fill-box;transform-origin:center}
.f{animation:fade ${LOOP}s infinite both}
@keyframes pop{0%{opacity:0;transform:scale(.2)}${pct(0.35)}{opacity:1;transform:scale(1)}${pct(10.6)}{opacity:1;transform:scale(1)}${pct(11.2)},100%{opacity:0;transform:scale(.2)}}
@keyframes fade{0%{opacity:0}${pct(0.4)}{opacity:1}${pct(10.6)}{opacity:1}${pct(11.2)},100%{opacity:0}}
${extra}
@media (prefers-reduced-motion:reduce){.a,.f,.fl,.dr,.hl,.ln{animation:none!important;opacity:1!important}.ln{stroke-dashoffset:0!important}.sw{display:none}.ty{animation:none!important}[class^=ph]{animation:none!important}[class^=pk]{animation:none!important}${REDUCED_EXTRA}.cur{animation:none!important}.tw{animation:none!important}}
</style>`;
}
const d = (s) => ` style="animation-delay:${r2(s)}s"`;

function frame(w, h, t, body, extra = '', sample = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
${baseCss(extra)}
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="18" fill="${t.card}" stroke="${t.border}"/>
${body}
${sample ? `<text x="${w - 24}" y="${h - 18}" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.sub}">Sample data</text>` : ''}
</svg>`;
}
function title(t, x, y, label) {
  return `<rect x="${x}" y="${y - 11}" width="10" height="10" rx="2" fill="${t.sq[3]}"/>
<text x="${x + 20}" y="${y - 1}" font-family="${MONO}" font-size="15" font-weight="700" fill="${t.text}" letter-spacing="1">${esc(label)}</text>`;
}

// ---------- data ----------
let days, stats, langs;
if (real) {
  const c = gh.contributionsCollection;
  days = c.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
  const L = {};
  gh.repositories.nodes.forEach((r) => r.languages.edges.forEach((e) => {
    L[e.node.name] = L[e.node.name] || { size: 0, color: e.node.color };
    L[e.node.name].size += e.size;
  }));
  langs = Object.entries(L).map(([n, v]) => ({ n, ...v })).sort((a, b) => b.size - a.size);
  stats = [
    ['commits', c.totalCommitContributions], ['PRs', gh.pullRequests.totalCount],
    ['issues', gh.issues.totalCount], ['stars', gh.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0)],
    ['repos', gh.repositories.totalCount],
  ];
} else {
  const start = new Date(); start.setDate(start.getDate() - 370);
  days = Array.from({ length: 371 }, (_, i) => {
    const x = new Date(start); x.setDate(x.getDate() + i);
    return { date: x.toISOString().slice(0, 10), contributionCount: (i * 7919) % 11 > 6 ? (i % 9) : 0 };
  });
  langs = [{ n: 'TypeScript', size: 60 }, { n: 'JavaScript', size: 30 }, { n: 'CSS', size: 10 }];
  stats = [['commits', 120], ['PRs', 30], ['issues', 5], ['stars', 3], ['repos', 6]];
}
const level = (n, max) => (n === 0 ? 0 : Math.min(4, 1 + Math.floor((n / Math.max(1, max)) * 3.999)));

// ---------- 5x7 pixel font ----------
const FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
};

// ---------- 1. header (same bright blue in both themes) ----------
function header() {
  const W = 1280, H = 540;
  const h = cfg.hero;
  // dither texture
  let dither = '';
  for (let i = 0; i < 560; i++) {
    const x = (i * 97) % W, y = (i * 61 + Math.floor(i / 13) * 17) % H;
    dither += `<rect x="${x}" y="${y}" width="3" height="3" fill="#FFFFFF" fill-opacity="${(i % 3) * 0.03 + 0.03}"/>`;
  }
  // pixel name grid
  const name = cfg.shortName.toUpperCase();
  const cols = name.length * 6 + 5, rows = 11, s = 14, g = 3;
  const gx = 60, gy = 108;
  const lit = new Set();
  [...name].forEach((ch, i) => (FONT[ch] || FONT.I).forEach((row, ry) => [...row].forEach((b, rx) => {
    if (b === '1') lit.add(`${3 + i * 6 + rx},${2 + ry}`);
  })));
  let grid = '';
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    const px = gx + x * (s + g), py = gy + y * (s + g);
    const noise = Math.abs(((x * 73856093) ^ (y * 19349663)) % 7);
    const op = [0.10, 0.10, 0.18, 0.10, 0.26, 0.10, 0.14][noise];
    grid += `<rect x="${px}" y="${py}" width="${s}" height="${s}" rx="3" fill="#FFFFFF" fill-opacity="${op}"/>`;
    if (lit.has(`${x},${y}`)) grid += `<rect class="a"${d(0.6 + x * 0.05 + y * 0.02)} x="${px}" y="${py}" width="${s}" height="${s}" rx="3" fill="#FFFFFF"/>`;
  }
  const gw = cols * (s + g), gh = rows * (s + g);
  // pixel field on the right
  let field = '';
  for (let x = 0; x < 22; x++) for (let y = 0; y < 24; y++) {
    const n = ((x * 2654435761) ^ (y * 40503)) >>> 0;
    if (n % 4 > 1) continue;
    const op = r2(Math.max(0, (x - 3) / 19) * (0.08 + (n % 5) * 0.05));
    if (op <= 0.02) continue;
    field += `<rect class="tw"${d((n % 40) / 10)} x="${860 + x * 19}" y="${20 + y * 21}" width="15" height="15" rx="3" fill="#FFFFFF" fill-opacity="${op}"/>`;
  }
  const pillW = h.badge.length * 9.6 + 64;
  let tx = 60;
  const tags = h.tags.map((tg, i) => {
    const w = tg.length * 10.2 + 40, x = tx; tx += w + 14;
    const acc = i < h.accentTags;
    return `<g class="f"${d(2.2 + i * 0.12)}><rect x="${x}" y="468" width="${w}" height="40" rx="8" fill="${acc ? '#FFFFFF' : '#FFFFFF'}" fill-opacity="${acc ? 1 : 0.14}" stroke="#FFFFFF" stroke-opacity="${acc ? 1 : 0.35}"/>
<text x="${r2(x + w / 2)}" y="494" text-anchor="middle" font-family="${MONO}" font-size="14" font-weight="700" letter-spacing="1.5" fill="${acc ? '#1D4FC2' : '#FFFFFF'}">${esc(tg.toUpperCase())}</text></g>`;
  }).join('');
  const leadW = h.typingLead.length * 13.6, tx0 = 60 + leadW;
  const per = LOOP / h.phrases.length;
  const phrases = h.phrases.map((ph, i) => {
    const w = r2(ph.length * 13.6);
    return `<clipPath id="pc${i}"><rect class="ph${i}" x="${r2(tx0)}" y="394" width="0" height="40"/></clipPath>
<g clip-path="url(#pc${i})"><text x="${r2(tx0)}" y="428" font-family="${MONO}" font-size="24" font-weight="700" fill="#0B1B3F">${esc(ph)}</text></g>
<rect class="pk${i}" x="${r2(tx0 + 4)}" y="406" width="12" height="26" fill="#FFFFFF" opacity="0"/>`;
  }).join('');
  const phCss = h.phrases.map((ph, i) => {
    const w = r2(ph.length * 13.6), a = r2((i * per / LOOP) * 100), b = r2(((i + 1) * per / LOOP) * 100);
    const k = (f) => r2(a + (b - a) * f);
    return `.ph${i}{animation:ph${i} ${LOOP}s steps(40) infinite}@keyframes ph${i}{0%,${a}%{width:0}${k(.35)}%,${k(.78)}%{width:${w}px}${k(.95)}%,100%{width:0}}
.pk${i}{animation:pk${i} ${LOOP}s steps(40) infinite}@keyframes pk${i}{0%,${a}%{opacity:0;transform:translateX(0)}${r2(a + 0.01)}%{opacity:1;transform:translateX(0)}${k(.35)}%,${k(.78)}%{opacity:1;transform:translateX(${w}px)}${k(.95)}%{opacity:1;transform:translateX(0)}${r2(b - 0.01)}%{opacity:1;transform:translateX(0)}${b}%,100%{opacity:0;transform:translateX(0)}}`;
  }).join('\n');
  const lastI = h.phrases.length - 1;
  REDUCED_EXTRA = `.ph${lastI}{width:${r2(h.phrases[lastI].length * 13.6)}px}`;
  const ex = `${phCss}
.cur{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
.dot{animation:pl 2.4s ease-in-out infinite}@keyframes pl{50%{opacity:.35}}
.tw{animation:tw 4s ease-in-out infinite}@keyframes tw{50%{opacity:.25}}
.sw{animation:sw ${LOOP}s infinite;opacity:0}@keyframes sw{0%,18%{opacity:0;transform:translateX(0)}20%{opacity:1}34%{opacity:1;transform:translateX(${r2(gw + 120)}px)}35%,100%{opacity:0;transform:translateX(${r2(gw + 120)}px)}}`;
  const body = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6CE5"/><stop offset="1" stop-color="#5E98F2"/></linearGradient>
<linearGradient id="sweep" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="c"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<clipPath id="gc"><rect x="${gx}" y="${gy}" width="${gw}" height="${gh}"/></clipPath>
</defs>
<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="url(#bg)"/>${dither}${field}</g>
<g class="f"${d(0.1)}><rect x="60" y="40" width="${pillW}" height="40" rx="8" fill="#FFFFFF" fill-opacity=".14" stroke="#FFFFFF" stroke-opacity=".35"/>
<rect class="dot" x="78" y="54" width="12" height="12" rx="2" fill="#FFFFFF"/>
<text x="102" y="65" font-family="${MONO}" font-size="14" letter-spacing="2" fill="#FFFFFF">${esc(h.badge.toUpperCase())}</text></g>
${grid}
<g clip-path="url(#gc)"><rect class="sw" x="${gx - 120}" y="${gy}" width="120" height="${gh}" fill="url(#sweep)"/></g>
<text class="f"${d(1.6)} x="60" y="342" font-family="${SANS}" font-size="30" font-weight="700" fill="#FFFFFF">${esc(h.line1)} <tspan fill="#0B1B3F">${esc(h.line1Accent)}</tspan></text>
<text class="f"${d(1.8)} x="60" y="378" font-family="${SANS}" font-size="22" fill="#E3ECFF">${esc(h.line2)}</text>
<text x="60" y="428" font-family="${MONO}" font-size="24" font-weight="700" fill="#FFFFFF">${esc(h.typingLead)}</text>
<defs>${phrases.replace(/<g[\s\S]*?<\/g>|<rect class="pk[\s\S]*?\/>/g, '')}</defs>
${phrases.replace(/<clipPath[\s\S]*?<\/clipPath>/g, '')}
${tags}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">${baseCss(ex)}${body}</svg>`;
  return { light: svg, dark: svg };
}

// ---------- 2. about: git log --graph ----------
function about(t) {
  const W = 1280, rowH = 46, top = 84, H = top + cfg.about.length * rowH + 30;
  let b = title(t, 40, 52, 'git log --graph');
  const lineLen = (cfg.about.length - 1) * rowH;
  b += `<line class="ln" x1="58" y1="${top}" x2="58" y2="${top + lineLen}" stroke="${t.sq[3]}" stroke-width="3" stroke-dasharray="${lineLen}" stroke-dashoffset="${lineLen}"/>`;
  cfg.about.forEach((c, i) => {
    const y = top + i * rowH, dl = 0.3 + i * 0.45;
    const hash = crypto.createHash('sha1').update(c.msg).digest('hex').slice(0, 7);
    b += `<rect class="a"${d(dl)} x="51" y="${y - 7}" width="14" height="14" rx="3" fill="${i === 0 ? t.sq[4] : t.sq[3]}"/>
<g class="f"${d(dl + 0.1)}><text x="88" y="${y + 6}" font-family="${MONO}" font-size="17"><tspan fill="${t.sq[3]}">${hash}</tspan>${i === 0 ? ` <tspan fill="${t.sq[4]}" font-weight="700">(HEAD -&gt; main)</tspan>` : ''} <tspan fill="${t.text}">${esc(c.msg)}</tspan></text>
<text x="${W - 40}" y="${y + 6}" text-anchor="end" font-family="${MONO}" font-size="15" fill="${t.sub}">${esc(c.date)}</text></g>`;
  });
  const ex = `.ln{animation:ln ${LOOP}s infinite}@keyframes ln{0%{stroke-dashoffset:${lineLen}}${r2((cfg.about.length * 0.45 / LOOP) * 100)}%,88%{stroke-dashoffset:0}93%,100%{stroke-dashoffset:${lineLen}}}`;
  return frame(W, H, t, b, ex);
}

// ---------- 3. stack ----------
const MCP_PATH = 'M13.85 0a4.16 4.16 0 0 0-2.95 1.217L1.456 10.66a.835.835 0 0 0 0 1.18.835.835 0 0 0 1.18 0l9.442-9.442a2.49 2.49 0 0 1 3.541 0 2.49 2.49 0 0 1 0 3.541L8.59 12.97l-.1.1a.835.835 0 0 0 0 1.18.835.835 0 0 0 1.18 0l.1-.098 7.03-7.034a2.49 2.49 0 0 1 3.542 0l.049.05a2.49 2.49 0 0 1 0 3.54l-8.54 8.54a1.96 1.96 0 0 0 0 2.755l1.753 1.753a.835.835 0 0 0 1.18 0 .835.835 0 0 0 0-1.18l-1.753-1.753a.266.266 0 0 1 0-.394l8.54-8.54a4.185 4.185 0 0 0 0-5.9l-.05-.05a4.16 4.16 0 0 0-2.95-1.218c-.2 0-.401.02-.6.048a4.17 4.17 0 0 0-1.17-3.552A4.16 4.16 0 0 0 13.85 0m0 3.333a.84.84 0 0 0-.59.245L6.275 10.56a4.186 4.186 0 0 0 0 5.902 4.186 4.186 0 0 0 5.902 0L19.16 9.48a.835.835 0 0 0 0-1.18.835.835 0 0 0-1.18 0l-6.985 6.984a2.49 2.49 0 0 1-3.54 0 2.49 2.49 0 0 1 0-3.54l6.983-6.985a.835.835 0 0 0 0-1.18.84.84 0 0 0-.59-.245';
function logo(key, t) {
  if (key === 'mcp') return { path: MCP_PATH, hex: t.text.slice(1) };
  const i = si[key];
  let hex = i.hex;
  // keep near-black logos readable on dark cards
  if (t === T.dark && parseInt(hex, 16) < 0x333333) hex = 'EEF3FF';
  return { path: i.path, hex };
}
function stack(t) {
  const W = 1280, per = 8, tw = 132, th = 112, gx = 18;
  const rows = Math.ceil(cfg.stack.length / per), H = 84 + rows * (th + 16) + 20;
  const x0 = (W - (per * tw + (per - 1) * gx)) / 2;
  let b = title(t, 40, 52, 'stack');
  cfg.stack.forEach(([name, key], i) => {
    const x = x0 + (i % per) * (tw + gx), y = 80 + Math.floor(i / per) * (th + 16);
    const lg = logo(key, t);
    b += `<g class="fl" style="animation-delay:${r2(0.15 + i * 0.12)}s;transform-origin:${r2(x + tw / 2)}px ${y + th / 2}px">
<rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="14" fill="${t.sq[0]}" stroke="${t.border}"/>
<path transform="translate(${r2(x + tw / 2 - 18)} ${y + 20}) scale(1.5)" fill="#${lg.hex}" d="${lg.path}"/>
<text x="${r2(x + tw / 2)}" y="${y + 92}" text-anchor="middle" font-family="${MONO}" font-size="14" fill="${t.text}">${esc(name)}</text></g>`;
  });
  const ex = `.fl{animation:fl ${LOOP}s infinite both}@keyframes fl{0%{opacity:0;transform:scaleX(0)}4%{opacity:1;transform:scaleX(1)}88%{opacity:1;transform:scaleX(1)}93%,100%{opacity:0;transform:scaleX(0)}}`;
  return frame(W, H, t, b, ex);
}

// ---------- 4. stats (half) ----------
function statsCard(t) {
  // slim activity strip that sits right above the Pac-Man graph
  const shown = stats.filter(([, v]) => v > 0);
  const W = 1280, H = 132, colW = (W - 80) / shown.length;
  let b = title(t, 40, 40, 'atividade no GitHub');
  const maxLog = Math.log10(Math.max(...shown.map((s) => s[1])) + 1);
  shown.forEach(([label, v], i) => {
    const x = 40 + i * colW;
    b += `<text class="f"${d(0.2 + i * 0.2)} x="${r2(x)}" y="92" font-family="${MONO}" font-size="34" font-weight="700" fill="${t.text}">${v}</text>
<text class="f"${d(0.3 + i * 0.2)} x="${r2(x + String(v).length * 21 + 14)}" y="92" font-family="${MONO}" font-size="15" fill="${t.sub}">${label}</text>`;
    const n = Math.max(1, Math.round((Math.log10(v + 1) / maxLog) * 14));
    for (let k = 0; k < 14; k++) {
      b += `<rect x="${r2(x + k * 15)}" y="106" width="12" height="12" rx="2.5" fill="${t.sq[0]}"/>`;
      if (k < n) b += `<rect class="a"${d(0.4 + i * 0.2 + k * 0.05)} x="${r2(x + k * 15)}" y="106" width="12" height="12" rx="2.5" fill="${t.sq[Math.min(4, 1 + Math.floor(k / 4))]}"/>`;
    }
  });
  return frame(W, H, t, b, '', !real);
}

// ---------- 5. languages (half) ----------
function languages(t) {
  const W = 630, H = 360, s = 22, g = 4, x0 = 32, y0 = 76;
  const total = langs.reduce((a, l) => a + l.size, 0);
  const top = langs.slice(0, 4);
  let pcts = top.map((l) => Math.round((l.size / total) * 100));
  pcts[0] += 100 - pcts.reduce((a, b) => a + b, 0);
  const shades = [t.sq[4], t.sq[3], t.sq[2], t.sq[1]];
  const cells = [];
  pcts.forEach((p, i) => { for (let k = 0; k < p; k++) cells.push(i); });
  let b = title(t, 32, 50, 'languages');
  cells.forEach((li, k) => {
    const x = x0 + (k % 10) * (s + g), y = y0 + Math.floor(k / 10) * (s + g);
    b += `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="4" fill="${t.sq[0]}"/><rect class="a"${d(0.2 + k * 0.025)} x="${x}" y="${y}" width="${s}" height="${s}" rx="4" fill="${shades[li]}"/>`;
  });
  top.forEach((l, i) => {
    const y = 110 + i * 46;
    b += `<g class="f"${d(1 + i * 0.2)}><rect x="330" y="${y - 14}" width="16" height="16" rx="3" fill="${shades[i]}"/>
<text x="358" y="${y}" font-family="${MONO}" font-size="16" fill="${t.text}">${esc(l.n)}</text>
<text x="598" y="${y}" text-anchor="end" font-family="${MONO}" font-size="16" font-weight="700" fill="${t.text}">${pcts[i]}%</text></g>`;
  });
  return frame(W, H, t, b, '', !real);
}

// ---------- 6. streak ----------
function streak(t) {
  const W = 1280, s = 13, g = 3, x0 = 40, y0 = 84;
  const max = Math.max(...days.map((x) => x.contributionCount));
  // longest + current streak
  let best = { len: 0, a: 0, b: -1 }, run = 0;
  days.forEach((x, i) => {
    run = x.contributionCount ? run + 1 : 0;
    if (run > best.len) best = { len: run, a: i - run + 1, b: i };
  });
  let cur = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount) cur++;
    else if (i === days.length - 1) continue; else break;
  }
  const total = days.reduce((a, x) => a + x.contributionCount, 0);
  const firstDow = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  let b = title(t, 40, 52, 'contributions');
  days.forEach((x, i) => {
    const k = i + firstDow, col = Math.floor(k / 7), row = k % 7;
    const px = x0 + col * (s + g), py = y0 + row * (s + g);
    b += `<rect x="${px}" y="${py}" width="${s}" height="${s}" rx="2.5" fill="${t.sq[level(x.contributionCount, max)]}"/>`;
    if (i >= best.a && i <= best.b) b += `<rect class="hl"${d(0.4 + (i - best.a) * 0.18)} x="${px - 1.5}" y="${py - 1.5}" width="${s + 3}" height="${s + 3}" rx="3.5" fill="none" stroke="${t.sq[4]}" stroke-width="2.5"/>`;
  });
  const fmt = (s) => { const [y, m, dd] = s.split('-'); return `${dd}/${m}/${y}`; };
  const sx = 960;
  const stat = (y, big, label, sub) => `<text x="${sx}" y="${y}" font-family="${MONO}" font-size="28" font-weight="700" fill="${t.text}">${big}</text>
<text x="${sx}" y="${y + 20}" font-family="${MONO}" font-size="13" fill="${t.sub}">${label}${sub ? ' · ' + sub : ''}</text>`;
  b += stat(100, total, 'contribuições no ano', '');
  b += stat(160, `${cur} ${cur === 1 ? "dia" : "dias"}`, 'sequência atual', '');
  b += stat(220, `${best.len} ${best.len === 1 ? "dia" : "dias"}`, 'maior sequência', best.len ? `${fmt(days[best.a].date)} → ${fmt(days[best.b].date)}` : '');
  const ex = `.hl{animation:pop ${LOOP}s infinite both}`;
  return frame(W, 270, t, b, ex, !real);
}

// ---------- 7. links ----------
function linkCard(t, l) {
  const W = 300, H = 72;
  const lg = logo(l.icon, t);
  const b = `<path transform="translate(26 24) scale(1)" fill="#${lg.hex}" d="${lg.path}"/>
<text x="62" y="42" font-family="${MONO}" font-size="18" font-weight="700" fill="${t.text}">${esc(l.label)}</text>
<text x="274" y="42" text-anchor="end" font-family="${MONO}" font-size="18" fill="${t.sq[3]}">→</text>`;
  return frame(W, H, t, b);
}

// ---------- 8. footer ----------
function footer(t) {
  const W = 1280, H = 150, n = 40, s = 18, g = 5, x0 = 40;
  let b = `<text x="40" y="48" font-family="${MONO}" font-size="17" fill="${t.text}"><tspan fill="${t.sq[3]}">$</tspan> git push origin main</text>`;
  for (let i = 0; i < n; i++) {
    b += `<rect x="${x0 + i * (s + g)}" y="70" width="${s}" height="${s}" rx="3" fill="${t.sq[0]}"/><rect class="a"${d(0.5 + i * 0.07)} x="${x0 + i * (s + g)}" y="70" width="${s}" height="${s}" rx="3" fill="${t.sq[3]}"/>`;
  }
  b += `<text class="f"${d(0.6 + n * 0.07)} x="40" y="122" font-family="${MONO}" font-size="16" fill="${t.sub}">Everything up-to-date</text>`;
  return frame(W, H, t, b);
}

// ---------- contact: arcade "continue?" screen ----------
function contact() {
  const W = 1280, H = 440;
  const commits = (stats.find(([l]) => l === 'commits') || [0, 0])[1];
  let dither = '';
  for (let i = 0; i < 480; i++) {
    const x = (i * 97) % W, y = (i * 61 + Math.floor(i / 13) * 17) % H;
    dither += `<rect x="${x}" y="${y}" width="3" height="3" fill="#FFFFFF" fill-opacity="${(i % 3) * 0.03 + 0.03}"/>`;
  }
  // twinkling pixel stars
  let stars = '';
  for (let i = 0; i < 70; i++) {
    const x = (i * 211 + 37) % W, y = 20 + ((i * 97) % 250);
    const sz = i % 5 === 0 ? 4 : 2;
    stars += `<rect class="tw"${d((i % 13) * 0.3)} x="${x}" y="${y}" width="${sz}" height="${sz}" fill="#FFFFFF" fill-opacity="${0.35 + (i % 4) * 0.15}"/>`;
  }
  // pixel title
  const text = 'VAMOS CONVERSAR?';
  const s = 9, g = 2.2, cw = 6;
  const tw = text.length * cw * (s + g) - (s + g);
  const tx = (W - tw) / 2, ty = 118;
  let title = '';
  [...text].forEach((ch, i) => {
    if (ch === ' ') return;
    (FONT[ch] || FONT.I).forEach((row, ry) => [...row].forEach((b, rx) => {
      if (b !== '1') return;
      const x = tx + (i * cw + rx) * (s + g), y = ty + ry * (s + g);
      title += `<rect x="${r2(x + 3)}" y="${r2(y + 3)}" width="${s}" height="${s}" fill="#0B1B3F" fill-opacity=".35"/>`;
      title += `<rect class="a"${d(0.3 + i * 0.07 + ry * 0.015)} x="${r2(x)}" y="${r2(y)}" width="${s}" height="${s}" fill="#FFFFFF"/>`;
    }));
  });
  // countdown 9..0
  const cd = Array.from({ length: 10 }, (_, k) => 9 - k).map((n, k) => {
    const a = r2((k / 10) * 100), b = r2(((k + 1) / 10) * 100);
    return `<text class="cd${k}" x="${W / 2 + 92}" y="${ty + 152}" font-family="${MONO}" font-size="30" font-weight="700" fill="#0B1B3F">${n}</text>
<style>.cd${k}{opacity:0;animation:cd${k} 10s steps(1) infinite}@keyframes cd${k}{0%{opacity:0}${a}%{opacity:1}${b}%,100%{opacity:0}}</style>`;
  }).join('');
  // scrolling pixel ground
  let ground = '';
  for (let x = -40; x < W + 40; x += 20) {
    ground += `<rect x="${x}" y="384" width="10" height="10" fill="#FFFFFF" fill-opacity=".35"/><rect x="${x + 10}" y="394" width="10" height="10" fill="#FFFFFF" fill-opacity=".2"/>`;
  }
  const ex = `.tw{animation:tw 3s ease-in-out infinite}@keyframes tw{50%{opacity:.2}}
.bl{animation:bl 1.1s steps(1) infinite}@keyframes bl{50%{opacity:0}}
.gr{animation:gr 1.6s linear infinite}@keyframes gr{to{transform:translateX(-20px)}}
@media (prefers-reduced-motion:reduce){.tw,.bl,.gr{animation:none!important}[class^=cd]{animation:none!important}.cd9{opacity:1!important}}`;
  const body = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6CE5"/><stop offset="1" stop-color="#5E98F2"/></linearGradient>
<clipPath id="c"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="url(#sky)"/>${dither}${stars}
<g class="gr">${ground}</g></g>
<g font-family="${MONO}" font-size="16" font-weight="700" letter-spacing="2">
<text x="48" y="50" fill="#0B1B3F">1UP</text><text x="48" y="74" fill="#FFFFFF">RAFAEL</text>
<text x="${W / 2}" y="50" text-anchor="middle" fill="#0B1B3F">HI-SCORE</text><text x="${W / 2}" y="74" text-anchor="middle" fill="#FFFFFF">${String(commits).padStart(6, '0')}</text>
<text x="${W - 48}" y="50" text-anchor="end" fill="#0B1B3F">2UP</text><text class="bl" x="${W - 48}" y="74" text-anchor="end" fill="#FFFFFF">VOCÊ?</text></g>
${title}
<text x="${W / 2 - 20}" y="${ty + 152}" text-anchor="middle" font-family="${MONO}" font-size="22" font-weight="700" fill="#FFFFFF" letter-spacing="3">CONTINUE?</text>
${cd}
<rect x="${W / 2 - 300}" y="${ty + 188}" width="600" height="40" rx="8" fill="#FFFFFF" fill-opacity=".14" stroke="#FFFFFF" stroke-opacity=".35"/>
<text class="bl" x="${W / 2}" y="${ty + 214}" text-anchor="middle" font-family="${MONO}" font-size="18" font-weight="700" fill="#FFFFFF" letter-spacing="3">▶ PRESS START: LINKEDIN OU PORTFÓLIO ◀</text>
<text x="${W / 2}" y="${ty + 248}" text-anchor="middle" font-family="${MONO}" font-size="14" fill="#E3ECFF" letter-spacing="2">PLAYER 2 PROCURA-SE · BACKEND · NODE.JS · IA</text>
<text x="${W - 48}" y="424" text-anchor="end" font-family="${MONO}" font-size="13" fill="#E3ECFF" letter-spacing="2">CREDIT 01</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">${baseCss(ex)}${body}</svg>`;
  return { light: svg, dark: svg };
}

// ---------- write ----------
const out = {};
out.header = header();
out.contact = contact();
for (const [k, fn] of Object.entries({ stats: statsCard })) {
  out[k] = { light: fn(T.light), dark: fn(T.dark) };
}
for (const [k, v] of Object.entries(out)) {
  fs.writeFileSync(P(`profile/cards/${k}-light.svg`), v.light);
  fs.writeFileSync(P(`profile/cards/${k}-dark.svg`), v.dark);
}

const pic = (k, alt, w) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${k}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${k}-light.svg"><img src="profile/cards/${k}-light.svg" width="${w}" alt="${esc(alt)}"></picture>`;
const sections = fs.readFileSync(P('profile/sections.md'), 'utf8').trim();
const readme = `${pic('header', `${cfg.hero.name}: ${cfg.hero.line1} ${cfg.hero.line1Accent}. ${cfg.hero.line2}`, '100%')}

<img src="./assets/divider.svg" width="100%" alt=""/>

${sections}

<img src="./assets/divider.svg" width="100%" alt=""/>

${pic('stats', 'Atividade no GitHub: ' + stats.filter(([, v]) => v > 0).map(([l, v]) => `${v} ${l}`).join(', '), '100%')}

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/${cfg.username}/${cfg.username}/output/pacman-contribution-graph-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/${cfg.username}/${cfg.username}/output/pacman-contribution-graph.svg">
  <img alt="Gráfico de contribuições do GitHub com o Pac-Man" src="https://raw.githubusercontent.com/${cfg.username}/${cfg.username}/output/pacman-contribution-graph.svg">
</picture>

<img src="./assets/divider.svg" width="100%" alt=""/>

### Vamos conversar

${cfg.links.map((l) => `[![${l.label}](https://img.shields.io/badge/${encodeURIComponent(l.label)}-${l.badge}?style=for-the-badge&logo=${l.logo}&logoColor=white)](${l.url})`).join('\n')}

<a href="${cfg.links[0].url}">${pic('contact', 'Tela de arcade: Vamos conversar? Continue? Press start: LinkedIn ou Portfólio', '100%')}</a>
`;
fs.writeFileSync(P('README.md'), readme);

console.log('cards:', Object.keys(out).length * 2, 'real data:', real);
