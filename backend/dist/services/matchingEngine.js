"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runMatchingPipeline = runMatchingPipeline;
const Item_1 = require("../models/Item");
const Match_1 = require("../models/Match");
const aiService_1 = require("./aiService");
const WEIGHTS = {
    image: 0.4,
    text: 0.25,
    location: 0.15,
    time: 0.1,
    attributes: 0.1,
};
const MAX_RADIUS_KM = 15; // Campus + surrounding area
const MAX_TIME_WINDOW_HOURS = 24 * 30; // 30 days
function haversineDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
function computeLocationScore(source, candidate) {
    const distanceKm = haversineDistanceKm(source.latitude, source.longitude, candidate.latitude, candidate.longitude);
    if (distanceKm <= 0.15)
        return { score: 1.0, distanceKm };
    if (distanceKm >= MAX_RADIUS_KM)
        return { score: 0.1, distanceKm };
    const score = Math.max(0.1, 1 - distanceKm / MAX_RADIUS_KM);
    return { score: Number(score.toFixed(3)), distanceKm: Number(distanceKm.toFixed(2)) };
}
function computeTimeScore(source, candidate) {
    const hoursDiff = Math.abs((new Date(source.occurred_at).getTime() - new Date(candidate.occurred_at).getTime()) /
        (1000 * 60 * 60));
    if (hoursDiff <= 6)
        return { score: 1.0, hoursDiff: Number(hoursDiff.toFixed(1)) };
    if (hoursDiff >= MAX_TIME_WINDOW_HOURS) {
        return { score: 0.15, hoursDiff: Number(hoursDiff.toFixed(1)) };
    }
    const score = Math.max(0.15, 1 - hoursDiff / MAX_TIME_WINDOW_HOURS);
    return { score: Number(score.toFixed(3)), hoursDiff: Number(hoursDiff.toFixed(1)) };
}
function computeAttributeScore(source, candidate) {
    const fields = [
        'colour',
        'brand',
        'object_type',
        'material',
        'visible_marks',
    ];
    let total = 0;
    let comparisons = 0;
    const matched = [];
    for (const field of fields) {
        const a = (source.attributes?.[field] || '').toLowerCase().trim();
        const b = (candidate.attributes?.[field] || '').toLowerCase().trim();
        if (!a || !b || a === 'unknown' || b === 'unknown' || a === 'none' || b === 'none') {
            continue;
        }
        comparisons++;
        if (a === b || a.includes(b) || b.includes(a)) {
            total += 1;
            matched.push(`${field}: ${a}`);
        }
        else {
            const aTokens = a.split(/\W+/).filter((t) => t.length >= 3);
            const bTokens = b.split(/\W+/).filter((t) => t.length >= 3);
            const overlap = aTokens.filter((t) => bTokens.includes(t));
            if (overlap.length > 0) {
                total += 0.6;
                matched.push(`${field}: ${overlap.join('/')}`);
            }
        }
    }
    const score = comparisons > 0 ? Number((total / comparisons).toFixed(3)) : 0.4;
    return { score, matched };
}
/**
 * 7-Step Matching Pipeline:
 * 1. Uses precomputed CLIP-compatible image & text embeddings
 * 2. Uses LLM-extracted attributes
 * 3. Filters candidates by opposite status, same category, location radius, time window
 * 4. Retrieves top 50 candidates using vector cosine similarity
 * 5. Reranks with weights: image 40%, text 25%, location 15%, time 10%, attributes 10%
 * 6. Returns top 5 matches with human-readable explanation
 * 7. Stores component scores and final score in matches collection
 */
async function runMatchingPipeline(sourceItem) {
    if (sourceItem.status === 'returned') {
        return [];
    }
    const oppositeStatus = sourceItem.status === 'lost' ? 'found' : 'lost';
    // Step 3: Filter candidates by opposite status & same category
    const candidates = await Item_1.Item.find({
        _id: { $ne: sourceItem._id },
        status: oppositeStatus,
        category: sourceItem.category,
    });
    // Filter by location radius and time window (with soft fallback if campus coords are close)
    const filtered = candidates.filter((cand) => {
        const dist = haversineDistanceKm(sourceItem.latitude, sourceItem.longitude, cand.latitude, cand.longitude);
        const hours = Math.abs(new Date(sourceItem.occurred_at).getTime() - new Date(cand.occurred_at).getTime()) /
            (1000 * 60 * 60);
        return dist <= MAX_RADIUS_KM && hours <= MAX_TIME_WINDOW_HOURS;
    });
    // Step 4: Retrieve top 50 candidates by combined vector cosine similarity
    const vectorRanked = filtered
        .map((cand) => ({
        cand,
        vecSim: (0, aiService_1.cosineSimilarity)(sourceItem.embedding, cand.embedding),
    }))
        .sort((a, b) => b.vecSim - a.vecSim)
        .slice(0, 50);
    // Step 5: Rerank with exact weights: image 40%, text 25%, location 15%, time 10%, attributes 10%
    const reranked = vectorRanked
        .map(({ cand }) => {
        const imageScore = Number((0, aiService_1.cosineSimilarity)(sourceItem.image_embedding, cand.image_embedding).toFixed(3));
        const textScore = Number((0, aiService_1.cosineSimilarity)(sourceItem.text_embedding, cand.text_embedding).toFixed(3));
        const { score: locationScore, distanceKm } = computeLocationScore(sourceItem, cand);
        const { score: timeScore, hoursDiff } = computeTimeScore(sourceItem, cand);
        const { score: attributeScore, matched } = computeAttributeScore(sourceItem, cand);
        const metadataScore = Number(((locationScore * WEIGHTS.location +
            timeScore * WEIGHTS.time +
            attributeScore * WEIGHTS.attributes) /
            (WEIGHTS.location + WEIGHTS.time + WEIGHTS.attributes)).toFixed(3));
        const finalScore = Number((imageScore * WEIGHTS.image +
            textScore * WEIGHTS.text +
            locationScore * WEIGHTS.location +
            timeScore * WEIGHTS.time +
            attributeScore * WEIGHTS.attributes).toFixed(3));
        // Step 6: Human-readable explanation
        const reasons = [];
        if (imageScore >= 0.55)
            reasons.push(`strong visual similarity (${Math.round(imageScore * 100)}%)`);
        if (textScore >= 0.5)
            reasons.push(`text match (${Math.round(textScore * 100)}%)`);
        if (matched.length > 0)
            reasons.push(`shared attributes (${matched.slice(0, 2).join(', ')})`);
        reasons.push(`reported ${distanceKm} km apart within ${hoursDiff}h`);
        const explanation = `Matched on ${reasons.join('; ')}.`;
        return {
            cand,
            imageScore,
            textScore,
            locationScore,
            timeScore,
            attributeScore,
            metadataScore,
            finalScore,
            explanation,
        };
    })
        .sort((a, b) => b.finalScore - a.finalScore)
        .slice(0, 5);
    // Step 7: Store component scores and final score in matches collection
    const savedMatches = [];
    for (const r of reranked) {
        const lostId = sourceItem.status === 'lost' ? sourceItem._id : r.cand._id;
        const foundId = sourceItem.status === 'found' ? sourceItem._id : r.cand._id;
        const doc = await Match_1.Match.findOneAndUpdate({ lost_item_id: lostId, found_item_id: foundId }, {
            lost_item_id: lostId,
            found_item_id: foundId,
            image_score: r.imageScore,
            text_score: r.textScore,
            location_score: r.locationScore,
            time_score: r.timeScore,
            attribute_score: r.attributeScore,
            metadata_score: r.metadataScore,
            final_score: r.finalScore,
            explanation: r.explanation,
        }, { upsert: true, new: true, setDefaultsOnInsert: true });
        savedMatches.push(doc);
    }
    return savedMatches;
}
