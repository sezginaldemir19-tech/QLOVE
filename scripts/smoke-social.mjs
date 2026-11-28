// Smoke test for widening matchmaking + friend DMs against a running dev server.
// Usage: node scripts/smoke-social.mjs   (server must be running on :3000)
import WebSocket from 'ws';

const URL = 'ws://localhost:3000/ws';
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

function client(name) {
  const ws = new WebSocket(URL);
  const events = [];
  ws.on('message', (raw) => {
    const ev = JSON.parse(raw.toString());
    if (ev.type === 'lobby:stats') return;
    events.push(ev);
    if (ev.type === 'queue:waiting') log(name, 'bekliyor:', ev.message, `(yarıçap ${ev.radiusKm} km, bot önerisi=${ev.suggestPractice})`);
    else if (ev.type === 'match:found') log(name, 'EŞLEŞTİ →', ev.opponent.nickname, '/', ev.opponent.city.name);
    else if (ev.type.startsWith('dm:')) log(name, ev.type, JSON.stringify(ev).slice(0, 160));
  });
  return new Promise((resolve) => ws.on('open', () => resolve({ ws, events, send: (e) => ws.send(JSON.stringify(e)) })));
}

const base = {
  avatarColor: '#F46036',
  interests: ['cinema', 'music', 'food'],
  level: 5,
  paceStyle: 'balanced',
};
const ayse = { ...base, id: 'test-ayse', nickname: 'Ayşe', gender: 'female', city: { name: 'İstanbul', lat: 41.0082, lng: 28.9784 } };
const mehmet = { ...base, id: 'test-mehmet', nickname: 'Mehmet', gender: 'male', city: { name: 'Kocaeli', lat: 40.7654, lng: 29.9408 } };

// 1) İstanbul ↔ Kocaeli (~90 km): should pair once the search widens (~20 s)
const a = await client('Ayşe');
const m = await client('Mehmet');
a.send({ type: 'queue:join', profile: ayse });
m.send({ type: 'queue:join', profile: mehmet });
await new Promise((r) => setTimeout(r, 26000));
const paired = a.events.some((e) => e.type === 'match:found');
log(paired ? 'SONUÇ: farklı şehirler genişleyen aramayla eşleşti ✔' : 'SONUÇ: eşleşme olmadı ✘');
a.ws.close();
m.ws.close();

// 2) DM with a practice bot friend (bot answers)
const c = await client('Ayşe2');
// Each run uses a fresh id + device secret (the server binds an id to the first device's secret)
const ayseId = `test-ayse-${Date.now().toString(36)}`;
const secret = (await import('crypto')).randomBytes(32).toString('hex');
c.send({ type: 'presence:hello', profileId: ayseId, nickname: 'Ayşe', secret });
c.send({ type: 'dm:history', friendId: 'prac-can' });
c.send({ type: 'dm:send', friendId: 'prac-can', text: 'Selam Can, nasılsın?' });
await new Promise((r) => setTimeout(r, 2500));
const botReplied = c.events.some((e) => e.type === 'dm:message' && e.message.senderId === 'prac-can');
log(botReplied ? 'SONUÇ: bot mesaja cevap verdi ✔' : 'SONUÇ: bot cevabı gelmedi ✘');

// 3) Stranger cannot DM
c.send({ type: 'dm:send', friendId: 'test-mehmet', text: 'izinsiz mesaj' });
await new Promise((r) => setTimeout(r, 500));
log(c.events.some((e) => e.type === 'dm:error') ? 'SONUÇ: arkadaş olmayana mesaj engellendi ✔' : 'SONUÇ: engellenmedi ✘');
c.ws.close();
process.exit(0);
