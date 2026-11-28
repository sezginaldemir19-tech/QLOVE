// Two real online players: each answers after a different delay. Checks that the round ends
// the moment the SECOND player clicks (no countdown) and the next question follows quickly.
// Usage: node scripts/smoke-two-players.mjs   (dev server must be running on :3000)
import WebSocket from 'ws';

const t0 = Date.now();
const s = () => `${((Date.now() - t0) / 1000).toFixed(1)}s`;
const city = { name: 'İzmir', lat: 38.42, lng: 27.14 };
const base = { avatarColor: '#F46036', interests: ['cinema', 'music', 'food'], level: 5, paceStyle: 'balanced', city };

function player(id, nickname, gender, answerDelayMs) {
  const ws = new WebSocket('ws://localhost:3000/ws');
  let roomId = null;
  const state = { ws, revealAt: [], answeredAt: [] };
  ws.on('open', () => ws.send(JSON.stringify({ type: 'queue:join', profile: { ...base, id, nickname, gender } })));
  ws.on('message', (raw) => {
    const ev = JSON.parse(raw.toString());
    if (ev.type === 'match:found') roomId = ev.roomId;
    if (ev.type === 'round:start' && ev.roundIndex < 3) {
      setTimeout(() => {
        state.answeredAt[ev.roundIndex] = Date.now();
        ws.send(JSON.stringify({ type: 'round:answer', roomId, roundIndex: ev.roundIndex, optionId: ev.question.options[0].id }));
        console.log(s(), `${nickname} soru ${ev.roundIndex + 1}'e tıkladı`);
      }, answerDelayMs);
    }
    if (ev.type === 'round:start') console.log(s(), `${nickname}: soru ${ev.roundIndex + 1} ekranda`);
    if (ev.type === 'round:reveal') {
      state.revealAt[ev.reveal.roundIndex] = Date.now();
      if (nickname === 'Ayşe') console.log(s(), `→ soru ${ev.reveal.roundIndex + 1} sonucu açıldı`);
    }
  });
  return state;
}

const a = player('test-ayse', 'Ayşe', 'female', 1200); // answers after 1.2 s
const m = player('test-mehmet', 'Mehmet', 'male', 3500); // answers after 3.5 s

setTimeout(() => {
  for (let r = 0; r < 3; r++) {
    const lastClick = Math.max(a.answeredAt[r] ?? 0, m.answeredAt[r] ?? 0);
    const gap = a.revealAt[r] && lastClick ? a.revealAt[r] - lastClick : NaN;
    console.log(`Soru ${r + 1}: ikinci tıklamadan sonuca geçiş = ${gap} ms`);
  }
  a.ws.close();
  m.ws.close();
  process.exit(0);
}, 22000);
