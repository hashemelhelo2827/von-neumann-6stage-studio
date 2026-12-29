import { useEffect, useRef } from 'react';
import Editor, { Monaco } from '@monaco-editor/react';
import type * as monacoEditor from 'monaco-editor';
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

  monaco.editor.defineTheme('studio-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '1D4ED8', fontStyle: 'bold' },
      { token: 'register', foreground: 'B45309' },
      { token: 'number', foreground: '0F766E' },
      { token: 'label', foreground: '111827', fontStyle: 'bold' },
      { token: 'directive', foreground: '6B7280', fontStyle: 'bold' },
      { token: 'comment', foreground: '9CA3AF', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#111827',
      'editorLineNumber.foreground': '#CBD5E1',
      'editorLineNumber.activeForeground': '#475569',
      'editor.lineHighlightBackground': '#F8FAFC',
      'editorCursor.foreground': '#2563EB',
    },
  });

  monaco.editor.defineTheme('studio-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '93C5FD', fontStyle: 'bold' },
      { token: 'register', foreground: 'FCD34D' },
      { token: 'number', foreground: '5EEAD4' },
      { token: 'label', foreground: 'F1F5F9', fontStyle: 'bold' },
      { token: 'directive', foreground: '94A3B8', fontStyle: 'bold' },
      { token: 'comment', foreground: '64748B', fontStyle: 'italic' },
    ],
    colors: {
      'editor.background': '#16191F',
      'editor.foreground': '#E2E8F0',
      'editorLineNumber.foreground': '#475569',
      'editorLineNumber.activeForeground': '#CBD5E1',
      'editor.lineHighlightBackground': '#1F232B',
      'editorCursor.foreground': '#60A5FA',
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
          detail: `32-bit register R${r}`,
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
            detail: 'Label',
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
  const { source, setSource, assembled, trace, cycleIndex, editorTab, setEditorTab, followedPc, setFollowedPc, theme } = useSimulatorStore();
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
    const stageEntries: Array<[string, number | null, string, string]> = [
      ['IF', snap.stages.if.valid ? snap.stages.if.sourceLine : null, 'stage-gutter-if', ''],
      ['ID', snap.stages.id.valid ? snap.stages.id.sourceLine : null, 'stage-gutter-id', snap.stages.id.status.startsWith('swap') ? 'editor-stage-tag-fwd' : ''],
      ['EX1', snap.stages.ex1.valid ? snap.stages.ex1.sourceLine : null, 'stage-gutter-ex1', snap.wires.fwdA !== 0 || snap.wires.fwdB !== 0 ? 'editor-stage-tag-fwd' : ''],
      ['EX2', snap.stages.ex2.valid ? snap.stages.ex2.sourceLine : null, 'stage-gutter-ex2', snap.wires.ex2Redirect ? 'editor-stage-tag-flush' : snap.wires.ex2ToRam ? 'editor-stage-tag-mem' : ''],
      ['MEM', snap.stages.mem.valid ? snap.stages.mem.sourceLine : null, 'stage-gutter-mem', 'editor-stage-tag-mem'],
      ['WB', snap.stages.wb.valid ? snap.stages.wb.sourceLine : null, 'stage-gutter-wb', 'editor-stage-tag-wb'],
    ];
    const lineTags = new Map<number, { labels: string[]; cls: string; tagCls: string }>();
    for (const [label, line, cls, tagCls] of stageEntries) {
      if (!line) continue;
      const cur = lineTags.get(line);
      if (cur) {
        cur.labels.push(label);
      } else {
        lineTags.set(line, { labels: [label], cls, tagCls });
      }
    }
    const model = editor.getModel();
    if (!model) return;
    for (const [line, info] of lineTags.entries()) {
      if (line < 1 || line > model.getLineCount()) continue;
      const addr = assembled.lineToAddr[line];
      const isFollowed = followedPc !== null && addr === followedPc;
      const maxCol = model.getLineMaxColumn(line);
      decorations.push({
        range: new monaco.Range(line, 1, line, 1),
        options: {
          isWholeLine: true,
          linesDecorationsClassName: info.cls,
          className: isFollowed ? 'editor-line-followed' : undefined,
          hoverMessage: { value: `Active in **${info.labels.join(', ')}** (click line number to follow)` },
        },
      });
      decorations.push({
        range: new monaco.Range(line, maxCol, line, maxCol),
        options: {
          after: {
            content: `  [${info.labels.join('·')}]`,
            inlineClassName: `editor-stage-tag ${info.tagCls}`,
          },
        },
      });
    }
    if (followedPc !== null) {
      const fLine = assembled.addrToLine[followedPc];
      if (fLine && !lineTags.has(fLine)) {
        decorations.push({
          range: new monaco.Range(fLine, 1, fLine, 1),
          options: { isWholeLine: true, className: 'editor-line-followed' },
        });
      }
    }
    decoRef.current = editor.deltaDecorations(decoRef.current, decorations);
  }, [snap, assembled, followedPc]);

  return (
    <aside
      className="flex flex-col h-full border-r min-w-0 overflow-hidden"
      style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}
    >
      <div
        className="flex items-center justify-between px-3 h-10 border-b shrink-0"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-4 h-full">
          {(['asm', 'listing'] as const).map((tab) => {
            const active = editorTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setEditorTab(tab)}
                className="h-full text-[12px] font-medium cursor-pointer border-b-2 transition-colors"
                style={{
                  borderColor: active ? 'var(--accent-active)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {tab === 'asm' ? 'Assembly' : 'Machine Code'}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-mono" style={{ color: assembled.ok ? 'var(--text-dim)' : 'var(--sig-flush)' }}>
          {assembled.ok ? `${assembled.listing.length}W` : `${assembled.diagnostics.length} err`}
        </span>
      </div>

      <div className="flex-1 min-h-0 relative">
        {editorTab === 'asm' ? (
          <Editor
            language={LANG_ID}
            value={source}
            theme={theme === 'dark' ? 'studio-dark' : 'studio-light'}
            beforeMount={registerF26Language}
            onMount={(editor, monaco) => {
              editorRef.current = editor;
              monacoRef.current = monaco;
              editor.onMouseDown((ev) => {
                const ln = ev.target.position?.lineNumber;
                if (!ln) return;
                const state = useSimulatorStore.getState();
                const addr = state.assembled.lineToAddr[ln];
                if (addr !== undefined && ev.target.type === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS) {
                  state.setFollowedPc(addr);
                }
              });
            }}
            onChange={(val) => setSource(val ?? '')}
            options={{
              minimap: { enabled: false },
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              fontSize: 12.5,
              lineHeight: 21,
              lineNumbersMinChars: 3,
              glyphMargin: false,
              folding: false,
              scrollBeyondLastLine: false,
              renderLineHighlight: 'gutter',
              quickSuggestions: { other: true, comments: false, strings: false },
              suggestOnTriggerCharacters: true,
              tabSize: 2,
              automaticLayout: true,
              padding: { top: 10, bottom: 10 },
            }}
          />
        ) : (
          <div className="h-full overflow-auto font-mono text-[11px] px-2 py-1">
            {assembled.listing.map((entry) => {
              const isPc = snap?.pc === entry.addr;
              const isFollowed = followedPc === entry.addr;
              const d = decodeWord1(entry.word);
              return (
                <div
                  key={entry.addr}
                  onClick={() => !entry.isPayload && setFollowedPc(entry.addr)}
                  className="flex items-center justify-between gap-2 px-2 py-1 rounded-[4px] cursor-pointer"
                  style={{
                    backgroundColor: isFollowed ? 'var(--sig-data-bg)' : isPc ? 'var(--bg-elevated)' : 'transparent',
                    color: isFollowed || isPc ? 'var(--sig-data)' : entry.isPayload ? 'var(--text-dim)' : 'var(--text-primary)',
                  }}
                >
                  <span className="w-8 shrink-0 opacity-75">{hex(entry.addr, 3)}</span>
                  <span className="w-18 shrink-0 font-medium">{hex(entry.word, 8)}</span>
                  <span className="flex-1 truncate text-right opacity-80">
                    {entry.isPayload || entry.addr <= 3 ? 'data' : entry.desc || d.opcode.toString(16)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!assembled.ok && (
        <div
          className="border-t px-3 py-2 max-h-24 overflow-y-auto shrink-0 text-[11px] font-mono"
          style={{ backgroundColor: 'var(--sig-flush-bg)', borderColor: 'var(--border-subtle)', color: 'var(--sig-flush)' }}
        >
          {assembled.diagnostics.slice(0, 4).map((diag, i) => (
            <div key={i}>{diag.message}</div>
          ))}
        </div>
      )}
    </aside>
  );
}
