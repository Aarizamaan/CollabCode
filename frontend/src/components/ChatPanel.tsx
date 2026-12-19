import { useState, useEffect } from 'react';
import * as Y from 'yjs';
import type { ChatMessage } from '../types';

interface ChatPanelProps {
  yDoc: Y.Doc;
  yChat: Y.Array<unknown>;
  username: string;
}

export function ChatPanel({ yDoc, yChat, username }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => yChat.toArray() as ChatMessage[]);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    const sync = () => {
      setMessages(yChat.toArray() as ChatMessage[]);
    };
    sync();
    yChat.observe(sync);
    return () => {
      yChat.unobserve(sync);
    };
  }, [yChat]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    const msg: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      username,
      text: trimmed,
      timestamp: Date.now(),
    };

    yDoc.transact(() => {
      yChat.push([msg]);
    });
    setDraft('');
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 flex flex-col h-72">
      <h3 className="text-sm font-medium text-gray-200 mb-2">Room Chat</h3>
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-gray-500">No messages yet.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="text-xs bg-gray-950 border border-gray-800/80 rounded p-2">
              <div className="flex items-center justify-between mb-0.5">
                <span className="font-medium text-indigo-300">{m.username}</span>
                <span className="text-[10px] text-gray-600">
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-gray-200 whitespace-pre-wrap break-words">{m.text}</p>
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleSend} className="flex gap-1.5 mt-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message room..."
          maxLength={500}
          className="flex-1 bg-gray-950 border border-gray-800 rounded px-2.5 py-1.5 text-xs text-gray-200 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
        >
          Send
        </button>
      </form>
    </div>
  );
}

