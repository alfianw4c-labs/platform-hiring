/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from 'react';
import { Bold, Italic, List, ListOrdered, Heading1, Heading2, Eye, Code } from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({ value, onChange, placeholder = 'Tulis deskripsi pekerjaan atau kualifikasi di sini...' }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = React.useState<'edit' | 'preview'>('edit');

  // Load initial content
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, []);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const executeCommand = (command: string, arg = '') => {
    document.execCommand(command, false, arg);
    handleInput();
    // Focus back on editor
    editorRef.current?.focus();
  };

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500 bg-white">
      {/* TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-1 p-2 bg-slate-50 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => executeCommand('bold')}
            className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
            title="Teks Tebal (Bold)"
          >
            <Bold size={16} />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('italic')}
            className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
            title="Teks Miring (Italic)"
          >
            <Italic size={16} />
          </button>
          <div className="w-px h-5 bg-slate-200 mx-1" />
          <button
            type="button"
            onClick={() => executeCommand('formatBlock', '<h3>')}
            className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors font-semibold text-xs flex items-center gap-0.5"
            title="Judul 1 (Heading 3)"
          >
            <Heading1 size={16} />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('formatBlock', '<h4>')}
            className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors font-semibold text-xs flex items-center gap-0.5"
            title="Judul 2 (Heading 4)"
          >
            <Heading2 size={16} />
          </button>
          <div className="w-px h-5 bg-slate-200 mx-1" />
          <button
            type="button"
            onClick={() => executeCommand('insertUnorderedList')}
            className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
            title="Daftar Bulatan (Unordered List)"
          >
            <List size={16} />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('insertOrderedList')}
            className="p-1.5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
            title="Daftar Angka (Ordered List)"
          >
            <ListOrdered size={16} />
          </button>
        </div>

        {/* TABS */}
        <div className="flex items-center bg-slate-200/60 p-0.5 rounded-lg text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1 ${
              activeTab === 'edit'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Code size={12} />
            Editor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1 ${
              activeTab === 'preview'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Eye size={12} />
            Pratinjau
          </button>
        </div>
      </div>

      {/* EDITOR CONTENT / PREVIEW */}
      <div className="relative min-h-[220px]">
        {activeTab === 'edit' ? (
          <div
            id="wysiwyg-contenteditable"
            ref={editorRef}
            contentEditable
            onInput={handleInput}
            className="w-full min-h-[220px] p-4 text-slate-700 outline-none overflow-y-auto prose prose-slate max-w-none text-sm leading-relaxed"
            style={{ minHeight: '220px' }}
            data-placeholder={placeholder}
          />
        ) : (
          <div className="p-4 min-h-[220px] overflow-y-auto bg-slate-50/50">
            {value.trim() ? (
              <div 
                className="prose prose-slate max-w-none text-sm text-slate-700 leading-relaxed wysiwyg-preview"
                dangerouslySetInnerHTML={{ __html: value }}
              />
            ) : (
              <p className="text-slate-400 italic text-sm">{placeholder}</p>
            )}
          </div>
        )}
      </div>

      <style>{`
        #wysiwyg-contenteditable:empty:before {
          content: attr(data-placeholder);
          color: #94a3b8;
          cursor: text;
        }
        .wysiwyg-preview h3, #wysiwyg-contenteditable h3 {
          font-size: 1.25rem;
          font-weight: 700;
          color: #0f172a;
          margin-top: 1rem;
          margin-bottom: 0.5rem;
        }
        .wysiwyg-preview h4, #wysiwyg-contenteditable h4 {
          font-size: 1.1rem;
          font-weight: 600;
          color: #1e293b;
          margin-top: 0.75rem;
          margin-bottom: 0.35rem;
        }
        .wysiwyg-preview ul, #wysiwyg-contenteditable ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin-bottom: 0.75rem;
        }
        .wysiwyg-preview ol, #wysiwyg-contenteditable ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin-bottom: 0.75rem;
        }
        .wysiwyg-preview li, #wysiwyg-contenteditable li {
          margin-bottom: 0.25rem;
        }
        .wysiwyg-preview strong, #wysiwyg-contenteditable strong {
          font-weight: 700;
        }
        .wysiwyg-preview em, #wysiwyg-contenteditable em {
          font-style: italic;
        }
      `}</style>
    </div>
  );
}
