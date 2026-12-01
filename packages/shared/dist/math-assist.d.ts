export type MathSymbolCategory = 'GREEK' | 'ALGEBRA' | 'CALCULUS' | 'PHYSICS_CHEM' | 'RELATIONS_SETS';
export interface MathSymbolEntry {
    id: string;
    name: string;
    keywords: string[];
    unicode: string;
    latex: string;
    wrappedLatex: string;
    category: MathSymbolCategory;
    description: string;
    /** True when typing the plain English word (e.g. "pi", "theta") is unambiguous enough for inline guidance chips */
    autoDetect?: boolean;
}
export interface DetectedSpokenSymbol {
    start: number;
    end: number;
    matchedText: string;
    entry: MathSymbolEntry;
}
export declare const MATH_SYMBOLS: MathSymbolEntry[];
/**
 * Search symbols & templates by natural name or keyword (e.g., "pi", "root", "integral").
 */
export declare function searchMathSymbols(query: string, limit?: number): MathSymbolEntry[];
/**
 * Detect plain-English symbol words outside LaTeX delimiters (e.g., "What is the value of pi").
 */
export declare function detectSpokenSymbolsInText(text: string): DetectedSpokenSymbol[];
/**
 * Generates a standalone LaTeX formula or symbol from a short natural-language description.
 */
export declare function generateLatexFromDescription(description: string): {
    latex: string;
    wrappedLatex: string;
    suggestions: MathSymbolEntry[];
};
/**
 * Converts a full plain-English question stem / option / solution into clean LaTeX-formatted text
 * without altering already-valid $...$ or $$...$$ blocks.
 */
export declare function convertNaturalTextToLatex(text: string): {
    formattedText: string;
    changed: boolean;
    replacementsCount: number;
};
//# sourceMappingURL=math-assist.d.ts.map