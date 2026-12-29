import { useState, useEffect } from 'react';
import * as Y from 'yjs';
import { MessageSquare, Send } from 'lucide-react';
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
    <div className="pc-panel rounded-xl p-3.5 flex flex-col h-80">
      <h3 className="font-mono-code text-xs uppercase tracking-wider text-[var(--pc-text-secondary)] mb-2.5 inline-flex items-center gap-1.5">
        <MessageSquare className="w-3.5 h-3.5 text-[var(--pc-amber)]" /> Room Chat
      </h3>
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-[var(--pc-text-muted)]">No messages yet.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="text-xs bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg p-2.5">
              <div className="flex items-center justify-between mb-0.5">
                <span className="font-medium text-[var(--pc-amber)]">{m.username}</span>
                <span className="font-mono-code text-[10px] text-[var(--pc-text-muted)]">
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-[var(--pc-text)] whitespace-pre-wrap break-words">{m.text}</p>
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleSend} className="flex gap-1.5 mt-2.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Message room..."
          maxLength={500}
          className="flex-1 bg-[var(--pc-surface-code)] border border-[var(--pc-border)] rounded-lg px-2.5 py-2 text-xs text-[var(--pc-text)] focus:border-[var(--pc-amber)] focus:outline-none placeholder-[var(--pc-text-muted)]"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="px-3 py-2 rounded-lg bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] text-[var(--pc-amber-ink)] text-xs font-semibold inline-flex items-center gap-1 transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
