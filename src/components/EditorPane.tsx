import { useEffect, useRef } from 'react';
import Editor, { Monaco } from '@monaco-editor/react';
import type * as monacoEditor from 'monaco-editor';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { ISA_BY_MNEMONIC, ISA_SPECS, decodeWord1, hex } from '../core/isa';
import { useSimulatorStore } from '../store/useSimulatorStore';

const LANG_ID = 'f26-asm';
let languageRegistered = false;

function registerF26Language(monaco: Monaco) {
  if (languageRegistered) return;
  languageRegistered = true;

  monaco.languages.register({ id: LANG_ID });

  const mnemonics = ISA_SPECS.map((s) => s.mnemonic);

  monaco.languages.setMonarchTokensProvider(LANG_ID, {
    ignoreCase: true,
    tokenizer: {
      root: [
        [/(;|#|\/\/).*$/, 'comment'],
        [/^\s*\.ORG\b/, 'directive'],
        [/\b[A-Za-z_][A-Za-z0-9_]*:/, 'label'],
        [/\bR[0-7]\b/, 'register'],
        [new RegExp(`\\b(${mnemonics.join('|')})\\b`), 'keyword'],
        [/[+-]?(?:0x)?[0-9A-Fa-f]+/, 'number'],
        [/[(),:]/, 'delimiter'],
      ],
    },
  });

  monaco.editor.defineTheme('oscilloscope-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '38BDF8', fontStyle: 'bold' },
      { token: 'register', foreground: 'F59E0B' },
      { token: 'number', foreground: '2DD4BF' },
      { token: 'label', foreground: 'A78BFA', fontStyle: 'bold' },
      { token: 'directive', foreground: 'FB7185', fontStyle: 'bold' },
      { token: 'comment', foreground: '5C6878', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': '#0E131A',
      'editor.foreground': '#E6EDF3',
      'editorLineNumber.foreground': '#4B5768',
      'editorLineNumber.activeForeground': '#8B98A8',
      'editor.lineHighlightBackground': '#1A222E88',
      'editorCursor.foreground': '#38BDF8',
      'editor.selectionBackground': '#264F78AA',
    },
  });

  monaco.editor.defineTheme('blueprint-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '0284C7', fontStyle: 'bold' },
      { token: 'register', foreground: 'B45309' },
      { token: 'number', foreground: '0F766E' },
      { token: 'label', foreground: '7C3AED', fontStyle: 'bold' },
      { token: 'directive', foreground: 'BE123C', fontStyle: 'bold' },
      { token: 'comment', foreground: '64748B', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': '#F8FAFC',
      'editor.foreground': '#0F172A',
      'editorLineNumber.foreground': '#94A3B8',
      'editor.lineHighlightBackground': '#E2E8F088',
    },
  });

  monaco.languages.registerCompletionItemProvider(LANG_ID, {
    provideCompletionItems: (model: monacoEditor.editor.ITextModel, position: monacoEditor.Position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };

      const items: monacoEditor.languages.CompletionItem[] = [];

      for (const spec of ISA_SPECS) {
        items.push({
          label: spec.mnemonic,
          kind: monaco.languages.CompletionItemKind.Keyword,
          insertText: spec.snippet,
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          detail: `${spec.syntax} (${spec.wordCount}W)`,
          documentation: `${spec.summary}\nFlags: ${spec.flags}`,
          range,
        });
      }

      items.push({
        label: '.ORG',
        kind: monaco.languages.CompletionItemKind.Module,
        insertText: '.ORG ${1:10}',
        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
        detail: 'Set assembly address (hex 0..FFF)',
        range,
      });

      for (let r = 0; r < 8; r++) {
        items.push({
          label: `R${r}`,
          kind: monaco.languages.CompletionItemKind.Variable,
          insertText: `R${r}`,
          detail: `32-bit GP Register R${r}`,
          range,
        });
      }

      const text = model.getValue();
      const labelMatches = text.matchAll(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:/gm);
      const seen = new Set<string>();
      for (const m of labelMatches) {
        const name = m[1];
        if (!seen.has(name.toUpperCase())) {
          seen.add(name.toUpperCase());
          items.push({
            label: name,
            kind: monaco.languages.CompletionItemKind.Reference,
            insertText: name,
            detail: 'Program label',
            range,
          });
        }
      }

      return { suggestions: items };
    },
  });

  monaco.languages.registerHoverProvider(LANG_ID, {
    provideHover: (model: monacoEditor.editor.ITextModel, position: monacoEditor.Position) => {
      const w = model.getWordAtPosition(position);
      if (!w) return null;
      const spec = ISA_BY_MNEMONIC[w.word.toUpperCase()];
      if (!spec) return null;
      return {
        range: new monaco.Range(position.lineNumber, w.startColumn, position.lineNumber, w.endColumn),
        contents: [
          { value: `**${spec.mnemonic}** — \`${spec.syntax}\`` },
          { value: `${spec.summary}  \nWords: \`${spec.wordCount}\` · Opcode: \`${spec.opcode.toString(2).padStart(6, '0')}\` · Flags: \`${spec.flags}\`` },
        ],
      };
    },
  });
}

export function EditorPane() {
  const {
    source,
    setSource,
    assembled,
    trace,
    cycleIndex,
    editorTab,
    setEditorTab,
    theme,
  } = useSimulatorStore();

  const editorRef = useRef<monacoEditor.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decoRef = useRef<string[]>([]);

  const snap = trace.snapshots[cycleIndex];

  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor) return;
    const model = editor.getModel();
    if (!model) return;

    const markers: monacoEditor.editor.IMarkerData[] = assembled.diagnostics.map((d) => ({
      startLineNumber: d.line,
      endLineNumber: d.line,
      startColumn: d.startColumn,
      endColumn: Math.max(d.endColumn, d.startColumn + 1),
      message: d.message,
      severity: d.severity === 'error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
    }));
    monaco.editor.setModelMarkers(model, 'f26-assembler', markers);
  }, [assembled]);

  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor || !snap) return;

    const decorations: monacoEditor.editor.IModelDeltaDecoration[] = [];
    const stageEntries: Array<[string, number | null, string]> = [
      ['IF', snap.stages.if.valid ? snap.stages.if.sourceLine : null, 'stage-gutter-if'],
      ['ID', snap.stages.id.valid ? snap.stages.id.sourceLine : null, 'stage-gutter-id'],
      ['EX1', snap.stages.ex1.valid ? snap.stages.ex1.sourceLine : null, 'stage-gutter-ex1'],
      ['EX2', snap.stages.ex2.valid ? snap.stages.ex2.sourceLine : null, 'stage-gutter-ex2'],
      ['MEM', snap.stages.mem.valid ? snap.stages.mem.sourceLine : null, 'stage-gutter-mem'],
      ['WB', snap.stages.wb.valid ? snap.stages.wb.sourceLine : null, 'stage-gutter-wb'],
    ];

    const usedLines = new Set<number>();
    for (const [label, line, cls] of stageEntries) {
      if (!line || usedLines.has(line)) continue;
      usedLines.add(line);
      decorations.push({
        range: new monaco.Range(line, 1, line, 1),
        options: {
          isWholeLine: true,
          linesDecorationsClassName: cls,
          hoverMessage: { value: `Active in **${label}**` },
        },
      });
    }

    decoRef.current = editor.deltaDecorations(decoRef.current, decorations);
  }, [snap]);

  return (
    <aside
      className="flex flex-col h-full border-r min-w-0 overflow-hidden"
      style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
    >
      <div
        className="flex items-center justify-between px-2 h-9 border-b shrink-0"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-1">
          <button
            onClick={() => setEditorTab('asm')}
            className="px-2.5 h-6 rounded text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: editorTab === 'asm' ? 'var(--bg-elevated)' : 'transparent',
              color: editorTab === 'asm' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            Assembly
          </button>
          <button
            onClick={() => setEditorTab('listing')}
            className="px-2.5 h-6 rounded text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: editorTab === 'listing' ? 'var(--bg-elevated)' : 'transparent',
              color: editorTab === 'listing' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            Machine Code
          </button>
        </div>
        <span className="text-[11px] font-mono" style={{ color: assembled.ok ? 'var(--stage-wb)' : 'var(--sig-flush)' }}>
          {assembled.ok ? `${assembled.listing.length}W` : `${assembled.diagnostics.length} err`}
        </span>
      </div>

      <div className="flex-1 min-h-0 relative">
        {editorTab === 'asm' ? (
          <Editor
            language={LANG_ID}
            value={source}
            theme={theme === 'dark' ? 'oscilloscope-dark' : 'blueprint-light'}
            beforeMount={registerF26Language}
            onMount={(editor, monaco) => {
              editorRef.current = editor;
              monacoRef.current = monaco;
            }}
            onChange={(val) => setSource(val ?? '')}
            options={{
              minimap: { enabled: false },
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 12.5,
              lineHeight: 20,
              lineNumbersMinChars: 3,
              glyphMargin: false,
              folding: false,
              scrollBeyondLastLine: false,
              renderLineHighlight: 'gutter',
              quickSuggestions: { other: true, comments: false, strings: false },
              suggestOnTriggerCharacters: true,
              tabSize: 2,
              automaticLayout: true,
              padding: { top: 8, bottom: 8 },
            }}
          />
        ) : (
          <div className="h-full overflow-auto font-mono text-[11px]" style={{ backgroundColor: 'var(--bg-input)' }}>
            <table className="w-full border-collapse">
              <thead className="sticky top-0" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                <tr className="text-left border-b" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <th className="py-1.5 px-2 font-medium">Addr</th>
                  <th className="py-1.5 px-2 font-medium">Word</th>
                  <th className="py-1.5 px-2 font-medium">OP / Regs</th>
                  <th className="py-1.5 px-2 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {assembled.listing.map((entry) => {
                  const isPc = snap?.pc === entry.addr;
                  const d = decodeWord1(entry.word);
                  return (
                    <tr
                      key={entry.addr}
                      className="border-b"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: isPc ? 'rgba(56, 189, 248, 0.14)' : 'transparent',
                        color: entry.isPayload ? 'var(--text-muted)' : 'var(--text-primary)',
                      }}
                    >
                      <td className="py-1 px-2 whitespace-nowrap" style={{ color: isPc ? 'var(--stage-if)' : 'var(--text-muted)' }}>
                        {hex(entry.addr, 3)}
                      </td>
                      <td className="py-1 px-2 whitespace-nowrap" style={{ color: 'var(--stage-mem)' }}>
                        {hex(entry.word, 8)}
                      </td>
                      <td className="py-1 px-2 whitespace-nowrap text-[10px]" style={{ color: 'var(--text-dim)' }}>
                        {entry.isPayload || entry.addr <= 3
                          ? 'payload'
                          : `${d.opcode.toString(2).padStart(6, '0')} ${d.ra}/${d.rb}/${d.rdst}`}
                      </td>
                      <td className="py-1 px-2 truncate max-w-[140px]">{entry.desc}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div
        className="border-t px-2.5 py-1.5 max-h-24 overflow-y-auto shrink-0 text-[11px] font-mono"
        style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)' }}
      >
        {assembled.ok ? (
          <div className="flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--stage-wb)' }} />
            <span className="truncate">
              Assembled {assembled.listing.length} words · {Object.keys(assembled.labels).length} labels · Ctrl+Space autocomplete
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {assembled.diagnostics.slice(0, 5).map((diag, i) => (
              <div key={i} className="flex items-start gap-1.5" style={{ color: 'var(--sig-flush)' }}>
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{diag.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
