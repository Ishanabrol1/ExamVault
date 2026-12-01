import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MATH_SYMBOLS,
  MathSymbolCategory,
  convertNaturalTextToLatex,
  generateLatexFromDescription,
  searchMathSymbols,
} from '@examvault/shared/math-assist';
import { apiRequest } from '../lib/api-client';
import { KaTeXPreview } from './KaTeXPreview';
import {
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from '../lib/icons';

interface AiFormulaAssistantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activeFieldText: string;
  onUpdateActiveFieldText: (nextText: string) => void;
  onInsertIntoActiveField: (snippet: string) => void;
  activeFieldLabel: string;
  subjectName?: string;
  questionType?: string;
}

const POPULAR_SYMBOL_IDS = [
  'pi',
  'theta',
  'alpha',
  'beta',
  'delta-upper',
  'sqrt',
  'fraction',
  'integral',
  'summation',
  'infinity',
  'plus-minus',
  'neq',
  'approx',
  'leq',
  'geq',
  'degree',
  'right-arrow',
  'omega-upper',
];

const CATEGORY_TABS: Array<{ id: MathSymbolCategory | 'POPULAR'; label: string }> = [
  { id: 'POPULAR', label: 'Popular' },
  { id: 'GREEK', label: 'Greek' },
  { id: 'ALGEBRA', label: 'Algebra' },
  { id: 'CALCULUS', label: 'Calculus' },
  { id: 'PHYSICS_CHEM', label: 'Physics & Chem' },
  { id: 'RELATIONS_SETS', label: 'Logic & Sets' },
];

export const AiFormulaAssistantPanel: React.FC<AiFormulaAssistantPanelProps> = ({
  isOpen,
  onClose,
  activeFieldText,
  onUpdateActiveFieldText,
  onInsertIntoActiveField,
  activeFieldLabel,
  subjectName,
  questionType,
}) => {
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<MathSymbolCategory | 'POPULAR'>('POPULAR');

  const [generating, setGenerating] = useState(false);
  const [converting, setConverting] = useState(false);
  const [generatedPreview, setGeneratedPreview] = useState<{
    wrappedLatex: string;
    latexSnippet: string;
    source: string;
  } | null>(null);
  const [previousTextBeforeConvert, setPreviousTextBeforeConvert] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStatusMessage(null);
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const displayedSymbols = useMemo(() => {
    if (query.trim()) {
      return searchMathSymbols(query, 16);
    }
    if (activeCategory === 'POPULAR') {
      return POPULAR_SYMBOL_IDS.map((id) => MATH_SYMBOLS.find((s) => s.id === id)).filter(
        Boolean,
      ) as typeof MATH_SYMBOLS;
    }
    return MATH_SYMBOLS.filter((s) => s.category === activeCategory);
  }, [query, activeCategory]);

  if (!isOpen) return null;

  const handleGenerateFormula = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setGenerating(true);
    setStatusMessage(null);
    try {
      const res = await apiRequest<{
        success: boolean;
        data: {
          formattedText: string;
          latexSnippet: string;
          source: 'AI_MODEL' | 'SMART_ENGINE';
        };
      }>('/ai/author-assist', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'generate_formula',
          input: trimmed,
          context: { subjectName, questionType, field: 'stem' },
        }),
      });
      setGeneratedPreview({
        wrappedLatex: res.data.formattedText,
        latexSnippet: res.data.latexSnippet,
        source: res.data.source,
      });
    } catch {
      const local = generateLatexFromDescription(trimmed);
      setGeneratedPreview({
        wrappedLatex: local.wrappedLatex,
        latexSnippet: local.latex,
        source: 'SMART_ENGINE',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleAutoConvertField = async () => {
    if (!activeFieldText.trim()) return;
    setConverting(true);
    setStatusMessage(null);
    try {
      const res = await apiRequest<{
        success: boolean;
        data: {
          formattedText: string;
          changed: boolean;
        };
      }>('/ai/author-assist', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'convert_text',
          input: activeFieldText,
          context: { subjectName, questionType, field: 'stem' },
        }),
      });
      if (res.data.changed) {
        setPreviousTextBeforeConvert(activeFieldText);
        onUpdateActiveFieldText(res.data.formattedText);
        setStatusMessage(`Converted plain-English symbols in ${activeFieldLabel} to LaTeX.`);
      } else {
        setStatusMessage(`${activeFieldLabel} is already formatted cleanly.`);
      }
    } catch {
      const local = convertNaturalTextToLatex(activeFieldText);
      if (local.changed) {
        setPreviousTextBeforeConvert(activeFieldText);
        onUpdateActiveFieldText(local.formattedText);
        setStatusMessage(`Converted plain-English symbols in ${activeFieldLabel} to LaTeX.`);
      } else {
        setStatusMessage(`No plain-text keywords found in ${activeFieldLabel}.`);
      }
    } finally {
      setConverting(false);
    }
  };

  const handleInsertAndOptionallyClose = (snippet: string, keepOpen = false) => {
    onInsertIntoActiveField(snippet);
    if (!keepOpen) {
      setGeneratedPreview(null);
      setQuery('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end px-4 sm:px-6 pt-14 pb-6 bg-slate-900/20 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-[390px] max-h-[78vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        role="dialog"
        aria-label="AI Symbol & Formula Assistant"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-white flex-shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                AI Symbol & Formula Help
              </h3>
              <p className="text-[11px] text-slate-500">
                Inserting into:{' '}
                <span className="font-semibold text-slate-900">{activeFieldLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search / AI Formula Prompt */}
        <div className="p-3 border-b border-slate-100 bg-slate-50/70 space-y-2 flex-shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (generatedPreview) setGeneratedPreview(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleGenerateFormula();
                }
              }}
              placeholder="Search symbol (pi, theta, sqrt) or describe formula..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              Click a symbol or generate LaTeX
            </span>
            <button
              type="button"
              disabled={generating || !query.trim()}
              onClick={handleGenerateFormula}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white inline-flex items-center space-x-1 transition-colors flex-shrink-0"
            >
              {generating ? <Loader2 className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
              <span>Generate with AI</span>
            </button>
          </div>

          {/* Generated AI Formula Result */}
          {generatedPreview && (
            <div className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                  {generatedPreview.source === 'AI_MODEL' ? 'AI Generated' : 'Smart Formula'}
                </span>
                <code className="text-[11px] font-mono text-slate-600 truncate">
                  {generatedPreview.wrappedLatex}
                </code>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                <KaTeXPreview content={generatedPreview.wrappedLatex} />
              </div>
              <button
                type="button"
                onClick={() => handleInsertAndOptionallyClose(generatedPreview.wrappedLatex)}
                className="w-full py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Insert into {activeFieldLabel}</span>
              </button>
            </div>
          )}
        </div>

        {/* Category Filter Tabs (shown when search is empty) */}
        {!query.trim() && (
          <div className="px-3 py-2 border-b border-slate-100 flex flex-wrap gap-1 bg-white flex-shrink-0">
            {CATEGORY_TABS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {/* Structured Symbol Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3">
          {displayedSymbols.length > 0 ? (
            <div className="grid grid-cols-2 gap-1.5">
              {displayedSymbols.map((sym) => (
                <button
                  key={sym.id}
                  type="button"
                  onClick={(e) => handleInsertAndOptionallyClose(sym.wrappedLatex, e.shiftKey)}
                  title={`${sym.description}\nClick to insert · Shift+Click to insert & keep open`}
                  className="group flex items-center space-x-2 p-2 rounded-xl border border-slate-200 hover:border-red-300 hover:bg-red-50/50 text-left transition-all"
                >
                  <span className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-white border border-slate-200 group-hover:border-red-200 flex items-center justify-center text-sm font-bold text-slate-900 group-hover:text-red-700 flex-shrink-0 transition-colors">
                    {sym.unicode}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-slate-900 truncate">{sym.name}</div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">{sym.latex}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 px-3 space-y-1.5">
              <p className="text-xs font-semibold text-slate-700">
                No direct symbol match for "{query}"
              </p>
              <p className="text-[11px] text-slate-500">
                Click <span className="font-semibold text-slate-900">Generate with AI</span> or press{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono">
                  Enter
                </kbd>{' '}
                to build the LaTeX expression from your description.
              </p>
            </div>
          )}
        </div>

        {/* Footer: Auto-convert active field + shortcut hint */}
        <div className="px-3.5 py-3 border-t border-slate-200 bg-slate-50 space-y-1.5 flex-shrink-0">
          {statusMessage && (
            <p className="text-[11px] font-medium text-red-700">{statusMessage}</p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={converting || !activeFieldText.trim()}
              onClick={handleAutoConvertField}
              className="flex-1 py-1.5 px-3 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white inline-flex items-center justify-center space-x-1.5 transition-colors shadow-2xs"
            >
              {converting ? <Loader2 className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Auto-Convert {activeFieldLabel} → LaTeX</span>
            </button>
            {previousTextBeforeConvert !== null && (
              <button
                type="button"
                onClick={() => {
                  onUpdateActiveFieldText(previousTextBeforeConvert);
                  setPreviousTextBeforeConvert(null);
                  setStatusMessage('Reverted previous conversion.');
                }}
                className="py-1.5 px-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 inline-flex items-center space-x-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            )}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span>Shift+Click for multiple</span>
            <span>Ctrl+I to toggle · Esc to close</span>
          </div>
        </div>
      </div>
    </div>
  );
};
