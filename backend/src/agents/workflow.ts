import crypto from 'crypto';
import { Item, IItem } from '../models/Item';
import { Match, IMatch } from '../models/Match';
import { Claim, IClaim } from '../models/Claim';
import { Handover, IHandover } from '../models/Handover';
import { Notification } from '../models/Notification';
import {
  extractItemAttributes,
  generateImageEmbedding,
  generateTextEmbedding,
  combineEmbeddings,
  generateVerificationQuestions,
  evaluateVerificationAnswers,
} from '../services/aiService';
import { runMatchingPipeline } from '../services/matchingEngine';
import { logAuditEvent } from '../utils/audit';

/**
 * 1. Intake Agent:
 * Validates report, extracts attributes via LLM, computes 512-d embeddings,
 * checks for potential duplicate reports, and returns clarifying notes.
 */
export async function runIntakeAgent(input: {
  userId: string;
  status: 'lost' | 'found';
  category: string;
  title: string;
  description: string;
  distinguishing_details?: string;
  image_url: string;
  location_name: string;
  latitude: number;
  longitude: number;
  occurred_at: Date;
}): Promise<{ item: IItem; intakeNotes: string[]; potentialDuplicateId?: string }> {
  const attributes = await extractItemAttributes({
    title: input.title,
    description: input.description,
    category: input.category,
    distinguishing_details: input.distinguishing_details,
  });

  const textCorpus = `${input.title} ${input.description} ${input.category} ${input.location_name} ${Object.values(
    attributes
  ).join(' ')} ${input.distinguishing_details || ''}`;

  const textEmbedding = generateTextEmbedding(textCorpus);
  const imageEmbedding = generateImageEmbedding(
    input.image_url,
    `${input.title} ${attributes.colour} ${attributes.object_type} ${attributes.visible_marks}`
  );
  const embedding = combineEmbeddings(imageEmbedding, textEmbedding);

  // Duplicate check: same user, same status, same category within 24 hours with similar title
  const recentSameUser = await Item.find({
    user_id: input.userId,
    status: input.status,
    category: input.category,
    created_at: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  }).limit(5);

  const duplicate = recentSameUser.find(
    (existing) => existing.title.toLowerCase().trim() === input.title.toLowerCase().trim()
  );

  const intakeNotes: string[] = [];
  if (attributes.colour === 'unknown') {
    intakeNotes.push('Clarifying tip: Adding the primary colour can boost match accuracy.');
  }
  if (attributes.visible_marks === 'none' && !input.distinguishing_details) {
    intakeNotes.push(
      'Clarifying tip: Mentioning a hidden sticker, scratch, or tag helps verify ownership later.'
    );
  }
  if (duplicate) {
    intakeNotes.push(`Possible duplicate of your recent report "${duplicate.title}".`);
  }

  const item = await Item.create({
    user_id: input.userId,
    status: input.status,
    category: input.category,
    title: input.title,
    description: input.description,
    distinguishing_details: input.distinguishing_details || '',
    image_url: input.image_url,
    location_name: input.location_name,
    latitude: input.latitude,
    longitude: input.longitude,
    occurred_at: input.occurred_at,
    attributes,
    image_embedding: imageEmbedding,
    text_embedding: textEmbedding,
    embedding,
    is_public: true,
    intake_notes: intakeNotes,
  });

  await logAuditEvent({
    actor_id: 'intake-agent',
    actor_type: 'agent',
    action: 'intake_validated_item',
    entity_type: 'item',
    entity_id: item._id.toString(),
    details: {
      status: item.status,
      category: item.category,
      extracted_attributes: attributes,
      duplicate_detected: Boolean(duplicate),
    },
  });

  return {
    item,
    intakeNotes,
    potentialDuplicateId: duplicate?._id.toString(),
  };
}

/**
 * 2. Matching Agent + 4. Notification Agent:
 * Runs matching after every new report and alerts users when a match crosses threshold.
 */
export async function runMatchingAndNotificationAgents(item: IItem): Promise<IMatch[]> {
  const matches = await runMatchingPipeline(item);
  const threshold = Number(process.env.MATCH_CONFIDENCE_THRESHOLD || '0.62');

  await logAuditEvent({
    actor_id: 'matching-agent',
    actor_type: 'agent',
    action: 'matching_pipeline_executed',
    entity_type: 'item',
    entity_id: item._id.toString(),
    details: { matches_found: matches.length },
  });

  for (const match of matches) {
    if (match.final_score >= threshold && match.status === 'pending') {
      match.status = 'notified';
      await match.save();

      const [lostItem, foundItem] = await Promise.all([
        Item.findById(match.lost_item_id),
        Item.findById(match.found_item_id),
      ]);

      if (lostItem) {
        await Notification.create({
          user_id: lostItem.user_id,
          title: `High-confidence match (${Math.round(match.final_score * 100)}%)`,
          message: `Your lost "${lostItem.title}" may match a found item at ${
            foundItem?.location_name || 'campus'
          }. Verify ownership to claim.`,
          type: 'match_found',
          match_id: match._id,
        });
      }

      await logAuditEvent({
        actor_id: 'notification-agent',
        actor_type: 'agent',
        action: 'match_threshold_notification_sent',
        entity_type: 'match',
        entity_id: match._id.toString(),
        details: { final_score: match.final_score, threshold },
      });
    }
  }

  return matches;
}

/**
 * 3. Verification Agent (Question Generation):
 * Generates 3 hidden-detail questions for a new claim.
 */
export async function runVerificationQuestionAgent(
  match: IMatch,
  claimantId: string
): Promise<IClaim> {
  const [foundItem, lostItem] = await Promise.all([
    Item.findById(match.found_item_id),
    Item.findById(match.lost_item_id),
  ]);

  if (!foundItem) {
    throw new Error('Found item associated with this match no longer exists');
  }

  const questions = await generateVerificationQuestions(foundItem, lostItem);

  const claim = await Claim.create({
    match_id: match._id,
    claimant_id: claimantId,
    questions,
    status: 'pending_answers',
  });

  match.status = 'claimed';
  await match.save();

  await logAuditEvent({
    actor_id: 'verification-agent',
    actor_type: 'agent',
    action: 'verification_questions_generated',
    entity_type: 'claim',
    entity_id: claim._id.toString(),
    details: { match_id: match._id.toString(), question_count: questions.length },
  });

  return claim;
}

/**
 * 3b. Verification Agent (Semantic Evaluation):
 * Evaluates claimant's answers against hidden details.
 */
export async function runVerificationEvaluationAgent(
  claim: IClaim,
  answers: Array<{ question_id: string; answer: string }>
): Promise<IClaim> {
  const match = await Match.findById(claim.match_id);
  if (!match) throw new Error('Match not found');
  const foundItem = await Item.findById(match.found_item_id);
  if (!foundItem) throw new Error('Found item not found');

  const result = await evaluateVerificationAnswers(foundItem, claim.questions, answers);

  claim.answers = result.evaluated;
  claim.ai_recommendation = result.recommendation;
  claim.ai_confidence = result.confidence;
  claim.status = 'under_review';
  await claim.save();

  await logAuditEvent({
    actor_id: 'verification-agent',
    actor_type: 'agent',
    action: 'verification_answers_evaluated',
    entity_type: 'claim',
    entity_id: claim._id.toString(),
    details: {
      ai_recommendation: result.recommendation,
      ai_confidence: result.confidence,
    },
  });

  return claim;
}

/**
 * 5. Handover Agent:
 * Creates campus pickup details and a one-time 6-character collection code.
 */
export async function runHandoverAgent(input: {
  claimId: string;
  pickupLocation?: string;
  pickupTime?: Date;
}): Promise<IHandover> {
  const claim = await Claim.findById(input.claimId);
  if (!claim) throw new Error('Claim not found');
  if (claim.status !== 'approved') {
    throw new Error('Claim must be approved before scheduling handover');
  }

  const existing = await Handover.findOne({ claim_id: claim._id });
  if (existing) return existing;

  const code = `RU-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const pickupLocation = input.pickupLocation || 'Student Union Security Desk, Room 104';
  const pickupTime = input.pickupTime || new Date(Date.now() + 2 * 60 * 60 * 1000);

  const handover = await Handover.create({
    claim_id: claim._id,
    pickup_location: pickupLocation,
    pickup_time: pickupTime,
    collection_code: code,
    status: 'scheduled',
  });

  await Notification.create({
    user_id: claim.claimant_id,
    title: 'Handover Ready — Collection Code Issued',
    message: `Your claim is approved! Collect at ${pickupLocation} using code ${code}.`,
    type: 'handover_ready',
    claim_id: claim._id,
  });

  await logAuditEvent({
    actor_id: 'handover-agent',
    actor_type: 'agent',
    action: 'handover_scheduled_with_code',
    entity_type: 'handover',
    entity_id: handover._id.toString(),
    details: { claim_id: claim._id.toString(), pickup_location: pickupLocation },
  });

  return handover;
}

/**
 * 6. Insights Agent:
 * Produces admin analytics on recovery rate, category breakdown, and bottlenecks.
 */
export async function runInsightsAgent(): Promise<{
  totals: {
    total_items: number;
    lost_items: number;
    found_items: number;
    returned_items: number;
    total_matches: number;
    total_claims: number;
    pending_review_claims: number;
    completed_handovers: number;
  };
  recovery_rate_percent: number;
  avg_match_score: number;
  top_categories: Array<{ category: string; count: number }>;
  bottlenecks: string[];
}> {
  const [
    totalItems,
    lostItems,
    foundItems,
    returnedItems,
    totalMatches,
    totalClaims,
    pendingReviewClaims,
    completedHandovers,
    allMatches,
    categoryAgg,
  ] = await Promise.all([
    Item.countDocuments(),
    Item.countDocuments({ status: 'lost' }),
    Item.countDocuments({ status: 'found' }),
    Item.countDocuments({ status: 'returned' }),
    Match.countDocuments(),
    Claim.countDocuments(),
    Claim.countDocuments({ status: 'under_review' }),
    Handover.countDocuments({ status: 'completed' }),
    Match.find({}, { final_score: 1 }).lean(),
    Item.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
  ]);

  const recoveryRate =
    totalItems > 0 ? Number(((returnedItems / Math.max(1, lostItems + returnedItems)) * 100).toFixed(1)) : 0;

  const avgMatchScore =
    allMatches.length > 0
      ? Number(
          (
            allMatches.reduce((sum, m) => sum + (m.final_score || 0), 0) / allMatches.length
          ).toFixed(3)
        )
      : 0;

  const bottlenecks: string[] = [];
  if (pendingReviewClaims > 0) {
    bottlenecks.push(`${pendingReviewClaims} claim(s) awaiting admin verification decision.`);
  }
  if (lostItems > foundItems + 2) {
    bottlenecks.push('More lost reports than found reports — consider campus drop-box reminders.');
  }
  if (bottlenecks.length === 0) {
    bottlenecks.push('Pipeline healthy — no active verification or handover bottlenecks.');
  }

  return {
    totals: {
      total_items: totalItems,
      lost_items: lostItems,
      found_items: foundItems,
      returned_items: returnedItems,
      total_matches: totalMatches,
      total_claims: totalClaims,
      pending_review_claims: pendingReviewClaims,
      completed_handovers: completedHandovers,
    },
    recovery_rate_percent: recoveryRate,
    avg_match_score: avgMatchScore,
    top_categories: categoryAgg.map((c: { _id: string; count: number }) => ({
      category: c._id,
      count: c.count,
    })),
    bottlenecks,
  };
}
