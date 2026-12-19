import { useEffect, useRef, useState } from 'react';
import Editor, { loader, type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';
import { Awareness } from 'y-protocols/awareness';
import { LANGUAGE_CONFIG, type SupportedLanguage } from '../types';
import { getUserColor } from '../services/collaborationService';

// Use the locally bundled Monaco Editor instead of downloading a second copy from CDN
loader.config({ monaco });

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
    styleEl.setAttribute('data-collabcode-cursors', 'true');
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
          .yRemoteSelection-${clientId} { background-color: ${color}33; }
          .yRemoteSelectionHead-${clientId} { border-color: ${color}; }
          .yRemoteSelectionHead-${clientId}::after {
            content: "${label}";
            position: absolute;
            top: -18px;
            left: -2px;
            background-color: ${color};
            color: #ffffff;
            font-size: 10px;
            font-weight: 600;
            line-height: 1;
            padding: 2px 5px;
            border-radius: 3px 3px 3px 0;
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
    <div className="h-full w-full rounded-lg overflow-hidden border border-gray-800 relative">
      {readOnly && (
        <div className="bg-amber-950/80 border-b border-amber-800/60 px-3 py-1 text-xs text-amber-300 flex items-center justify-between">
          <span>Host-only editing mode is enabled (read-only)</span>
        </div>
      )}
      <Editor
        height={readOnly ? 'calc(100% - 26px)' : '100%'}
        language={LANGUAGE_CONFIG[language].monacoId}
        theme="vs-dark"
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
