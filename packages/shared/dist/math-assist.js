"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MATH_SYMBOLS = void 0;
exports.searchMathSymbols = searchMathSymbols;
exports.detectSpokenSymbolsInText = detectSpokenSymbolsInText;
exports.generateLatexFromDescription = generateLatexFromDescription;
exports.convertNaturalTextToLatex = convertNaturalTextToLatex;
exports.MATH_SYMBOLS = [
    // ── Greek Letters ─────────────────────────────────────────────────
    {
        id: 'pi',
        name: 'Pi',
        keywords: ['pi', 'pie', 'circle ratio'],
        unicode: 'π',
        latex: '\\pi',
        wrappedLatex: '$\\pi$',
        category: 'GREEK',
        description: 'Mathematical constant π ≈ 3.14159',
        autoDetect: true,
    },
    {
        id: 'theta',
        name: 'Theta',
        keywords: ['theta', 'angle theta'],
        unicode: 'θ',
        latex: '\\theta',
        wrappedLatex: '$\\theta$',
        category: 'GREEK',
        description: 'Angle variable θ',
        autoDetect: true,
    },
    {
        id: 'alpha',
        name: 'Alpha',
        keywords: ['alpha'],
        unicode: 'α',
        latex: '\\alpha',
        wrappedLatex: '$\\alpha$',
        category: 'GREEK',
        description: 'Greek letter alpha α',
        autoDetect: true,
    },
    {
        id: 'beta',
        name: 'Beta',
        keywords: ['beta'],
        unicode: 'β',
        latex: '\\beta',
        wrappedLatex: '$\\beta$',
        category: 'GREEK',
        description: 'Greek letter beta β',
        autoDetect: true,
    },
    {
        id: 'gamma',
        name: 'Gamma',
        keywords: ['gamma'],
        unicode: 'γ',
        latex: '\\gamma',
        wrappedLatex: '$\\gamma$',
        category: 'GREEK',
        description: 'Greek letter gamma γ',
        autoDetect: true,
    },
    {
        id: 'delta-lower',
        name: 'Delta (lowercase)',
        keywords: ['delta'],
        unicode: 'δ',
        latex: '\\delta',
        wrappedLatex: '$\\delta$',
        category: 'GREEK',
        description: 'Small change / Dirac delta δ',
        autoDetect: true,
    },
    {
        id: 'delta-upper',
        name: 'Delta (Change / Difference)',
        keywords: ['capital delta', 'change in', 'big delta', 'Delta'],
        unicode: 'Δ',
        latex: '\\Delta',
        wrappedLatex: '$\\Delta$',
        category: 'GREEK',
        description: 'Finite difference / discriminant Δ',
        autoDetect: false,
    },
    {
        id: 'epsilon',
        name: 'Epsilon',
        keywords: ['epsilon', 'permittivity'],
        unicode: 'ε',
        latex: '\\varepsilon',
        wrappedLatex: '$\\varepsilon$',
        category: 'GREEK',
        description: 'Permittivity / small quantity ε',
        autoDetect: true,
    },
    {
        id: 'lambda',
        name: 'Lambda',
        keywords: ['lambda', 'wavelength'],
        unicode: 'λ',
        latex: '\\lambda',
        wrappedLatex: '$\\lambda$',
        category: 'GREEK',
        description: 'Wavelength / eigenvalue λ',
        autoDetect: true,
    },
    {
        id: 'mu',
        name: 'Mu',
        keywords: ['mu', 'micro', 'friction coefficient'],
        unicode: 'μ',
        latex: '\\mu',
        wrappedLatex: '$\\mu$',
        category: 'GREEK',
        description: 'Coefficient of friction / micro μ',
        autoDetect: true,
    },
    {
        id: 'rho',
        name: 'Rho',
        keywords: ['rho', 'density', 'resistivity'],
        unicode: 'ρ',
        latex: '\\rho',
        wrappedLatex: '$\\rho$',
        category: 'GREEK',
        description: 'Density / resistivity ρ',
        autoDetect: true,
    },
    {
        id: 'sigma',
        name: 'Sigma (lowercase)',
        keywords: ['sigma', 'standard deviation', 'surface charge'],
        unicode: 'σ',
        latex: '\\sigma',
        wrappedLatex: '$\\sigma$',
        category: 'GREEK',
        description: 'Standard deviation / conductivity σ',
        autoDetect: true,
    },
    {
        id: 'tau',
        name: 'Tau',
        keywords: ['tau', 'torque', 'time constant'],
        unicode: 'τ',
        latex: '\\tau',
        wrappedLatex: '$\\tau$',
        category: 'GREEK',
        description: 'Torque / time constant τ',
        autoDetect: true,
    },
    {
        id: 'phi',
        name: 'Phi',
        keywords: ['phi', 'flux', 'golden ratio'],
        unicode: 'φ',
        latex: '\\phi',
        wrappedLatex: '$\\phi$',
        category: 'GREEK',
        description: 'Angle / phase / flux φ',
        autoDetect: true,
    },
    {
        id: 'psi',
        name: 'Psi',
        keywords: ['psi', 'wavefunction'],
        unicode: 'ψ',
        latex: '\\psi',
        wrappedLatex: '$\\psi$',
        category: 'GREEK',
        description: 'Quantum wavefunction ψ',
        autoDetect: true,
    },
    {
        id: 'omega-lower',
        name: 'Omega (angular velocity)',
        keywords: ['omega', 'angular velocity', 'angular frequency'],
        unicode: 'ω',
        latex: '\\omega',
        wrappedLatex: '$\\omega$',
        category: 'GREEK',
        description: 'Angular velocity ω',
        autoDetect: true,
    },
    {
        id: 'omega-upper',
        name: 'Ohm / Capital Omega',
        keywords: ['ohm', 'ohms', 'capital omega', 'resistance unit'],
        unicode: 'Ω',
        latex: '\\Omega',
        wrappedLatex: '$\\Omega$',
        category: 'PHYSICS_CHEM',
        description: 'Electrical resistance unit Ω (Ohm)',
        autoDetect: true,
    },
    {
        id: 'eta',
        name: 'Eta (Efficiency)',
        keywords: ['eta', 'efficiency', 'viscosity'],
        unicode: 'η',
        latex: '\\eta',
        wrappedLatex: '$\\eta$',
        category: 'GREEK',
        description: 'Efficiency / viscosity η',
        autoDetect: true,
    },
    // ── Algebra & Roots ───────────────────────────────────────────────
    {
        id: 'sqrt',
        name: 'Square Root',
        keywords: ['sqrt', 'square root', 'root', 'radical'],
        unicode: '√x',
        latex: '\\sqrt{x}',
        wrappedLatex: '$\\sqrt{x}$',
        category: 'ALGEBRA',
        description: 'Square root √x',
        autoDetect: true,
    },
    {
        id: 'cbrt',
        name: 'Cube Root',
        keywords: ['cbrt', 'cube root'],
        unicode: '∛x',
        latex: '\\sqrt[3]{x}',
        wrappedLatex: '$\\sqrt[3]{x}$',
        category: 'ALGEBRA',
        description: 'Cube root ∛x',
        autoDetect: true,
    },
    {
        id: 'fraction',
        name: 'Fraction',
        keywords: ['frac', 'fraction', 'divide', 'over', 'ratio'],
        unicode: 'a/b',
        latex: '\\frac{a}{b}',
        wrappedLatex: '$\\frac{a}{b}$',
        category: 'ALGEBRA',
        description: 'Fraction numerator over denominator',
        autoDetect: false,
    },
    {
        id: 'power',
        name: 'Exponent / Power',
        keywords: ['power', 'exponent', 'superscript', 'squared', 'raised to'],
        unicode: 'xⁿ',
        latex: 'x^{n}',
        wrappedLatex: '$x^{n}$',
        category: 'ALGEBRA',
        description: 'Exponent xⁿ',
        autoDetect: false,
    },
    {
        id: 'subscript',
        name: 'Subscript',
        keywords: ['sub', 'subscript', 'index'],
        unicode: 'xₙ',
        latex: 'x_{n}',
        wrappedLatex: '$x_{n}$',
        category: 'ALGEBRA',
        description: 'Subscript xₙ',
        autoDetect: false,
    },
    {
        id: 'plus-minus',
        name: 'Plus or Minus',
        keywords: ['plus or minus', 'plus minus', 'pm', 'plusminus'],
        unicode: '±',
        latex: '\\pm',
        wrappedLatex: '$\\pm$',
        category: 'ALGEBRA',
        description: 'Plus-minus sign ±',
        autoDetect: true,
    },
    {
        id: 'times',
        name: 'Multiplication Cross',
        keywords: ['times', 'cross product', 'multiply'],
        unicode: '×',
        latex: '\\times',
        wrappedLatex: '$\\times$',
        category: 'ALGEBRA',
        description: 'Multiplication / cross product ×',
        autoDetect: false,
    },
    {
        id: 'cdot',
        name: 'Dot Product',
        keywords: ['cdot', 'dot product', 'scalar product'],
        unicode: '·',
        latex: '\\cdot',
        wrappedLatex: '$\\cdot$',
        category: 'ALGEBRA',
        description: 'Dot product / multiplication dot ·',
        autoDetect: true,
    },
    {
        id: 'matrix-2x2',
        name: '2x2 Matrix',
        keywords: ['matrix', '2x2 matrix', 'determinant'],
        unicode: '[a b; c d]',
        latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}',
        wrappedLatex: '$$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$$',
        category: 'ALGEBRA',
        description: '2×2 Matrix template',
        autoDetect: false,
    },
    {
        id: 'quadratic',
        name: 'Quadratic Formula',
        keywords: ['quadratic', 'quadratic formula', 'roots of quadratic'],
        unicode: 'x = (-b±√Δ)/2a',
        latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
        wrappedLatex: '$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$',
        category: 'ALGEBRA',
        description: 'Standard quadratic roots formula',
        autoDetect: false,
    },
    // ── Calculus & Limits ─────────────────────────────────────────────
    {
        id: 'infinity',
        name: 'Infinity',
        keywords: ['infinity', 'infinite', 'infty'],
        unicode: '∞',
        latex: '\\infty',
        wrappedLatex: '$\\infty$',
        category: 'CALCULUS',
        description: 'Infinity symbol ∞',
        autoDetect: true,
    },
    {
        id: 'integral',
        name: 'Integral',
        keywords: ['integral', 'integration', 'integrate', 'int'],
        unicode: '∫',
        latex: '\\int_{a}^{b} f(x) \\, dx',
        wrappedLatex: '$\\int_{a}^{b} f(x) \\, dx$',
        category: 'CALCULUS',
        description: 'Definite integral from a to b',
        autoDetect: false,
    },
    {
        id: 'summation',
        name: 'Summation (Sigma)',
        keywords: ['sum', 'summation', 'sigma sum', 'series'],
        unicode: '∑',
        latex: '\\sum_{i=1}^{n} x_i',
        wrappedLatex: '$\\sum_{i=1}^{n} x_i$',
        category: 'CALCULUS',
        description: 'Summation from i=1 to n',
        autoDetect: false,
    },
    {
        id: 'product',
        name: 'Product (Pi)',
        keywords: ['product', 'prod', 'capital pi'],
        unicode: '∏',
        latex: '\\prod_{i=1}^{n} x_i',
        wrappedLatex: '$\\prod_{i=1}^{n} x_i$',
        category: 'CALCULUS',
        description: 'Product operator ∏',
        autoDetect: false,
    },
    {
        id: 'limit',
        name: 'Limit',
        keywords: ['limit', 'lim', 'approaches'],
        unicode: 'lim',
        latex: '\\lim_{x \\to 0} f(x)',
        wrappedLatex: '$\\lim_{x \\to 0} f(x)$',
        category: 'CALCULUS',
        description: 'Limit as x approaches 0',
        autoDetect: false,
    },
    {
        id: 'derivative',
        name: 'Derivative (d/dx)',
        keywords: ['derivative', 'differentiate', 'dy/dx', 'd/dx'],
        unicode: 'dy/dx',
        latex: '\\frac{dy}{dx}',
        wrappedLatex: '$\\frac{dy}{dx}$',
        category: 'CALCULUS',
        description: 'First derivative dy/dx',
        autoDetect: false,
    },
    {
        id: 'partial',
        name: 'Partial Derivative',
        keywords: ['partial', 'partial derivative', 'del'],
        unicode: '∂',
        latex: '\\frac{\\partial f}{\\partial x}',
        wrappedLatex: '$\\frac{\\partial f}{\\partial x}$',
        category: 'CALCULUS',
        description: 'Partial derivative ∂f/∂x',
        autoDetect: true,
    },
    {
        id: 'nabla',
        name: 'Nabla / Gradient',
        keywords: ['nabla', 'gradient', 'del operator', 'divergence', 'curl'],
        unicode: '∇',
        latex: '\\nabla',
        wrappedLatex: '$\\nabla$',
        category: 'CALCULUS',
        description: 'Vector differential operator ∇',
        autoDetect: true,
    },
    // ── Physics & Chemistry ───────────────────────────────────────────
    {
        id: 'degree',
        name: 'Degree',
        keywords: ['degree', 'degrees', 'deg'],
        unicode: '°',
        latex: '^\\circ',
        wrappedLatex: '$^\\circ$',
        category: 'PHYSICS_CHEM',
        description: 'Angle or temperature degree symbol °',
        autoDetect: true,
    },
    {
        id: 'celsius',
        name: 'Degree Celsius',
        keywords: ['celsius', 'degree celsius', 'centigrade'],
        unicode: '°C',
        latex: '^\\circ\\text{C}',
        wrappedLatex: '$^\\circ\\text{C}$',
        category: 'PHYSICS_CHEM',
        description: 'Temperature in Celsius °C',
        autoDetect: true,
    },
    {
        id: 'hbar',
        name: 'Reduced Planck Constant (ħ)',
        keywords: ['hbar', 'h bar', 'planck'],
        unicode: 'ħ',
        latex: '\\hbar',
        wrappedLatex: '$\\hbar$',
        category: 'PHYSICS_CHEM',
        description: 'Reduced Planck constant ħ = h/2π',
        autoDetect: true,
    },
    {
        id: 'angstrom',
        name: 'Angstrom',
        keywords: ['angstrom', 'angstroms'],
        unicode: 'Å',
        latex: '\\text{\\AA}',
        wrappedLatex: '$\\text{\\AA}$',
        category: 'PHYSICS_CHEM',
        description: 'Length unit 10⁻¹⁰ m (Å)',
        autoDetect: true,
    },
    {
        id: 'vector',
        name: 'Vector Arrow',
        keywords: ['vector', 'vec', 'arrow above'],
        unicode: 'v⃗',
        latex: '\\vec{v}',
        wrappedLatex: '$\\vec{v}$',
        category: 'PHYSICS_CHEM',
        description: 'Vector quantity with arrow above',
        autoDetect: false,
    },
    {
        id: 'right-arrow',
        name: 'Reaction / Implies Arrow',
        keywords: ['arrow', 'yields', 'gives', 'reaction arrow', 'rightarrow'],
        unicode: '→',
        latex: '\\rightarrow',
        wrappedLatex: '$\\rightarrow$',
        category: 'PHYSICS_CHEM',
        description: 'Right arrow / chemical reaction yields →',
        autoDetect: false,
    },
    {
        id: 'equilibrium',
        name: 'Equilibrium Arrow',
        keywords: ['equilibrium', 'reversible', 'equilibrium arrow', 'harpoons'],
        unicode: '⇌',
        latex: '\\rightleftharpoons',
        wrappedLatex: '$\\rightleftharpoons$',
        category: 'PHYSICS_CHEM',
        description: 'Reversible chemical equilibrium ⇌',
        autoDetect: true,
    },
    // ── Relations, Logic & Sets ───────────────────────────────────────
    {
        id: 'neq',
        name: 'Not Equal',
        keywords: ['not equal', 'neq', 'not equals', '!='],
        unicode: '≠',
        latex: '\\neq',
        wrappedLatex: '$\\neq$',
        category: 'RELATIONS_SETS',
        description: 'Not equal to ≠',
        autoDetect: true,
    },
    {
        id: 'approx',
        name: 'Approximately Equal',
        keywords: ['approx', 'approximately', 'approximately equal', 'nearly equal'],
        unicode: '≈',
        latex: '\\approx',
        wrappedLatex: '$\\approx$',
        category: 'RELATIONS_SETS',
        description: 'Approximately equal ≈',
        autoDetect: true,
    },
    {
        id: 'leq',
        name: 'Less Than or Equal',
        keywords: ['less than or equal', 'leq', 'le', '<='],
        unicode: '≤',
        latex: '\\leq',
        wrappedLatex: '$\\leq$',
        category: 'RELATIONS_SETS',
        description: 'Less than or equal to ≤',
        autoDetect: true,
    },
    {
        id: 'geq',
        name: 'Greater Than or Equal',
        keywords: ['greater than or equal', 'geq', 'ge', '>='],
        unicode: '≥',
        latex: '\\geq',
        wrappedLatex: '$\\geq$',
        category: 'RELATIONS_SETS',
        description: 'Greater than or equal to ≥',
        autoDetect: true,
    },
    {
        id: 'proportional',
        name: 'Proportional To',
        keywords: ['proportional', 'proportional to', 'propto'],
        unicode: '∝',
        latex: '\\propto',
        wrappedLatex: '$\\propto$',
        category: 'RELATIONS_SETS',
        description: 'Directly proportional to ∝',
        autoDetect: true,
    },
    {
        id: 'implies',
        name: 'Implies',
        keywords: ['implies', 'double arrow'],
        unicode: '⇒',
        latex: '\\implies',
        wrappedLatex: '$\\implies$',
        category: 'RELATIONS_SETS',
        description: 'Logical implication ⇒',
        autoDetect: true,
    },
    {
        id: 'therefore',
        name: 'Therefore',
        keywords: ['therefore'],
        unicode: '∴',
        latex: '\\therefore',
        wrappedLatex: '$\\therefore$',
        category: 'RELATIONS_SETS',
        description: 'Therefore symbol ∴',
        autoDetect: true,
    },
    {
        id: 'because',
        name: 'Because',
        keywords: ['because', 'since'],
        unicode: '∵',
        latex: '\\because',
        wrappedLatex: '$\\because$',
        category: 'RELATIONS_SETS',
        description: 'Because symbol ∵',
        autoDetect: false,
    },
    {
        id: 'perp',
        name: 'Perpendicular',
        keywords: ['perpendicular', 'orthogonal', 'perp'],
        unicode: '⊥',
        latex: '\\perp',
        wrappedLatex: '$\\perp$',
        category: 'RELATIONS_SETS',
        description: 'Perpendicular to ⊥',
        autoDetect: true,
    },
    {
        id: 'parallel',
        name: 'Parallel',
        keywords: ['parallel', 'parallel to'],
        unicode: '∥',
        latex: '\\parallel',
        wrappedLatex: '$\\parallel$',
        category: 'RELATIONS_SETS',
        description: 'Parallel to ∥',
        autoDetect: true,
    },
    {
        id: 'in-set',
        name: 'Element Of (Belongs To)',
        keywords: ['belongs to', 'element of', 'member of'],
        unicode: '∈',
        latex: '\\in',
        wrappedLatex: '$\\in$',
        category: 'RELATIONS_SETS',
        description: 'Belongs to set ∈',
        autoDetect: true,
    },
    {
        id: 'subset',
        name: 'Subset Of',
        keywords: ['subset', 'subset of'],
        unicode: '⊆',
        latex: '\\subseteq',
        wrappedLatex: '$\\subseteq$',
        category: 'RELATIONS_SETS',
        description: 'Subset of ⊆',
        autoDetect: true,
    },
    {
        id: 'union',
        name: 'Set Union',
        keywords: ['union', 'cup'],
        unicode: '∪',
        latex: '\\cup',
        wrappedLatex: '$\\cup$',
        category: 'RELATIONS_SETS',
        description: 'Union of sets ∪',
        autoDetect: false,
    },
    {
        id: 'intersection',
        name: 'Set Intersection',
        keywords: ['intersection', 'cap'],
        unicode: '∩',
        latex: '\\cap',
        wrappedLatex: '$\\cap$',
        category: 'RELATIONS_SETS',
        description: 'Intersection of sets ∩',
        autoDetect: false,
    },
    {
        id: 'emptyset',
        name: 'Empty Set',
        keywords: ['empty set', 'null set', 'emptyset'],
        unicode: '∅',
        latex: '\\emptyset',
        wrappedLatex: '$\\emptyset$',
        category: 'RELATIONS_SETS',
        description: 'Empty set ∅',
        autoDetect: true,
    },
    {
        id: 'forall',
        name: 'For All',
        keywords: ['for all', 'forall', 'universal quantifier'],
        unicode: '∀',
        latex: '\\forall',
        wrappedLatex: '$\\forall$',
        category: 'RELATIONS_SETS',
        description: 'Universal quantifier ∀',
        autoDetect: true,
    },
    {
        id: 'exists',
        name: 'There Exists',
        keywords: ['there exists', 'exists'],
        unicode: '∃',
        latex: '\\exists',
        wrappedLatex: '$\\exists$',
        category: 'RELATIONS_SETS',
        description: 'Existential quantifier ∃',
        autoDetect: true,
    },
];
const KNOWN_FORMULAS = [
    {
        patterns: [/\bquadratic\s*(formula|equation|roots)?\b/i],
        name: 'Quadratic Formula',
        latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
        wrapped: '$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$',
        description: 'Roots of ax² + bx + c = 0',
    },
    {
        patterns: [/\bpythagor(as|ean)\s*(theorem|formula)?\b/i],
        name: 'Pythagorean Theorem',
        latex: 'a^2 + b^2 = c^2',
        wrapped: '$a^2 + b^2 = c^2$',
        description: 'Right triangle hypotenuse relation',
    },
    {
        patterns: [/\beinstein\b/i, /\bmass\s*-?\s*energy\b/i],
        name: 'Mass-Energy Equivalence',
        latex: 'E = mc^2',
        wrapped: '$E = mc^2$',
        description: "Einstein's mass-energy relation",
    },
    {
        patterns: [/\bsch?r[oö]dinger\b/i],
        name: 'Schrödinger Equation',
        latex: 'i\\hbar \\frac{\\partial \\Psi}{\\partial t} = \\hat{H}\\Psi',
        wrapped: '$$i\\hbar \\frac{\\partial \\Psi}{\\partial t} = \\hat{H}\\Psi$$',
        description: 'Time-dependent Schrödinger equation',
    },
    {
        patterns: [/\bohm'?s?\s*law\b/i],
        name: "Ohm's Law",
        latex: 'V = I R',
        wrapped: '$V = IR$',
        description: 'Voltage equals current times resistance',
    },
    {
        patterns: [/\bideal\s*gas\s*(law|equation)?\b/i],
        name: 'Ideal Gas Law',
        latex: 'PV = nRT',
        wrapped: '$PV = nRT$',
        description: 'Pressure-volume-temperature relation',
    },
    {
        patterns: [/\beuler'?s?\s*(identity|formula)\b/i],
        name: "Euler's Identity",
        latex: 'e^{i\\pi} + 1 = 0',
        wrapped: '$e^{i\\pi} + 1 = 0$',
        description: 'Relates e, i, π, 1, and 0',
    },
    {
        patterns: [/\bbayes('?s)?\s*(theorem|rule)?\b/i],
        name: "Bayes' Theorem",
        latex: 'P(A|B) = \\frac{P(B|A)P(A)}{P(B)}',
        wrapped: '$$P(A|B) = \\frac{P(B|A)P(A)}{P(B)}$$',
        description: 'Conditional probability theorem',
    },
    {
        patterns: [/\bprojectile\s*(max(imum)?\s*height|range)\b/i],
        name: 'Projectile Max Height',
        latex: 'H = \\frac{v_0^2 \\sin^2 \\theta}{2g}',
        wrapped: '$$H = \\frac{v_0^2 \\sin^2 \\theta}{2g}$$',
        description: 'Maximum vertical height of a projectile',
    },
    {
        patterns: [/\barea\s*of\s*(a\s*)?circle\b/i],
        name: 'Area of a Circle',
        latex: 'A = \\pi r^2',
        wrapped: '$A = \\pi r^2$',
        description: 'Area with radius r',
    },
    {
        patterns: [/\bcircumference\s*of\s*(a\s*)?circle\b/i],
        name: 'Circumference of a Circle',
        latex: 'C = 2\\pi r',
        wrapped: '$C = 2\\pi r$',
        description: 'Perimeter of a circle',
    },
    {
        patterns: [/\bgaussian\s*integral\b/i],
        name: 'Gaussian Integral',
        latex: '\\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx = \\sqrt{\\pi}',
        wrapped: '$$\\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx = \\sqrt{\\pi}$$',
        description: 'Integral of e^(-x²) over all real numbers',
    },
];
/**
 * Search symbols & templates by natural name or keyword (e.g., "pi", "root", "integral").
 */
function searchMathSymbols(query, limit = 8) {
    const q = query.trim().toLowerCase();
    if (!q)
        return exports.MATH_SYMBOLS.slice(0, limit);
    const scored = [];
    for (const entry of exports.MATH_SYMBOLS) {
        let score = 0;
        const nameLower = entry.name.toLowerCase();
        const idLower = entry.id.toLowerCase();
        if (idLower === q || entry.keywords.some((k) => k.toLowerCase() === q)) {
            score = 100;
        }
        else if (idLower.startsWith(q) || nameLower.startsWith(q)) {
            score = 80;
        }
        else if (entry.keywords.some((k) => k.toLowerCase().startsWith(q))) {
            score = 70;
        }
        else if (nameLower.includes(q) ||
            entry.keywords.some((k) => k.toLowerCase().includes(q)) ||
            entry.description.toLowerCase().includes(q)) {
            score = 45;
        }
        if (score > 0) {
            scored.push({ entry, score });
        }
    }
    scored.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name));
    return scored.slice(0, limit).map((s) => s.entry);
}
/**
 * Returns character ranges [start, end) that are already inside $...$, $$...$$, or \command.
 */
function getProtectedRanges(text) {
    const ranges = [];
    const mathRegex = /\$\$[\s\S]*?\$\$|\$[^$\n]*?\$/g;
    let m;
    while ((m = mathRegex.exec(text)) !== null) {
        ranges.push([m.index, m.index + m[0].length]);
    }
    return ranges;
}
function isIndexProtected(index, ranges) {
    return ranges.some(([start, end]) => index >= start && index < end);
}
/**
 * Detect plain-English symbol words outside LaTeX delimiters (e.g., "What is the value of pi").
 */
function detectSpokenSymbolsInText(text) {
    if (!text)
        return [];
    const protectedRanges = getProtectedRanges(text);
    // Build keyword -> entry pairs sorted longest phrase first
    const candidates = [];
    for (const entry of exports.MATH_SYMBOLS) {
        if (!entry.autoDetect)
            continue;
        for (const kw of entry.keywords) {
            if (/^[a-z0-9\s-]+$/i.test(kw) && kw.length >= 2) {
                candidates.push({ keyword: kw, entry });
            }
        }
    }
    candidates.sort((a, b) => b.keyword.length - a.keyword.length);
    const detections = [];
    const occupied = new Set();
    for (const { keyword, entry } of candidates) {
        const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(?<![a-zA-Z\\\\])${escaped}(?![a-zA-Z])`, 'gi');
        let match;
        while ((match = regex.exec(text)) !== null) {
            const start = match.index;
            const end = start + match[0].length;
            if (isIndexProtected(start, protectedRanges))
                continue;
            let overlaps = false;
            for (let i = start; i < end; i++) {
                if (occupied.has(i)) {
                    overlaps = true;
                    break;
                }
            }
            if (overlaps)
                continue;
            for (let i = start; i < end; i++)
                occupied.add(i);
            detections.push({
                start,
                end,
                matchedText: match[0],
                entry,
            });
        }
    }
    detections.sort((a, b) => a.start - b.start);
    return detections;
}
function replacePlainSegments(text, transformer) {
    const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]*?\$)/g);
    return parts
        .map((part) => {
        if (part.startsWith('$') && part.endsWith('$')) {
            return part;
        }
        return transformer(part);
    })
        .join('');
}
function normalizeMathBody(expr) {
    let s = expr.trim();
    // Named functions
    s = s.replace(/\b(sin|cos|tan|cot|sec|csc|log|ln|exp)\b/gi, (_, fn) => `\\${fn.toLowerCase()}`);
    // Common spoken words inside math expressions
    const wordReplacements = [
        [/\bplus\s+or\s+minus\b|\bplus\s+minus\b/gi, '\\pm'],
        [/\bnot\s+equal(?:\s+to)?\b/gi, '\\neq'],
        [/\bapproximately(?:\s+equal(?:\s+to)?)?\b/gi, '\\approx'],
        [/\bless\s+than\s+or\s+equal(?:\s+to)?\b/gi, '\\leq'],
        [/\bgreater\s+than\s+or\s+equal(?:\s+to)?\b/gi, '\\geq'],
        [/\bproportional\s+to\b/gi, '\\propto'],
        [/\binfinity\b/gi, '\\infty'],
        [/\bpi\b/gi, '\\pi'],
        [/\btheta\b/gi, '\\theta'],
        [/\balpha\b/gi, '\\alpha'],
        [/\bbeta\b/gi, '\\beta'],
        [/\bgamma\b/gi, '\\gamma'],
        [/\bdelta\b/gi, '\\delta'],
        [/\bepsilon\b/gi, '\\varepsilon'],
        [/\blambda\b/gi, '\\lambda'],
        [/\bmu\b/gi, '\\mu'],
        [/\brho\b/gi, '\\rho'],
        [/\bsigma\b/gi, '\\sigma'],
        [/\btau\b/gi, '\\tau'],
        [/\bphi\b/gi, '\\phi'],
        [/\bpsi\b/gi, '\\psi'],
        [/\bomega\b/gi, '\\omega'],
        [/\bhbar\b/gi, '\\hbar'],
        [/\bnabla\b/gi, '\\nabla'],
        [/\btimes\b/gi, '\\times'],
        [/\bdivided\s+by\b/gi, '/'],
        [/\bdegrees?\b/gi, '^\\circ'],
    ];
    for (const [pattern, rep] of wordReplacements) {
        s = s.replace(pattern, rep);
    }
    // "square root of X" or sqrt(X)
    s = s.replace(/\bsquare\s+root\s+of\s+([a-zA-Z0-9\\^_{}+*\-]+|\([^)]+\))/gi, (_, inner) => {
        const clean = inner.startsWith('(') && inner.endsWith(')') ? inner.slice(1, -1) : inner;
        return `\\sqrt{${clean}}`;
    });
    s = s.replace(/\bsqrt\(([^)]+)\)/gi, (_, inner) => `\\sqrt{${inner}}`);
    s = s.replace(/\bcube\s+root\s+of\s+([a-zA-Z0-9\\^_{}+*\-]+|\([^)]+\))/gi, (_, inner) => {
        const clean = inner.startsWith('(') && inner.endsWith(')') ? inner.slice(1, -1) : inner;
        return `\\sqrt[3]{${clean}}`;
    });
    // Spoken powers like "x squared", "x cubed"
    s = s.replace(/\b([a-zA-Z0-9)\]}]+)\s+squared\b/gi, '$1^2');
    s = s.replace(/\b([a-zA-Z0-9)\]}]+)\s+cubed\b/gi, '$1^3');
    // Simple fractions a/b (avoid URLs or dates)
    s = s.replace(/(?<![:\w])([a-zA-Z0-9\\^_{}()]+)\s*\/\s*([a-zA-Z0-9\\^_{}()]+)(?![\w/])/g, (_, num, den) => {
        const cleanNum = num.startsWith('(') && num.endsWith(')') ? num.slice(1, -1) : num;
        const cleanDen = den.startsWith('(') && den.endsWith(')') ? den.slice(1, -1) : den;
        return `\\frac{${cleanNum}}{${cleanDen}}`;
    });
    return s.replace(/\s{2,}/g, ' ').trim();
}
/**
 * Generates a standalone LaTeX formula or symbol from a short natural-language description.
 */
function generateLatexFromDescription(description) {
    const trimmed = description.trim();
    if (!trimmed) {
        return { latex: '', wrappedLatex: '', suggestions: [] };
    }
    // 1. Exact/known physics & math formula templates
    for (const formula of KNOWN_FORMULAS) {
        if (formula.patterns.some((p) => p.test(trimmed))) {
            return {
                latex: formula.latex,
                wrappedLatex: formula.wrapped,
                suggestions: searchMathSymbols(trimmed, 5),
            };
        }
    }
    // 2. Exact symbol match ("pi", "theta", "hbar", "equilibrium arrow", etc.)
    const directMatches = searchMathSymbols(trimmed, 5);
    if (directMatches.length > 0 &&
        (directMatches[0].id.toLowerCase() === trimmed.toLowerCase() ||
            directMatches[0].name.toLowerCase() === trimmed.toLowerCase() ||
            directMatches[0].keywords.some((k) => k.toLowerCase() === trimmed.toLowerCase()))) {
        return {
            latex: directMatches[0].latex,
            wrappedLatex: directMatches[0].wrappedLatex,
            suggestions: directMatches,
        };
    }
    // 3. Structured calculus patterns:
    // "integral of <expr> from <a> to <b>"
    const intMatch = trimmed.match(/^(?:definite\s+)?integral\s+of\s+(.+?)\s+from\s+([^\s]+)\s+to\s+([^\s?.,]+)\s*[?.]?$/i);
    if (intMatch) {
        const body = normalizeMathBody(intMatch[1]);
        const lower = normalizeMathBody(intMatch[2]);
        const upper = normalizeMathBody(intMatch[3]);
        const latex = `\\int_{${lower}}^{${upper}} ${body} \\, dx`;
        return { latex, wrappedLatex: `$$${latex}$$`, suggestions: directMatches };
    }
    // "integral of <expr>"
    const indefIntMatch = trimmed.match(/^(?:indefinite\s+)?integral\s+of\s+(.+?)\s*[?.]?$/i);
    if (indefIntMatch) {
        const body = normalizeMathBody(indefIntMatch[1]);
        const latex = `\\int ${body} \\, dx`;
        return { latex, wrappedLatex: `$${latex}$`, suggestions: directMatches };
    }
    // "sum from i=1 to n of <expr>"
    const sumMatch = trimmed.match(/^sum(?:mation)?\s+from\s+([^\s]+)\s+to\s+([^\s]+)\s+of\s+(.+?)\s*[?.]?$/i);
    if (sumMatch) {
        const lower = normalizeMathBody(sumMatch[1]);
        const upper = normalizeMathBody(sumMatch[2]);
        const body = normalizeMathBody(sumMatch[3]);
        const latex = `\\sum_{${lower}}^{${upper}} ${body}`;
        return { latex, wrappedLatex: `$$${latex}$$`, suggestions: directMatches };
    }
    // "limit as x approaches 0 of <expr>"
    const limMatch = trimmed.match(/^lim(?:it)?\s+(?:as\s+)?([a-zA-Z])\s+(?:approaches|tends\s+to|->)\s+([^\s]+)\s+of\s+(.+?)\s*[?.]?$/i);
    if (limMatch) {
        const variable = limMatch[1];
        const target = normalizeMathBody(limMatch[2]);
        const body = normalizeMathBody(limMatch[3]);
        const latex = `\\lim_{${variable} \\to ${target}} ${body}`;
        return { latex, wrappedLatex: `$${latex}$`, suggestions: directMatches };
    }
    // "derivative of <expr> with respect to x"
    const derivMatch = trimmed.match(/^derivative\s+of\s+(.+?)(?:\s+with\s+respect\s+to\s+([a-zA-Z]))?\s*[?.]?$/i);
    if (derivMatch) {
        const body = normalizeMathBody(derivMatch[1]);
        const v = derivMatch[2] || 'x';
        const latex = `\\frac{d}{d${v}}\\left(${body}\\right)`;
        return { latex, wrappedLatex: `$${latex}$`, suggestions: directMatches };
    }
    // 4. General expression normalization
    const cleanLatex = normalizeMathBody(trimmed);
    return {
        latex: cleanLatex,
        wrappedLatex: `$${cleanLatex}$`,
        suggestions: directMatches,
    };
}
/**
 * Converts a full plain-English question stem / option / solution into clean LaTeX-formatted text
 * without altering already-valid $...$ or $$...$$ blocks.
 */
function convertNaturalTextToLatex(text) {
    if (!text)
        return { formattedText: text, changed: false, replacementsCount: 0 };
    let replacementsCount = 0;
    const formattedText = replacePlainSegments(text, (segment) => {
        let out = segment;
        // 1. Convert inline spoken calculus phrases
        out = out.replace(/\b(?:the\s+)?integral\s+of\s+(.+?)\s+from\s+([^\s]+)\s+to\s+([^\s?.,;]+)/gi, (_, body, lower, upper) => {
            replacementsCount++;
            return `$\\int_{${normalizeMathBody(lower)}}^{${normalizeMathBody(upper)}} ${normalizeMathBody(body)} \\, dx$`;
        });
        out = out.replace(/\b(?:the\s+)?sum(?:mation)?\s+from\s+([^\s]+)\s+to\s+([^\s]+)\s+of\s+([^\n?.,;]+)/gi, (_, lower, upper, body) => {
            replacementsCount++;
            return `$\\sum_{${normalizeMathBody(lower)}}^{${normalizeMathBody(upper)}} ${normalizeMathBody(body)}$`;
        });
        out = out.replace(/\b(?:the\s+)?limit\s+(?:as\s+)?([a-zA-Z])\s+(?:approaches|tends\s+to|->)\s+([^\s]+)\s+of\s+([^\n?.,;]+)/gi, (_, variable, target, body) => {
            replacementsCount++;
            return `$\\lim_{${variable} \\to ${normalizeMathBody(target)}} ${normalizeMathBody(body)}$`;
        });
        // 2. Convert "square root of X" / "sqrt(X)" / "cube root of X"
        out = out.replace(/\b(?:the\s+)?square\s+root\s+of\s+(\([^)]+\)|[a-zA-Z0-9^_+\-*]+(?:\s*[+\-]\s*[a-zA-Z0-9^_*]+)*)/gi, (_, inner) => {
            replacementsCount++;
            const clean = inner.startsWith('(') && inner.endsWith(')') ? inner.slice(1, -1) : inner;
            return `$\\sqrt{${normalizeMathBody(clean)}}$`;
        });
        out = out.replace(/\bsqrt\(([^)]+)\)/gi, (_, inner) => {
            replacementsCount++;
            return `$\\sqrt{${normalizeMathBody(inner)}}$`;
        });
        out = out.replace(/\b(?:the\s+)?cube\s+root\s+of\s+(\([^)]+\)|[a-zA-Z0-9^_+\-*]+)/gi, (_, inner) => {
            replacementsCount++;
            const clean = inner.startsWith('(') && inner.endsWith(')') ? inner.slice(1, -1) : inner;
            return `$\\sqrt[3]{${normalizeMathBody(clean)}}$`;
        });
        // 3. Convert temperature/angle numbers like "90 degrees", "45 degree", "100 degrees C"
        out = out.replace(/\b(\d+(?:\.\d+)?)\s*degrees?\s*(?:celsius|centigrade|C)\b/gi, (_, num) => {
            replacementsCount++;
            return `$${num}^\\circ\\text{C}$`;
        });
        out = out.replace(/\b(\d+(?:\.\d+)?)\s*degrees?\b/gi, (_, num) => {
            replacementsCount++;
            return `$${num}^\\circ$`;
        });
        // 4. Convert symbolic operators typed in plain text
        out = out.replace(/\s*!=\s*/g, () => {
            replacementsCount++;
            return ' $\\neq$ ';
        });
        out = out.replace(/\s*<=\s*/g, () => {
            replacementsCount++;
            return ' $\\leq$ ';
        });
        out = out.replace(/\s*>=\s*/g, () => {
            replacementsCount++;
            return ' $\\geq$ ';
        });
        out = out.replace(/\s*->\s*/g, () => {
            replacementsCount++;
            return ' $\\rightarrow$ ';
        });
        // 5. Convert remaining unambiguous spoken symbol words (re-run safely on remaining plain parts)
        out = replacePlainSegments(out, (plain) => {
            const detections = detectSpokenSymbolsInText(plain);
            if (detections.length === 0)
                return plain;
            let cursor = 0;
            let rebuilt = '';
            for (const det of detections) {
                rebuilt += plain.slice(cursor, det.start);
                rebuilt += det.entry.wrappedLatex;
                cursor = det.end;
                replacementsCount++;
            }
            rebuilt += plain.slice(cursor);
            return rebuilt;
        });
        // 6. Convert simple exponents like x^2 or v_0 outside math blocks
        out = replacePlainSegments(out, (plain) => {
            return plain.replace(/\b([a-zA-Z][a-zA-Z0-9]*(?:\^[a-zA-Z0-9{}()+\-]+|_[a-zA-Z0-9{}()]+)+)\b/g, (m) => {
                replacementsCount++;
                return `$${m}$`;
            });
        });
        return out;
    });
    return {
        formattedText,
        changed: formattedText !== text,
        replacementsCount,
    };
}
//# sourceMappingURL=math-assist.js.map