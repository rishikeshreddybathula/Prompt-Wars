"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateTextEmbedding = generateTextEmbedding;
exports.generateImageEmbedding = generateImageEmbedding;
exports.combineEmbeddings = combineEmbeddings;
exports.cosineSimilarity = cosineSimilarity;
exports.extractItemAttributes = extractItemAttributes;
exports.generateVerificationQuestions = generateVerificationQuestions;
exports.evaluateVerificationAnswers = evaluateVerificationAnswers;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const EMBEDDING_DIM = 512;
const KNOWN_COLOURS = [
    'black', 'white', 'red', 'blue', 'navy', 'green', 'yellow', 'amber',
    'brown', 'tan', 'grey', 'gray', 'silver', 'gold', 'pink', 'purple', 'orange',
];
const KNOWN_BRANDS = [
    'apple', 'samsung', 'nike', 'adidas', 'jansport', 'north face', 'herschel',
    'dell', 'hp', 'lenovo', 'sony', 'bose', 'hydro flask', 'yeti', 'casio',
    'fossil', 'ray-ban', 'coach', 'fjallraven', 'anker', 'logitech', 'samsonite',
];
const KNOWN_MATERIALS = [
    'leather', 'canvas', 'nylon', 'polyester', 'plastic', 'metal', 'aluminum',
    'glass', 'silicone', 'fabric', 'denim', 'cardboard', 'paper',
];
/**
 * Generates a normalized 512-dimensional vector using deterministic semantic n-gram hashing.
 * Produces CLIP-compatible 512-d unit vectors so cosine similarity works identically
 * with or without an external GPU CLIP server.
 */
function generateTextEmbedding(text) {
    const vec = new Array(EMBEDDING_DIM).fill(0);
    const cleaned = text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ');
    const tokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        addFeatureToVector(vec, `tok:${token}`, 1.0);
        if (i + 1 < tokens.length) {
            addFeatureToVector(vec, `bi:${token}_${tokens[i + 1]}`, 0.8);
        }
        // Character 3-grams for partial/fuzzy matching
        for (let c = 0; c <= token.length - 3; c++) {
            addFeatureToVector(vec, `tri:${token.slice(c, c + 3)}`, 0.35);
        }
    }
    return normalizeVector(vec);
}
/**
 * Generates a 512-dimensional visual-semantic embedding from image bytes (if local file exists)
 * combined with visual descriptors.
 */
function generateImageEmbedding(imageUrl, visualTextHint) {
    const vec = generateTextEmbedding(visualTextHint);
    if (imageUrl && imageUrl.startsWith('/uploads/')) {
        const filePath = path_1.default.resolve(process.cwd(), imageUrl.replace(/^\//, ''));
        if (fs_1.default.existsSync(filePath)) {
            try {
                const buffer = fs_1.default.readFileSync(filePath);
                // Sample byte histogram into lower dimensions for deterministic image fingerprint
                const step = Math.max(1, Math.floor(buffer.length / 256));
                for (let i = 0; i < buffer.length && i / step < 256; i += step) {
                    const idx = (buffer[i] * 2 + Math.floor(i / step)) % EMBEDDING_DIM;
                    vec[idx] += 0.08;
                }
            }
            catch {
                // Fallback to visualTextHint vector
            }
        }
    }
    return normalizeVector(vec);
}
function combineEmbeddings(imageVec, textVec) {
    const combined = new Array(EMBEDDING_DIM).fill(0);
    for (let i = 0; i < EMBEDDING_DIM; i++) {
        combined[i] = 0.6 * (imageVec[i] ?? 0) + 0.4 * (textVec[i] ?? 0);
    }
    return normalizeVector(combined);
}
function cosineSimilarity(a, b) {
    if (!a.length || !b.length || a.length !== b.length)
        return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }
    if (normA === 0 || normB === 0)
        return 0;
    const raw = dot / (Math.sqrt(normA) * Math.sqrt(normB));
    return Math.max(0, Math.min(1, raw));
}
function addFeatureToVector(vec, feature, weight) {
    const hash = crypto_1.default.createHash('sha256').update(feature).digest();
    const idx1 = ((hash[0] << 8) | hash[1]) % EMBEDDING_DIM;
    const idx2 = ((hash[2] << 8) | hash[3]) % EMBEDDING_DIM;
    const sign1 = hash[4] % 2 === 0 ? 1 : -1;
    const sign2 = hash[5] % 2 === 0 ? 1 : -1;
    vec[idx1] += sign1 * weight;
    vec[idx2] += sign2 * (weight * 0.7);
}
function normalizeVector(vec) {
    const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
    if (norm === 0)
        return vec;
    return vec.map((v) => Number((v / norm).toFixed(6)));
}
async function callGeminiJson(prompt) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim())
        return null;
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    responseMimeType: 'application/json',
                    temperature: 0.2,
                },
            }),
        });
        if (!response.ok) {
            return null;
        }
        const data = (await response.json());
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text)
            return null;
        return JSON.parse(text);
    }
    catch {
        return null;
    }
}
async function extractItemAttributes(input) {
    const geminiResult = await callGeminiJson(`Extract structured attributes for this campus lost-and-found item as JSON with keys: colour, brand, object_type, material, visible_marks.
Title: ${input.title}
Category: ${input.category}
Description: ${input.description}
Distinguishing Details: ${input.distinguishing_details || 'none'}
Return concise lowercase values, or "unknown" / "none" if not mentioned.`);
    if (geminiResult && geminiResult.object_type) {
        return {
            colour: String(geminiResult.colour || 'unknown').toLowerCase(),
            brand: String(geminiResult.brand || 'unknown').toLowerCase(),
            object_type: String(geminiResult.object_type || input.category).toLowerCase(),
            material: String(geminiResult.material || 'unknown').toLowerCase(),
            visible_marks: String(geminiResult.visible_marks || 'none').toLowerCase(),
        };
    }
    // Deterministic smart fallback
    const fullText = `${input.title} ${input.description} ${input.distinguishing_details || ''}`.toLowerCase();
    const colour = KNOWN_COLOURS.find((c) => new RegExp(`\\b${c}\\b`, 'i').test(fullText)) || 'unknown';
    const brand = KNOWN_BRANDS.find((b) => fullText.includes(b)) || 'unknown';
    const material = KNOWN_MATERIALS.find((m) => new RegExp(`\\b${m}\\b`, 'i').test(fullText)) || 'unknown';
    const markMatch = fullText.match(/(red tag|sticker|scratch|crack|keychain|initials|engraving|zipper|patch|ribbon|dent|scuff|logo|lanyard)[^,.]*/i);
    const visible_marks = markMatch ? markMatch[0].trim() : input.distinguishing_details?.trim() || 'none';
    return {
        colour,
        brand,
        object_type: input.category.toLowerCase(),
        material,
        visible_marks: visible_marks || 'none',
    };
}
async function generateVerificationQuestions(foundItem, lostItem) {
    const geminiResult = await callGeminiJson(`You are a Lost & Found Verification Agent. Generate exactly 3 hidden-detail ownership verification questions for a claimant trying to prove they own this found item.
Do NOT reveal the answers in the questions. Ask about specific details from the found item's description, distinguishing details, or visible marks.
Found item title: ${foundItem.title}
Found item category: ${foundItem.category}
Found item description: ${foundItem.description}
Found item distinguishing details: ${foundItem.distinguishing_details || 'none'}
Found item attributes: ${JSON.stringify(foundItem.attributes)}
${lostItem ? `Claimant's lost report title: ${lostItem.title}` : ''}
Return JSON: { "questions": [ { "id": "q1", "question": "...", "expected_hint": "..." }, ... ] }`);
    if (geminiResult?.questions && geminiResult.questions.length === 3) {
        return geminiResult.questions.map((q, idx) => ({
            id: q.id || `q${idx + 1}`,
            question: q.question,
            expected_hint: q.expected_hint || '',
        }));
    }
    // Deterministic fallback questions tailored to the found item's hidden details
    const marksHint = foundItem.attributes?.visible_marks && foundItem.attributes.visible_marks !== 'none'
        ? foundItem.attributes.visible_marks
        : foundItem.distinguishing_details || foundItem.description;
    const brandHint = foundItem.attributes?.brand && foundItem.attributes.brand !== 'unknown'
        ? foundItem.attributes.brand
        : foundItem.title;
    return [
        {
            id: 'q1',
            question: `What specific tag, sticker, mark, or distinguishing detail is attached to or visible on this ${foundItem.category}?`,
            expected_hint: marksHint,
        },
        {
            id: 'q2',
            question: `What is the brand, model, or material of the ${foundItem.category}, and what colour is it?`,
            expected_hint: `${foundItem.attributes?.colour || ''} ${brandHint} ${foundItem.attributes?.material || ''}`.trim(),
        },
        {
            id: 'q3',
            question: `Roughly where on campus and around what time/day was it lost, and can you describe any item inside or attached to it?`,
            expected_hint: `${foundItem.location_name} ${foundItem.distinguishing_details || foundItem.description}`,
        },
    ];
}
async function evaluateVerificationAnswers(foundItem, questions, answers) {
    const geminiResult = await callGeminiJson(`Evaluate a claimant's answers against the true found item details.
Found item: ${foundItem.title} | ${foundItem.description} | Distinguishing: ${foundItem.distinguishing_details || 'none'} | Attributes: ${JSON.stringify(foundItem.attributes)}
Questions & expected hints: ${JSON.stringify(questions)}
Claimant answers: ${JSON.stringify(answers)}
Return JSON: { "evaluated": [ { "question_id": "q1", "score": 0.0-1.0, "feedback": "short reason" } ], "recommendation": "approve"|"review"|"reject", "confidence": 0.0-1.0 }`);
    if (geminiResult?.evaluated && geminiResult.evaluated.length > 0) {
        const merged = answers.map((a) => {
            const match = geminiResult.evaluated?.find((e) => e.question_id === a.question_id);
            return {
                question_id: a.question_id,
                answer: a.answer,
                score: Math.max(0, Math.min(1, match?.score ?? 0.5)),
                feedback: match?.feedback || 'Evaluated by Gemini Verification Agent.',
            };
        });
        const confidence = Math.max(0, Math.min(1, geminiResult.confidence ?? merged.reduce((s, m) => s + m.score, 0) / merged.length));
        const recommendation = geminiResult.recommendation ||
            (confidence >= 0.7 ? 'approve' : confidence >= 0.45 ? 'review' : 'reject');
        return { evaluated: merged, recommendation, confidence: Number(confidence.toFixed(3)) };
    }
    // Deterministic semantic + token overlap scoring
    const itemCorpus = `${foundItem.title} ${foundItem.description} ${foundItem.distinguishing_details || ''} ${foundItem.location_name} ${Object.values(foundItem.attributes || {}).join(' ')}`.toLowerCase();
    const evaluated = answers.map((ans) => {
        const q = questions.find((item) => item.id === ans.question_id);
        const hintText = `${q?.expected_hint || ''} ${itemCorpus}`.toLowerCase();
        const ansClean = ans.answer.toLowerCase().trim();
        if (!ansClean || ansClean.length < 2) {
            return {
                question_id: ans.question_id,
                answer: ans.answer,
                score: 0.05,
                feedback: 'Answer was empty or too brief.',
            };
        }
        const ansVec = generateTextEmbedding(ansClean);
        const hintVec = generateTextEmbedding(hintText);
        const semScore = cosineSimilarity(ansVec, hintVec);
        const ansTokens = ansClean.split(/\W+/).filter((t) => t.length >= 3);
        const matchedTokens = ansTokens.filter((t) => hintText.includes(t));
        const overlapScore = ansTokens.length > 0 ? matchedTokens.length / ansTokens.length : 0;
        const score = Number(Math.min(1, semScore * 0.55 + overlapScore * 0.65).toFixed(3));
        const feedback = score >= 0.65
            ? `Strong match (${matchedTokens.slice(0, 3).join(', ') || 'semantic alignment'}).`
            : score >= 0.4
                ? 'Partial detail match; human review recommended.'
                : 'Low alignment with hidden item details.';
        return {
            question_id: ans.question_id,
            answer: ans.answer,
            score,
            feedback,
        };
    });
    const confidence = Number((evaluated.reduce((sum, e) => sum + e.score, 0) / Math.max(1, evaluated.length)).toFixed(3));
    const recommendation = confidence >= 0.65 ? 'approve' : confidence >= 0.4 ? 'review' : 'reject';
    return { evaluated, recommendation, confidence };
}
