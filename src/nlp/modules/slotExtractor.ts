import { ExtractedEntity, IntentPrediction, StructuredSlots } from '../types';
import { FitnessProfile } from '../../types';

/**
 * Maps raw detected entities, predicted intent, and optional profile
 * into a structured JSON slot representation with explicit provenance tracking.
 * Never invents facts; unknown slots remain null or empty arrays.
 */
export function extractStructuredSlots(
  text: string,
  intentPrediction: IntentPrediction,
  entities: ExtractedEntity[],
  profile?: FitnessProfile
): StructuredSlots {
  const provenance: StructuredSlots['provenance'] = {
    intent: 'classifier',
    equipment: 'unspecified',
    target_muscles: 'unspecified',
    exercises: 'unspecified',
    frequency_per_week: 'unspecified',
    session_duration_minutes: 'unspecified',
    weight_quantity: 'unspecified',
    weight_unit: 'unspecified',
    injuries_or_restrictions: 'unspecified',
    dietary_preferences: 'unspecified',
  };

  const equipmentSet = new Set<string>();
  const muscleSet = new Set<string>();
  const exerciseSet = new Set<string>();
  const injurySet = new Set<string>();
  const dietSet = new Set<string>();

  let weight_quantity: number | null = null;
  let weight_unit: string | null = null;
  let frequency_per_week: number | null = null;
  let session_duration_minutes: number | null = null;

  // 1. Process entities from NER
  for (const entity of entities) {
    if (entity.category === 'equipment') {
      equipmentSet.add((entity.normalizedValue ? String(entity.normalizedValue) : entity.text).toLowerCase());
      provenance.equipment = entity.detectionMethod === 'contextual_rule_ner' ? 'ner_standard' : 'ner_fitness_rule';
    } else if (entity.category === 'exercise_name') {
      exerciseSet.add((entity.normalizedValue ? String(entity.normalizedValue) : entity.text).toLowerCase());
      provenance.exercises = 'ner_fitness_rule';
    } else if (entity.category === 'muscle_body_part') {
      muscleSet.add(entity.text.toLowerCase());
      provenance.target_muscles = 'ner_fitness_rule';
    } else if (entity.category === 'injury_limitation') {
      injurySet.add(entity.text.toLowerCase());
      provenance.injuries_or_restrictions = 'ner_fitness_rule';
    } else if (entity.category === 'dietary_nutrition') {
      dietSet.add(entity.text.toLowerCase());
      provenance.dietary_preferences = 'ner_fitness_rule';
    } else if (entity.category === 'quantity_weight') {
      const match = entity.text.match(/(\d+(?:\.\d+)?)\s*(kg|kgs|kilograms?|lbs?|pounds?|g|grams?|oz|ounces?)/i);
      if (match) {
        weight_quantity = parseFloat(match[1]);
        weight_unit = match[2].toLowerCase();
        provenance.weight_quantity = 'ner_standard';
        provenance.weight_unit = 'ner_standard';
      }
    } else if (entity.category === 'frequency') {
      const match = entity.text.match(/(\d+)\s*[- ]?days?/i);
      if (match) {
        frequency_per_week = parseInt(match[1], 10);
        provenance.frequency_per_week = 'ner_standard';
      }
    } else if (entity.category === 'duration_time') {
      const hourMatch = entity.text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)/i);
      const minMatch = entity.text.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minutes?)/i);
      if (hourMatch) {
        session_duration_minutes = Math.round(parseFloat(hourMatch[1]) * 60);
        provenance.session_duration_minutes = 'ner_standard';
      } else if (minMatch) {
        session_duration_minutes = Math.round(parseFloat(minMatch[1]));
        provenance.session_duration_minutes = 'ner_standard';
      }
    }
  }

  // 2. Fallback to frequency patterns like "4-day", "3 days a week"
  if (frequency_per_week === null) {
    const freqMatch = text.match(/\b([1-7])\s*[- ]?(?:day|days)(?:\s+(?:a|per)\s+week)?\b/i);
    if (freqMatch) {
      frequency_per_week = parseInt(freqMatch[1], 10);
      provenance.frequency_per_week = 'ner_standard';
    }
  }

  // 3. Fallback to duration patterns like "45 min", "30-minute", "1 hour"
  if (session_duration_minutes === null) {
    const minMatch = text.match(/\b(\d+(?:\.\d+)?)\s*[- ]?(?:min|mins|minute|minutes)\b/i);
    const hourMatch = text.match(/\b(\d+(?:\.\d+)?)\s*[- ]?(?:hour|hours|hr|hrs)\b/i);
    if (minMatch) {
      session_duration_minutes = Math.round(parseFloat(minMatch[1]));
      provenance.session_duration_minutes = 'ner_standard';
    } else if (hourMatch) {
      session_duration_minutes = Math.round(parseFloat(hourMatch[1]) * 60);
      provenance.session_duration_minutes = 'ner_standard';
    }
  }

  // 4. Fill from profile ONLY if not specified in text
  if (profile) {
    if (equipmentSet.size === 0 && profile.availableEquipment && profile.availableEquipment.length > 0) {
      profile.availableEquipment.forEach((eq: string) => equipmentSet.add(eq.toLowerCase()));
      provenance.equipment = 'user_profile';
    }
    if (frequency_per_week === null && profile.trainingDaysPerWeek) {
      frequency_per_week = profile.trainingDaysPerWeek;
      provenance.frequency_per_week = 'user_profile';
    }
    if (session_duration_minutes === null && profile.sessionDurationMinutes) {
      session_duration_minutes = profile.sessionDurationMinutes;
      provenance.session_duration_minutes = 'user_profile';
    }
    if (injurySet.size === 0 && profile.injuriesOrLimitations) {
      injurySet.add(profile.injuriesOrLimitations.toLowerCase());
      provenance.injuries_or_restrictions = 'user_profile';
    }
    if (dietSet.size === 0 && profile.dietaryPreferences && profile.dietaryPreferences.length > 0) {
      profile.dietaryPreferences.forEach((d: string) => dietSet.add(d.toLowerCase()));
      provenance.dietary_preferences = 'user_profile';
    }
  }

  const isSafetyFlagged =
    intentPrediction.intent === 'injury_or_safety' ||
    injurySet.size > 0 ||
    /\b(chest pain|heart|faint|dizzy|shortness of breath|swelling|severe pain|sharp pain|pop|torn)\b/i.test(text);

  return {
    intent: intentPrediction.intent,
    confidence: intentPrediction.confidence,
    equipment: Array.from(equipmentSet),
    target_muscles: Array.from(muscleSet),
    exercises: Array.from(exerciseSet),
    frequency_per_week,
    session_duration_minutes,
    weight_quantity,
    weight_unit,
    injuries_or_restrictions: Array.from(injurySet),
    dietary_preferences: Array.from(dietSet),
    is_safety_flagged: isSafetyFlagged,
    provenance,
  };
}
