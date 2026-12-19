import assert from 'node:assert/strict';
import * as Y from 'yjs';

const baseUrl = process.env.E2E_BASE_URL;
const wsBaseUrl = baseUrl.replace(/^http/, 'ws');

async function jsonPost(path, body, token) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

function connectClient(roomCode, ticket, doc) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${wsBaseUrl}/ws/yjs/${roomCode}?ticket=${ticket}`);
    ws.binaryType = 'arraybuffer';
    let epoch = 0n;
    let lastSeq = 0;

    const sendSync = (update) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      const frame = new Uint8Array(1 + update.length);
      frame[0] = 0x00;
      frame.set(update, 1);
      ws.send(frame);
    };

    const sendCompact = (overrideEpoch = epoch, overrideAck = lastSeq) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      const full = Y.encodeStateAsUpdate(doc);
      const frame = new Uint8Array(17 + full.length);
      frame[0] = 0x02;
      const view = new DataView(frame.buffer);
      view.setBigInt64(1, overrideEpoch, false);
      view.setBigUint64(9, BigInt(overrideAck), false);
      frame.set(full, 17);
      ws.send(frame);
    };

    doc.on('update', (u, origin) => {
      if (origin !== 'remote') sendSync(u);
    });

    ws.addEventListener('message', (event) => {
      const data = new Uint8Array(event.data);
      const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
      if (data[0] === 0x03) {
        let offset = 1;
        epoch = view.getBigInt64(offset, false);
        offset += 8;
        const baseSeq = Number(view.getBigUint64(offset, false));
        offset += 8;
        const baseLen = view.getInt32(offset, false);
        offset += 4;
        const base = data.subarray(offset, offset + baseLen);
        offset += baseLen;
        const count = view.getInt32(offset, false);
        offset += 4;
        let maxSeq = baseSeq;
        const updates = [];
        for (let i = 0; i < count; i++) {
          const seq = Number(view.getBigUint64(offset, false));
          offset += 8;
          const len = view.getInt32(offset, false);
          offset += 4;
          updates.push(data.subarray(offset, offset + len));
          offset += len;
          if (seq > maxSeq) maxSeq = seq;
        }
        doc.transact(() => {
          if (base.length > 0) Y.applyUpdate(doc, base, 'remote');
          for (const u of updates) Y.applyUpdate(doc, u, 'remote');
        }, 'remote');
        lastSeq = maxSeq;
        resolve({ ws, epoch, sendCompact, sendFull: () => sendSync(Y.encodeStateAsUpdate(doc)) });
      } else if (data[0] === 0x00) {
        const seq = Number(view.getBigUint64(1, false));
        Y.applyUpdate(doc, data.subarray(9), 'remote');
        lastSeq = Math.max(lastSeq, seq);
      }
    });

    ws.addEventListener('error', (err) => reject(err));
  });
}

async function run() {
  const { data: alice } = await jsonPost('/api/auth/register', {
    username: 'e2e_alice',
    email: 'e2e_alice@example.com',
    password: 'password123',
  });
  const { data: bob } = await jsonPost('/api/auth/register', {
    username: 'e2e_bob',
    email: 'e2e_bob@example.com',
    password: 'password123',
  });
  const { data: room } = await jsonPost('/api/rooms', { name: 'E2E Room' }, alice.token);
  await jsonPost('/api/rooms/join', { roomCode: room.roomCode }, bob.token);

  const t1 = (await jsonPost(`/api/rooms/${room.roomCode}/ws-ticket`, {}, alice.token)).data.ticket;
  const docA = new Y.Doc();
  const clientA = await connectClient(room.roomCode, t1, docA);

  // Paste >50 KB document to verify Tomcat WS buffer enlargement
  const largeBlock = '// ' + 'x'.repeat(55_000) + '\n';
  docA.getText('monaco').insert(0, largeBlock);
  await new Promise((r) => setTimeout(r, 150));

  // Late joiner Bob joins BEFORE compaction and must receive the full >50 KB doc
  const t2 = (await jsonPost(`/api/rooms/${room.roomCode}/ws-ticket`, {}, bob.token)).data.ticket;
  const docB = new Y.Doc();
  const clientB = await connectClient(room.roomCode, t2, docB);
  assert.equal(docB.getText('monaco').toString(), largeBlock);

  // Send a stale-epoch compaction (must be ignored by server), then valid compaction
  clientB.sendCompact(clientB.epoch ^ 0x1111n, 9999);
  await new Promise((r) => setTimeout(r, 50));
  clientB.sendCompact();
  await new Promise((r) => setTimeout(r, 100));
  clientA.ws.close();
  clientB.ws.close();
  await new Promise((r) => setTimeout(r, 200));

  // Re-open room after eviction -> new epoch -> verify persisted state reloads cleanly
  const t3 = (await jsonPost(`/api/rooms/${room.roomCode}/ws-ticket`, {}, alice.token)).data.ticket;
  const docReload = new Y.Doc();
  const clientReload = await connectClient(room.roomCode, t3, docReload);
  assert.equal(docReload.getText('monaco').toString(), largeBlock);
  assert.notEqual(clientReload.epoch, clientA.epoch);
  clientReload.ws.close();

  console.log('E2E_YJS_RELAY_OK');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
