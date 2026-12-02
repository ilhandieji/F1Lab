"use client";

import { useEffect, useRef } from "react";
import { sql, PostgreSQL, type SQLNamespace } from "@codemirror/lang-sql";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, basicSetup } from "codemirror";
import { keymap } from "@codemirror/view";
import { Prec } from "@codemirror/state";

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  schema: SQLNamespace;
  label: string;
};

/** CodeMirror 6 SQL editor with schema autocomplete. Ctrl/Cmd+Enter runs the query. */
export function CodeEditor({ value, onChange, onRun, schema, label }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const callbacks = useRef({ onChange, onRun });
  useEffect(() => {
    callbacks.current = { onChange, onRun };
  }, [onChange, onRun]);

  useEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({
      parent: host.current,
      doc: value,
      extensions: [
        basicSetup,
        oneDark,
        sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true }),
        Prec.highest(
          keymap.of([
            {
              key: "Mod-Enter",
              run: () => {
                callbacks.current.onRun();
                return true;
              },
            },
          ]),
        ),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) callbacks.current.onChange(update.state.doc.toString());
        }),
        EditorView.contentAttributes.of({ "aria-label": label }),
        EditorView.theme({ "&": { fontSize: "13px", minHeight: "11rem" }, ".cm-scroller": { fontFamily: "var(--font-geist-mono), monospace" } }),
      ],
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
    // The editor is created once per schema; outside value changes are pushed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema]);

  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  return <div ref={host} dir="ltr" className="overflow-hidden rounded-xl border border-white/10" />;
}
