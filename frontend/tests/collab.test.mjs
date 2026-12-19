import test from 'node:test';
import assert from 'node:assert/strict';
import * as Y from 'yjs';
import { Awareness, encodeAwarenessUpdate, applyAwarenessUpdate } from 'y-protocols/awareness';

/**
 * Mirrors YjsRoom + CollaborationProvider wire framing to verify convergence under:
 * 1) Late joiners after uncompacted updates
 * 2) Offline edits merged on reconnect
 * 3) Partial ack compaction
 * 4) Minimal diff application preserving unrelated concurrent edits
 */
class InMemoryYjsRoom {
  constructor() {
    this.baseState = new Uint8Array(0);
    this.baseSeq = 0;
    this.nextSeq = 1;
    this.log = [];
  }

  appendUpdate(update) {
    const seq = this.nextSeq++;
    this.log.push({ seq, data: update });
    return seq;
  }

  compact(ackSeq, fullState) {
    if (ackSeq < this.baseSeq) return;
    this.baseState = fullState;
    this.baseSeq = Math.max(this.baseSeq, ackSeq);
    this.log = this.log.filter((entry) => entry.seq > ackSeq);
  }

  join(doc) {
    let maxSeq = this.baseSeq;
    doc.transact(() => {
      if (this.baseState.length > 0) Y.applyUpdate(doc, this.baseState, 'remote');
      for (const entry of this.log) {
        Y.applyUpdate(doc, entry.data, 'remote');
        if (entry.seq > maxSeq) maxSeq = entry.seq;
      }
    }, 'remote');
    return maxSeq;
  }
}

test('late joiner converges after uncompacted updates and partial ack compaction', () => {
  const room = new InMemoryYjsRoom();
  const docA = new Y.Doc();
  const textA = docA.getText('monaco');

  docA.on('update', (u, origin) => {
    if (origin !== 'remote') room.appendUpdate(u);
  });

  textA.insert(0, 'line 1\nline 2\n');
  const ackAt2 = room.nextSeq - 1;
  room.compact(ackAt2, Y.encodeStateAsUpdate(docA));

  // More edits happen AFTER compaction
  textA.insert(textA.length, 'line 3\nline 4\nline 5\n');

  // Late joiner B joins before another compaction
  const docB = new Y.Doc();
  room.join(docB);
  assert.equal(docB.getText('monaco').toString(), docA.getText('monaco').toString());

  // B makes an edit and compacts with stale ackAt2 (preserving any newer updates)
  docB.on('update', (u, origin) => {
    if (origin !== 'remote') room.appendUpdate(u);
  });
  docB.getText('monaco').insert(0, '// header\n');
  room.compact(ackAt2, Y.encodeStateAsUpdate(docB));

  // Late joiner C joins and must still see everything
  const docC = new Y.Doc();
  room.join(docC);
  assert.equal(docC.getText('monaco').toString(), docB.getText('monaco').toString());
});

test('offline edits converge cleanly when reconnecting client pushes full state', () => {
  const room = new InMemoryYjsRoom();
  const docA = new Y.Doc();
  const docB = new Y.Doc();
  let bOnline = true;

  docA.on('update', (u, origin) => {
    if (origin !== 'remote') {
      room.appendUpdate(u);
      if (bOnline) Y.applyUpdate(docB, u, 'remote');
    }
  });
  docB.on('update', (u, origin) => {
    if (origin !== 'remote' && bOnline) {
      room.appendUpdate(u);
      Y.applyUpdate(docA, u, 'remote');
    }
  });

  docA.getText('monaco').insert(0, 'initial();\n');
  assert.equal(docB.getText('monaco').toString(), 'initial();\n');

  // B goes offline; both edit concurrently
  bOnline = false;
  docA.getText('monaco').insert(docA.getText('monaco').length, 'fromA();\n');
  docB.getText('monaco').insert(0, '// fromB\n');

  // B reconnects: applies room state, then pushes full state to room & A
  bOnline = true;
  room.join(docB);
  const fullB = Y.encodeStateAsUpdate(docB);
  room.appendUpdate(fullB);
  Y.applyUpdate(docA, fullB, 'remote');

  assert.equal(docA.getText('monaco').toString(), docB.getText('monaco').toString());
  assert.ok(docA.getText('monaco').toString().includes('// fromB'));
  assert.ok(docA.getText('monaco').toString().includes('fromA();'));
});

test('awareness syncs cursor and user metadata across clients', () => {
  const docA = new Y.Doc();
  const docB = new Y.Doc();
  const awA = new Awareness(docA);
  const awB = new Awareness(docB);

  awA.setLocalStateField('user', { name: 'alice', color: '#6366f1', isHost: true });
  const encoded = encodeAwarenessUpdate(awA, [docA.clientID]);
  applyAwarenessUpdate(awB, encoded, 'remote');

  const state = awB.getStates().get(docA.clientID);
  assert.equal(state?.user?.name, 'alice');
  assert.equal(state?.user?.isHost, true);

  awA.destroy();
  awB.destroy();
});

test('minimal diff helper preserves concurrent edits outside changed region', () => {
  const docA = new Y.Doc();
  const docB = new Y.Doc();
  const textA = docA.getText('monaco');
  const textB = docB.getText('monaco');

  textA.insert(0, 'int x = 1\nint y = 2;\n');
  Y.applyUpdate(docB, Y.encodeStateAsUpdate(docA));

  // Minimal diff on A: fix missing semicolon on line 1 while B appends line 3
  const nextText = 'int x = 1;\nint y = 2;\n';
  const current = textA.toString();
  let prefix = 0;
  while (prefix < current.length && current[prefix] === nextText[prefix]) prefix++;
  let cEnd = current.length;
  let nEnd = nextText.length;
  while (cEnd > prefix && nEnd > prefix && current[cEnd - 1] === nextText[nEnd - 1]) {
    cEnd--;
    nEnd--;
  }
  docA.transact(() => {
    if (cEnd > prefix) textA.delete(prefix, cEnd - prefix);
    if (nEnd > prefix) textA.insert(prefix, nextText.slice(prefix, nEnd));
  });

  textB.insert(textB.length, 'int z = 3;\n');

  Y.applyUpdate(docA, Y.encodeStateAsUpdate(docB));
  Y.applyUpdate(docB, Y.encodeStateAsUpdate(docA));

  assert.equal(textA.toString(), 'int x = 1;\nint y = 2;\nint z = 3;\n');
  assert.equal(textB.toString(), textA.toString());
});

