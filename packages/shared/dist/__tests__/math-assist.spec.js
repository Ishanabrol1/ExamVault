"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const math_assist_1 = require("../math-assist");
describe('math-assist', () => {
    test('detectSpokenSymbolsInText detects pi and theta outside existing LaTeX delimiters', () => {
        const detections = (0, math_assist_1.detectSpokenSymbolsInText)('What is the value of pi and $\\theta$ plus alpha?');
        expect(detections.map((d) => d.entry.id)).toEqual(['pi', 'alpha']);
        expect(detections[0].matchedText).toBe('pi');
    });
    test('convertNaturalTextToLatex converts plain English question with pi cleanly', () => {
        const res = (0, math_assist_1.convertNaturalTextToLatex)('What is the value of pi?');
        expect(res.changed).toBe(true);
        expect(res.formattedText).toBe('What is the value of $\\pi$?');
    });
    test('convertNaturalTextToLatex converts integrals, square roots, degrees, and inequalities', () => {
        const res = (0, math_assist_1.convertNaturalTextToLatex)('Find the integral of x^2 from 0 to infinity and square root of (a + b) at 90 degrees where x != 0');
        expect(res.changed).toBe(true);
        expect(res.formattedText).toContain('$\\int_{0}^{\\infty} x^2 \\, dx$');
        expect(res.formattedText).toContain('$\\sqrt{a + b}$');
        expect(res.formattedText).toContain('$90^\\circ$');
        expect(res.formattedText).toContain('$\\neq$');
    });
    test('convertNaturalTextToLatex preserves already-valid LaTeX blocks', () => {
        const original = 'Given $v_0$ and $$H = \\frac{v_0^2}{2g}$$, find pi.';
        const res = (0, math_assist_1.convertNaturalTextToLatex)(original);
        expect(res.formattedText).toBe('Given $v_0$ and $$H = \\frac{v_0^2}{2g}$$, find $\\pi$.');
    });
    test('generateLatexFromDescription resolves named formulas and calculus prompts', () => {
        const quad = (0, math_assist_1.generateLatexFromDescription)('quadratic formula');
        expect(quad.latex).toContain('\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}');
        const piRes = (0, math_assist_1.generateLatexFromDescription)('pi');
        expect(piRes.wrappedLatex).toBe('$\\pi$');
        const limRes = (0, math_assist_1.generateLatexFromDescription)('limit as x approaches 0 of sin(x)/x');
        expect(limRes.latex).toBe('\\lim_{x \\to 0} \\frac{\\sin(x)}{x}');
    });
    test('searchMathSymbols finds symbols by alias and name', () => {
        const matches = (0, math_assist_1.searchMathSymbols)('wavelength');
        expect(matches[0].id).toBe('lambda');
    });
});
//# sourceMappingURL=math-assist.spec.js.map