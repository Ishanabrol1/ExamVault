import React, { useMemo, useRef, useState } from 'react';
import {
  DetectedSpokenSymbol,
  MathSymbolEntry,
  detectSpokenSymbolsInText,
  searchMathSymbols,
} from '@examvault/shared/math-assist';
import { Sparkles } from '../lib/icons';

interface SmartMathFieldProps {
  value: string;
  onChange: (nextValue: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  className?: string;
  aiModeEnabled: boolean;
  guidanceEnabled: boolean;
  fieldLabel: string;
  onRegisterInsert?: (insertFn: (snippet: string) => void) => void;
  onFocusField?: () => void;
  onOpenAiAssist?: () => void;
}

interface SlashMatch {
  start: number;
  end: number;
  query: string;
}

function getSlashTriggerBeforeCursor(text: string, cursorPos: number): SlashMatch | null {
  const before = text.slice(0, cursorPos);
  const match = before.match(/(?:^|[\s(])([/\\])([a-zA-Z0-9_-]{1,20})$/);
  if (!match) return null;
  const fullToken = match[1] + match[2];
  const start = cursorPos - fullToken.length;
  return { start, end: cursorPos, query: match[2] };
}

export const SmartMathField: React.FC<SmartMathFieldProps> = ({
  value,
  onChange,
  multiline = false,
  rows = 8,
  placeholder,
  className = '',
  aiModeEnabled,
  guidanceEnabled,
  fieldLabel,
  onRegisterInsert,
  onFocusField,
  onOpenAiAssist,
}) => {
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const [slashMatch, setSlashMatch] = useState<SlashMatch | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const slashSuggestions: MathSymbolEntry[] = useMemo(() => {
    if (!aiModeEnabled || !guidanceEnabled || !slashMatch) return [];
    return searchMathSymbols(slashMatch.query, 7);
  }, [aiModeEnabled, guidanceEnabled, slashMatch]);

  const spokenDetections: DetectedSpokenSymbol[] = useMemo(() => {
    if (!aiModeEnabled || !guidanceEnabled || !value) return [];
    const all = detectSpokenSymbolsInText(value);
    const seen = new Set<string>();
    const unique: DetectedSpokenSymbol[] = [];
    for (const det of all) {
      const key = `${det.entry.id}:${det.matchedText.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(det);
      }
      if (unique.length >= 5) break;
    }
    return unique;
  }, [aiModeEnabled, guidanceEnabled, value]);

  const insertAtCursor = (snippet: string) => {
    const el = inputRef.current;
    if (!el) {
      onChange(value ? `${value} ${snippet}` : snippet);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const needsLeadingSpace = before.length > 0 && !/[\s(\n]$/.test(before);
    const needsTrailingSpace = after.length > 0 && !/^[\s).,;?!\n]/.test(after);
    const prefix = needsLeadingSpace ? ' ' : '';
    const suffix = needsTrailingSpace ? ' ' : '';
    const next = `${before}${prefix}${snippet}${suffix}${after}`;
    onChange(next);
    const nextCursor = before.length + prefix.length + snippet.length;
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  React.useEffect(() => {
    if (onRegisterInsert) {
      onRegisterInsert(insertAtCursor);
    }
  });

  const applySlashSuggestion = (entry: MathSymbolEntry) => {
    if (!slashMatch) return;
    const before = value.slice(0, slashMatch.start);
    const after = value.slice(slashMatch.end);
    const suffix = after.length > 0 && !/^[\s).,;?!\n]/.test(after) ? ' ' : '';
    const next = `${before}${entry.wrappedLatex}${suffix}${after}`;
    onChange(next);
    setSlashMatch(null);
    setActiveIndex(0);
    const nextPos = before.length + entry.wrappedLatex.length;
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const replaceSingleSpoken = (det: DetectedSpokenSymbol) => {
    const next = value.slice(0, det.start) + det.entry.wrappedLatex + value.slice(det.end);
    onChange(next);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const replaceAllSpoken = () => {
    const all = detectSpokenSymbolsInText(value);
    if (all.length === 0) return;
    let cursor = 0;
    let out = '';
    for (const det of all) {
      out += value.slice(cursor, det.start) + det.entry.wrappedLatex;
      cursor = det.end;
    }
    out += value.slice(cursor);
    onChange(out);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    const nextVal = e.target.value;
    onChange(nextVal);
    if (aiModeEnabled && guidanceEnabled) {
      const cursor = e.target.selectionStart ?? nextVal.length;
      const trigger = getSlashTriggerBeforeCursor(nextVal, cursor);
      setSlashMatch(trigger);
      setActiveIndex(0);
    } else if (slashMatch) {
      setSlashMatch(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    // Ctrl+I / Cmd+I opens AI Symbol & Formula Help (stopPropagation prevents window toggle double-fire)
    if (aiModeEnabled && onOpenAiAssist && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      e.stopPropagation();
      onFocusField?.();
      onOpenAiAssist();
      return;
    }

    if (!slashMatch || slashSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % slashSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + slashSuggestions.length) % slashSuggestions.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      applySlashSuggestion(slashSuggestions[activeIndex] || slashSuggestions[0]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSlashMatch(null);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        {multiline ? (
          <textarea
            ref={(el) => {
              inputRef.current = el;
            }}
            rows={rows}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => onFocusField?.()}
            onBlur={() => {
              setTimeout(() => setSlashMatch(null), 160);
            }}
            placeholder={placeholder}
            aria-label={fieldLabel}
            className={`${className} ${aiModeEnabled && onOpenAiAssist ? 'pr-28' : ''}`}
          />
        ) : (
          <input
            ref={(el) => {
              inputRef.current = el;
            }}
            type="text"
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => onFocusField?.()}
            onBlur={() => {
              setTimeout(() => setSlashMatch(null), 160);
            }}
            placeholder={placeholder}
            aria-label={fieldLabel}
            className={`${className} ${aiModeEnabled && onOpenAiAssist ? 'pr-9' : ''}`}
          />
        )}

        {/* Compact Right-Side AI Help & Symbol Search Trigger */}
        {aiModeEnabled && onOpenAiAssist && (
          <button
            type="button"
            onMouseDown={(e) => {
              // Keep selection / focus awareness on target field
              e.preventDefault();
              onFocusField?.();
              onOpenAiAssist();
            }}
            title={`AI Symbol & Formula Help for ${fieldLabel} (Ctrl+I)`}
            aria-label={`Open AI Symbol & Formula Help for ${fieldLabel}`}
            className={
              multiline
                ? 'absolute top-2.5 right-2.5 inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-200 hover:border-red-300 shadow-2xs transition-all text-[11px] font-semibold'
                : 'absolute top-1/2 -translate-y-1/2 right-1.5 w-6 h-6 rounded-md bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-300 flex items-center justify-center transition-all shadow-2xs'
            }
          >
            <Sparkles className="w-3.5 h-3.5 text-red-600" />
            {multiline && (
              <>
                <span>AI Help</span>
                <kbd className="px-1 py-0.5 text-[10px] font-mono bg-slate-100 text-slate-500 rounded border border-slate-200">
                  Ctrl+I
                </kbd>
              </>
            )}
          </button>
        )}
      </div>

      {/* Slash / Backslash Autocomplete Dropdown */}
      {aiModeEnabled && guidanceEnabled && slashMatch && slashSuggestions.length > 0 && (
        <div
          className="absolute left-0 right-0 z-30 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden"
          role="listbox"
        >
          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center space-x-1 font-semibold text-slate-700">
              <Sparkles className="w-3 h-3 text-red-600" />
              <span>AI Symbol Suggestions for "{slashMatch.query}"</span>
            </span>
            <span>Enter / Tab to insert · Esc to dismiss</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {slashSuggestions.map((entry, idx) => (
              <button
                key={entry.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applySlashSuggestion(entry);
                }}
                className={`w-full px-3 py-2 flex items-center justify-between text-left transition-colors ${
                  idx === activeIndex ? 'bg-red-50/80 text-slate-900' : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-base font-semibold text-slate-900 flex-shrink-0">
                    {entry.unicode}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{entry.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{entry.description}</div>
                  </div>
                </div>
                <code className="ml-2 px-2 py-0.5 rounded bg-slate-100 text-[11px] font-mono text-red-700 border border-slate-200 flex-shrink-0">
                  {entry.wrappedLatex}
                </code>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Compact Inline Spoken-Symbol Guidance Chips (e.g. "What is the value of pi") */}
      {aiModeEnabled && guidanceEnabled && spokenDetections.length > 0 && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
          <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-slate-800 mr-0.5">
            <Sparkles className="w-3 h-3 text-red-600" />
            <span>Symbol detected:</span>
          </span>
          {spokenDetections.map((det) => (
            <button
              key={`${det.start}-${det.entry.id}`}
              type="button"
              onClick={() => replaceSingleSpoken(det)}
              title={`Replace "${det.matchedText}" with ${det.entry.wrappedLatex}`}
              className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-white hover:bg-red-50 border border-slate-300 hover:border-red-300 text-[11px] font-medium text-slate-800 transition-colors"
            >
              <span className="font-bold text-red-600">{det.entry.unicode}</span>
              <span>
                "{det.matchedText}" → <code className="text-[10px] text-slate-600">{det.entry.wrappedLatex}</code>
              </span>
            </button>
          ))}
          {detectSpokenSymbolsInText(value).length > 1 && (
            <button
              type="button"
              onClick={replaceAllSpoken}
              className="ml-auto px-2 py-0.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition-colors"
            >
              Convert All ({detectSpokenSymbolsInText(value).length})
            </button>
          )}
        </div>
      )}
    </div>
  );
};
