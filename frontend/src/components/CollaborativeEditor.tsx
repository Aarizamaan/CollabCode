import { useEffect, useRef, useState } from 'react';
import Editor, { loader, type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';
import { Awareness } from 'y-protocols/awareness';
import { Lock } from 'lucide-react';
import { LANGUAGE_CONFIG, type SupportedLanguage } from '../types';
import { getUserColor } from '../services/collaborationService';

// Use the locally bundled Monaco Editor instead of downloading a second copy from CDN
loader.config({ monaco });

let themeRegistered = false;
function ensurePlaitTheme() {
  if (themeRegistered) return;
  monaco.editor.defineTheme('plait-obsidian', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '626979', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'E8A23B' },
      { token: 'string', foreground: '86EFAC' },
      { token: 'number', foreground: '93C5FD' },
      { token: 'type', foreground: 'FCD34D' },
    ],
    colors: {
      'editor.background': '#07080B',
      'editor.foreground': '#EFECE6',
      'editor.lineHighlightBackground': '#11131A',
      'editorLineNumber.foreground': '#4A5060',
      'editorLineNumber.activeForeground': '#E8A23B',
      'editorCursor.foreground': '#E8A23B',
      'editor.selectionBackground': '#E8A23B30',
      'editorGutter.background': '#07080B',
      'editorWidget.background': '#111318',
      'editorWidget.border': '#252934',
    },
  });
  themeRegistered = true;
}

interface CollaborativeEditorProps {
  yText: Y.Text;
  awareness: Awareness;
  language: SupportedLanguage;
  readOnly?: boolean;
  fontSize?: number;
  wordWrap?: 'on' | 'off';
  minimap?: boolean;
}

function escapeCssContent(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');
}

export function CollaborativeEditor({
  yText,
  awareness,
  language,
  readOnly = false,
  fontSize = 14,
  wordWrap = 'on',
  minimap = false,
}: CollaborativeEditorProps) {
  const [editorInstance, setEditorInstance] = useState<Parameters<OnMount>[0] | null>(null);
  const styleRef = useRef<HTMLStyleElement | null>(null);

  const handleEditorMount: OnMount = (editor) => {
    ensurePlaitTheme();
    monaco.editor.setTheme('plait-obsidian');
    setEditorInstance(editor);
  };

  // Bind Monaco model to Y.Text + Awareness cleanly whenever session changes
  useEffect(() => {
    if (!editorInstance) return;
    const model = editorInstance.getModel();
    if (!model) return;

    const binding = new MonacoBinding(
      yText,
      model,
      new Set([editorInstance]),
      awareness
    );

    return () => {
      binding.destroy();
    };
  }, [editorInstance, yText, awareness]);

  // Keep Monaco syntax highlighting aligned with room language
  useEffect(() => {
    if (!editorInstance) return;
    const model = editorInstance.getModel();
    if (!model) return;

    const monacoId = LANGUAGE_CONFIG[language].monacoId;
    if (model.getLanguageId() !== monacoId) {
      monaco.editor.setModelLanguage(model, monacoId);
    }
  }, [editorInstance, language]);

  // Dynamically generate per-client remote cursor & label styles
  useEffect(() => {
    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-plaitcode-cursors', 'true');
    document.head.appendChild(styleEl);
    styleRef.current = styleEl;

    const updateCursorStyles = () => {
      const rules: string[] = [];
      awareness.getStates().forEach((state, clientId) => {
        if (clientId === awareness.clientID) return;
        const user = state.user as { name?: string; color?: string } | undefined;
        if (!user?.name) return;
        const color = user.color || getUserColor(user.name);
        const label = escapeCssContent(user.name);
        rules.push(`
          .yRemoteSelection-${clientId} { background-color: ${color}30; }
          .yRemoteSelectionHead-${clientId} { border-color: ${color}; }
          .yRemoteSelectionHead-${clientId}::after {
            content: "${label}";
            position: absolute;
            top: -19px;
            left: -2px;
            background-color: ${color};
            color: #ffffff;
            font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
            font-size: 10px;
            font-weight: 600;
            line-height: 1;
            padding: 3px 6px;
            border-radius: 4px 4px 4px 0;
            white-space: nowrap;
            pointer-events: none;
            z-index: 20;
          }
        `);
      });
      if (styleRef.current) {
        styleRef.current.textContent = rules.join('\n');
      }
    };

    updateCursorStyles();
    awareness.on('change', updateCursorStyles);

    return () => {
      awareness.off('change', updateCursorStyles);
      styleEl.remove();
      styleRef.current = null;
    };
  }, [awareness]);

  return (
    <div className="h-full w-full rounded-xl overflow-hidden border border-white/[0.08] bg-[#07080B] relative shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      {readOnly && (
        <div className="bg-[#1B150A] border-b border-[#E8A23B]/25 px-3 py-1.5 text-[11px] font-mono-code text-[#F5C97B] flex items-center gap-2">
          <Lock className="w-3 h-3 text-[#E8A23B]" />
          <span>Host-only editing mode is enabled (read-only)</span>
        </div>
      )}
      <Editor
        height={readOnly ? 'calc(100% - 30px)' : '100%'}
        language={LANGUAGE_CONFIG[language].monacoId}
        theme="vs-dark"
        beforeMount={() => ensurePlaitTheme()}
        onMount={handleEditorMount}
        options={{
          readOnly,
          fontSize,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
          minimap: { enabled: minimap },
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap,
          padding: { top: 18 },
          renderLineHighlight: 'gutter',
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling: true,
          bracketPairColorization: { enabled: true },
          guides: {
            bracketPairs: true,
            indentation: true,
          },
        }}
      />
    </div>
  );
}
