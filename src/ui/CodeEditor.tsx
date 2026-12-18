import { useEffect, useRef } from 'react';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  type DecorationSet,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, syntaxHighlighting, indentUnit } from '@codemirror/language';
import { tags } from '@lezer/highlight';

const cyberHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#C084FC', fontWeight: '600' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName)], color: '#22D3EE' },
  { tag: [tags.number, tags.bool, tags.null], color: '#FBBF24' },
  { tag: tags.string, color: '#34D399' },
  { tag: tags.comment, color: '#8294AC', fontStyle: 'italic' },
  { tag: [tags.operator, tags.punctuation], color: '#94A3B8' },
  { tag: tags.variableName, color: '#F1F5F9' },
  { tag: tags.self, color: '#FB7185' },
]);

/** v8: tô sáng dòng lỗi (gợi ý theo lỗi chỉ thẳng vào dòng code). Tự xoá khi sửa code. */
const setErrorLine = StateEffect.define<number | null>();
const errorLineDeco = Decoration.line({ class: 'cm-error-line' });
const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    let next = tr.docChanged ? Decoration.none : deco.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setErrorLine)) continue;
      const lineNo = e.value;
      if (lineNo === null || lineNo < 1 || lineNo > tr.state.doc.lines) {
        next = Decoration.none;
      } else {
        next = Decoration.set([errorLineDeco.range(tr.state.doc.line(lineNo).from)]);
      }
    }
    return next;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const cyberTheme = EditorView.theme(
  {
    '&': {
      color: '#F1F5F9',
      backgroundColor: 'transparent',
      height: '100%',
    },
    '.cm-content': {
      caretColor: '#22D3EE',
      padding: '14px 12px',
    },
    '.cm-error-line': {
      backgroundColor: 'rgba(239, 68, 68, 0.22)',
      boxShadow: 'inset 3px 0 0 #EF4444',
    },
  },
  { dark: true }
);

interface CodeEditorProps {
  value: string;
  onChange: (val: string) => void;
  onSubmitShortcut: () => void;
  disabled?: boolean;
  focusTrigger: number;
  /** Insert `text` as a new line below the cursor line (same indent). Bump `id` to trigger. */
  insertRequest?: { text: string; id: number } | null;
  /** v8: dòng lỗi cần tô đỏ (1-based), null để xoá. */
  errorLine?: number | null;
  ariaLabel?: string;
}

export function CodeEditor({
  value,
  onChange,
  onSubmitShortcut,
  disabled = false,
  focusTrigger,
  insertRequest,
  errorLine = null,
  ariaLabel = 'Khung viết hàm Python',
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onSubmitRef = useRef(onSubmitShortcut);

  onChangeRef.current = onChange;
  onSubmitRef.current = onSubmitShortcut;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const runShortcut = keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          onSubmitRef.current();
          return true;
        },
      },
    ]);

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        indentUnit.of('    '),
        python(),
        syntaxHighlighting(cyberHighlight),
        cyberTheme,
        errorLineField,
        runShortcut,
        keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Intentionally mounted once; external doc updates synced below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external code changes (e.g. stage switch or reset)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const cur = view.state.doc.toString();
    if (cur !== value) {
      view.dispatch({
        changes: { from: 0, to: cur.length, insert: value },
        selection: { anchor: value.length },
      });
    }
  }, [value]);

  // Insert a command from the palette on a new line below the cursor, keeping indentation
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !insertRequest) return;
    const line = view.state.doc.lineAt(view.state.selection.main.head);
    const indent = /^\s*/.exec(line.text)?.[0] ?? '';
    const extra = /:\s*$/.test(line.text) ? '    ' : '';
    let insert: string;
    let from: number;
    if (line.text.trim() === '') {
      from = line.from;
      insert = indent + insertRequest.text;
      view.dispatch({ changes: { from, to: line.to, insert }, selection: { anchor: from + insert.length } });
    } else {
      from = line.to;
      insert = '\n' + indent + extra + insertRequest.text;
      view.dispatch({ changes: { from, insert }, selection: { anchor: from + insert.length } });
    }
    view.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [insertRequest?.id]);
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ effects: setErrorLine.of(errorLine ?? null) });
    if (errorLine && errorLine >= 1 && errorLine <= view.state.doc.lines) {
      view.dispatch({ effects: EditorView.scrollIntoView(view.state.doc.line(errorLine).from, { y: 'center' }) });
    }
  }, [errorLine]);

  // Auto-focus editor at start of each round (onRoundStart)
  useEffect(() => {
    const view = viewRef.current;
    if (!view || disabled) return;
    view.focus();
  }, [focusTrigger, disabled]);

  return (
    <div
      ref={hostRef}
      className={`h-full w-full overflow-hidden ${disabled ? 'opacity-70 pointer-events-none' : ''}`}
      aria-label={ariaLabel}
    />
  );
}
