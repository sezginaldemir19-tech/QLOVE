// Security smoke test against a running dev server (:3000). Tries the attacks we defend against.
// Usage: node scripts/smoke-security.mjs
import crypto from 'crypto';
import WebSocket from 'ws';

const URL = 'ws://localhost:3000/ws';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? '✔' : '✘'} ${name}${detail ? ` — ${detail}` : ''}`);
};

function connect(opts = {}) {
  return new Promise((resolve) => {
    const ws = new WebSocket(URL, opts);
    const events = [];
    ws.on('message', (raw) => events.push(JSON.parse(raw.toString())));
    ws.on('open', () => resolve({ ws, events, send: (e) => ws.send(JSON.stringify(e)), open: true }));
    ws.on('unexpected-response', (_req, res) => resolve({ ws, events, open: false, status: res.statusCode }));
    ws.on('error', () => {});
  });
}

const victimId = `sec-victim-${crypto.randomBytes(3).toString('hex')}`;
const victimSecret = crypto.randomBytes(32).toString('hex');
const attackerSecret = crypto.randomBytes(32).toString('hex');

// 1) Victim claims their id and makes a (bot) friend + message
const victim = await connect();
victim.send({ type: 'presence:hello', profileId: victimId, nickname: 'Kurban', secret: victimSecret });
victim.send({ type: 'dm:send', friendId: 'prac-can', text: 'gizli mesaj' });
await sleep(1800);
check('Gerçek sahibi kendi kimliğiyle giriş yapabiliyor', !victim.events.some((e) => e.type === 'presence:denied'));

// 2) Attacker uses the victim's id with another secret
const attacker = await connect();
attacker.send({ type: 'presence:hello', profileId: victimId, nickname: 'Saldırgan', secret: attackerSecret });
attacker.send({ type: 'dm:history', friendId: 'prac-can' });
attacker.send({ type: 'dm:send', friendId: 'prac-can', text: 'kurban adına mesaj' });
await sleep(1000);
check('Başkasının kimliğiyle giriş reddediliyor', attacker.events.some((e) => e.type === 'presence:denied'));
const leaked = attacker.events.some(
  (e) => (e.type === 'dm:history' && e.messages.length > 0) || e.type === 'dm:message' || e.type === 'dm:summary'
);
check('Saldırgan kurbanın mesajlarını okuyamıyor', !leaked);

// 3) Attacker joins the queue pretending to be the victim → plays as a guest instead
const attacker2 = await connect();
const fakeProfile = {
  id: victimId, nickname: 'Sahte', gender: 'male', avatarColor: '#F46036',
  interests: ['cinema', 'music'], level: 5, paceStyle: 'balanced', city: { name: 'İzmir', lat: 38.42, lng: 27.14 },
};
const partner = await connect();
partner.send({
  type: 'queue:join',
  profile: { ...fakeProfile, id: `sec-partner-${crypto.randomBytes(3).toString('hex')}`, nickname: 'Eş', gender: 'female' },
});
attacker2.send({ type: 'queue:join', profile: fakeProfile }); // no hello, victim's id
await sleep(1500);
const seen = partner.events.find((e) => e.type === 'match:found');
check('Kimliği taklit eden kurbanın kimliğiyle eşleşemiyor', seen && seen.opponent.id !== victimId, seen ? `rakibin gördüğü kimlik: ${seen.opponent.id}` : 'eşleşme olmadı');
for (const c of [attacker, attacker2, partner]) c.ws.close();

// 4) Connection from another website is refused
const evil = await connect({ headers: { Origin: 'https://kotu-site.example' } });
check('Başka sitenin bağlantısı reddediliyor', !evil.open, `HTTP ${evil.status}`);

// 5) Message flood closes the connection
const flooder = await connect();
let closed = false;
flooder.ws.on('close', () => (closed = true));
for (let i = 0; i < 120; i++) flooder.send({ type: 'queue:leave' });
await sleep(800);
check('Mesaj bombardımanı yapan bağlantı kapatılıyor', closed);

// 6) Oversized message is refused
const big = await connect();
let bigClosed = false;
big.ws.on('close', () => (bigClosed = true));
big.ws.send('x'.repeat(64 * 1024));
await sleep(500);
check('Aşırı büyük mesaj reddediliyor', bigClosed);

// 7) Gemini question endpoint is rate limited (protects the API quota)
let limited = false;
for (let i = 0; i < 6; i++) {
  const r = await fetch('http://localhost:3000/api/questions/ground', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000' },
    body: JSON.stringify({ city: { name: 'İzmir' }, interests: ['cinema'] }),
  });
  if (r.status === 429) limited = true;
}
check('Gemini soru ucuna aşırı istek sınırlanıyor', limited);

// 8) Security headers
const res = await fetch('http://localhost:3000/api/health');
check(
  'Güvenlik başlıkları var',
  res.headers.get('x-frame-options') === 'DENY' && res.headers.get('x-content-type-options') === 'nosniff' && !res.headers.get('x-powered-by')
);

victim.ws.close();
big.ws.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} kontrol geçti`);
process.exit(results.every(Boolean) ? 0 : 1);
