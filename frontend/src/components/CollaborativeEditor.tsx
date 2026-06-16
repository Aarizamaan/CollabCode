import { useEffect, useRef } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import * as Y from 'yjs';
import { MonacoBinding } from 'y-monaco';
import { LANGUAGE_CONFIG, type SupportedLanguage } from '../types';

interface CollaborativeEditorProps {
  yText: Y.Text;
  language: SupportedLanguage;
}

export function CollaborativeEditor({ yText, language }: CollaborativeEditorProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const bindingRef = useRef<MonacoBinding | null>(null);

  const handleEditorMount: OnMount = (editor) => {
    editorRef.current = editor;

    const model = editor.getModel();
    if (model) {
      monaco.editor.setModelLanguage(model, LANGUAGE_CONFIG[language].monacoId);
    }

    bindingRef.current = new MonacoBinding(
      yText,
      editor.getModel()!,
      new Set([editor])
    );
  };

  useEffect(() => {
    const editor = editorRef.current;
    const model = editor?.getModel();
    if (!model) return;

    const monacoId = LANGUAGE_CONFIG[language].monacoId;
    if (model.getLanguageId() !== monacoId) {
      monaco.editor.setModelLanguage(model, monacoId);
      console.log('[Language] Monaco model language updated:', monacoId);
    }
  }, [language]);

  useEffect(() => {
    return () => {
      if (bindingRef.current) {
        bindingRef.current.destroy();
        bindingRef.current = null;
      }
    };
  }, []);

  return (
    <div className="h-full w-full rounded-lg overflow-hidden border border-gray-800">
      <Editor
        height="100%"
        language={LANGUAGE_CONFIG[language].monacoId}
        theme="vs-dark"
        onMount={handleEditorMount}
        options={{
          fontSize: 14,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
          minimap: { enabled: false },
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
          padding: { top: 12 },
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
