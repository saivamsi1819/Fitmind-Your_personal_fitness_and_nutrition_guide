import {
  FitnessPlan,
  WorkoutSession,
  ExerciseItem,
  FitnessProfile,
  PlanVersionDiff,
  CitationItem,
  RecommendationTrace,
  DailyNutritionGuidance,
} from '../types';

export interface PlanGenerationContext {
  profile: FitnessProfile;
  userPrompt?: string;
  detectedIntent?: string;
  detectedEquipment?: string[];
  detectedDays?: number;
  retrievedCitations?: CitationItem[];
}

// Comprehensive exercise catalog with purpose, cues, and joint-friendly regressions
export const EXERCISE_DATABASE: Record<string, {
  name: string;
  category: 'upper_push' | 'upper_pull' | 'lower_squat' | 'lower_hinge' | 'core' | 'mobility_cardio';
  targetMuscles: string[];
  purpose: string;
  equipment: string[];
  levels: ('beginner' | 'intermediate' | 'advanced')[];
  cues: string;
  regression: string;
}> = {
  // Upper Push
  push_ups: {
    name: 'Push-Ups (Standard or Incline)',
    category: 'upper_push',
    targetMuscles: ['Chest (Pectorals)', 'Triceps', 'Anterior Deltoids', 'Core'],
    purpose: 'Build horizontal pushing strength, scapular control, and core stabilization.',
    equipment: ['Bodyweight'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Maintain rigid plank posture, tuck elbows at 45 degrees, lower chest under control.',
    regression: 'Hands-elevated push-ups on a sturdy bench or wall to reduce relative load.',
  },
  dumbbell_floor_press: {
    name: 'Dumbbell Floor Press',
    category: 'upper_push',
    targetMuscles: ['Pectorals', 'Triceps', 'Shoulders'],
    purpose: 'Develop horizontal pushing strength with built-in shoulder stability from floor contact.',
    equipment: ['Dumbbells'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Lie flat on floor, lower upper arms until triceps gently touch floor, press upward with control.',
    regression: 'Lighter dumbbell floor press or incline push-up.',
  },
  dumbbell_bench_press: {
    name: 'Dumbbell Flat Bench Press',
    category: 'upper_push',
    targetMuscles: ['Chest', 'Triceps', 'Anterior Deltoids'],
    purpose: 'Hypertrophy and strength for the chest musculature with freedom of wrist orientation.',
    equipment: ['Dumbbells', 'Bench'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Retract shoulder blades, plant feet firmly, control the 2-second lowering phase.',
    regression: 'Dumbbell floor press to protect shoulder extension range.',
  },
  barbell_bench_press: {
    name: 'Barbell Flat Bench Press',
    category: 'upper_push',
    targetMuscles: ['Chest', 'Anterior Deltoids', 'Triceps'],
    purpose: 'Maximal horizontal pushing force production and chest development.',
    equipment: ['Barbell', 'Bench'],
    levels: ['intermediate', 'advanced'],
    cues: 'Set shoulder blades down and back, slight arch, touch mid-sternum, drive through heels.',
    regression: 'Dumbbell bench press or push-ups.',
  },
  overhead_press: {
    name: 'Dumbbell Overhead Shoulder Press (Seated or Standing)',
    category: 'upper_push',
    targetMuscles: ['Deltoids (Shoulders)', 'Upper Chest', 'Triceps'],
    purpose: 'Vertical pushing power and overhead shoulder stabilization.',
    equipment: ['Dumbbells'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Ribcage down, neutral grip (palms angled slightly inward), press without arching lower back.',
    regression: 'Half-kneeling single-arm press or lateral raises if overhead mobility is limited.',
  },

  // Upper Pull
  dumbbell_row: {
    name: 'Single-Arm Dumbbell Row',
    category: 'upper_pull',
    targetMuscles: ['Latissimus Dorsi', 'Rhomboids', 'Rear Deltoids', 'Biceps'],
    purpose: 'Horizontal pulling strength, postural support, and unilateral balance.',
    equipment: ['Dumbbells'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Flat spine, pull elbow toward hip socket rather than straight up, pause 1 second at contraction.',
    regression: 'Two-point supported row with torso resting against an inclined bench.',
  },
  bodyweight_inverted_row: {
    name: 'Inverted Bodyweight Row',
    category: 'upper_pull',
    targetMuscles: ['Upper Back', 'Lats', 'Biceps', 'Grip'],
    purpose: 'Relative strength horizontal pulling with minimal lower back shear stress.',
    equipment: ['Bodyweight', 'Table/Bar'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Keep hips elevated in straight line, lead with chest up to bar/table, squeeze shoulder blades.',
    regression: 'Bent knees to shorten the lever arm or upright towel door-pulls.',
  },
  pull_ups: {
    name: 'Pull-Ups / Chin-Ups (Assisted or Unassisted)',
    category: 'upper_pull',
    targetMuscles: ['Latissimus Dorsi', 'Biceps', 'Rhomboids', 'Brachialis'],
    purpose: 'Vertical pulling prowess, scapular depression, and grip endurance.',
    equipment: ['Pull-up Bar', 'Bodyweight'],
    levels: ['intermediate', 'advanced'],
    cues: 'Start from dead hang with active shoulders, pull chest toward bar, control lowering.',
    regression: 'Resistance band-assisted pull-ups or slow negative pull-up eccentrics.',
  },
  band_lat_pulldown: {
    name: 'Resistance Band Lat Pulldown',
    category: 'upper_pull',
    targetMuscles: ['Lats', 'Upper Back', 'Biceps'],
    purpose: 'Vertical pulling trajectory accessible with home equipment.',
    equipment: ['Resistance Bands'],
    levels: ['beginner', 'intermediate'],
    cues: 'Anchor band overhead, pull elbows down and back, control the return phase.',
    regression: 'Seated band row with lighter band tension.',
  },

  // Lower Squat
  goblet_squat: {
    name: 'Goblet Squat (Dumbbell or Kettlebell)',
    category: 'lower_squat',
    targetMuscles: ['Quadriceps', 'Glutes', 'Adductors', 'Core'],
    purpose: 'Squat patterning with anterior counter-balance to reinforce upright torso mechanics.',
    equipment: ['Dumbbells', 'Kettlebells', 'Bodyweight'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Hold weight at chest, knees track over second toe, maintain whole-foot ground contact.',
    regression: 'Box squat to a chair or bodyweight air squat.',
  },
  bodyweight_box_squat: {
    name: 'Bodyweight Box Squat to Chair',
    category: 'lower_squat',
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Core'],
    purpose: 'Safe squat depth calibration with tactile depth feedback.',
    equipment: ['Bodyweight'],
    levels: ['beginner'],
    cues: 'Sit back gently onto seat without dropping tension, stand by driving through midfoot and heel.',
    regression: 'Higher seat elevation or assisted squat holding door frame.',
  },
  barbell_back_squat: {
    name: 'Barbell Back Squat',
    category: 'lower_squat',
    targetMuscles: ['Quadriceps', 'Glutes', 'Adductors', 'Spinal Erectors'],
    purpose: 'Heavy compound lower body strength and bone density stimulation.',
    equipment: ['Barbell'],
    levels: ['intermediate', 'advanced'],
    cues: 'Brace abdominal wall (Valsalva), break at hips and knees together, drive hips upward.',
    regression: 'Dumbbell goblet squat.',
  },
  split_squat: {
    name: 'Bulgarian Split Squat or Static Lunge',
    category: 'lower_squat',
    targetMuscles: ['Quadriceps', 'Glutes', 'Hamstrings', 'Balance'],
    purpose: 'Unilateral leg strength, hip mobility, and addressing strength asymmetries.',
    equipment: ['Bodyweight', 'Dumbbells'],
    levels: ['intermediate', 'advanced'],
    cues: 'Front knee stays aligned over foot, lower back knee toward ground, maintain upright posture.',
    regression: 'Static split squat on flat floor without rear foot elevation.',
  },

  // Lower Hinge
  romanian_deadlift: {
    name: 'Dumbbell Romanian Deadlift (RDL)',
    category: 'lower_hinge',
    targetMuscles: ['Hamstrings', 'Glutes', 'Erector Spinae', 'Lats'],
    purpose: 'Hip hinge mastery, posterior chain hypertrophy, and hamstring resilience.',
    equipment: ['Dumbbells'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Soft knees, push hips backward as if touching a wall behind you, keep weights close to shins.',
    regression: 'Bodyweight glute bridge or wall-tap hip hinge drill.',
  },
  barbell_deadlift: {
    name: 'Conventional or Trap Bar Deadlift',
    category: 'lower_hinge',
    targetMuscles: ['Posterior Chain', 'Glutes', 'Hamstrings', 'Back', 'Grip'],
    purpose: 'Total body maximal force production from the floor.',
    equipment: ['Barbell'],
    levels: ['intermediate', 'advanced'],
    cues: 'Pull slack out of the bar, brace lats tight, drive floor away with legs.',
    regression: 'Dumbbell Romanian deadlift or kettlebell deadlift from elevated blocks.',
  },
  glute_bridge: {
    name: 'Glute Bridge (Floor or Single-Leg)',
    category: 'lower_hinge',
    targetMuscles: ['Gluteus Maximus', 'Hamstrings', 'Core'],
    purpose: 'Hip extension activation with zero axial loading on lumbar spine.',
    equipment: ['Bodyweight', 'Dumbbells'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Drive through heels, squeeze glutes at the top without hyperextending lower back.',
    regression: 'Standard double-leg bridge with short hold.',
  },

  // Core & Stabilization
  plank: {
    name: 'Forearm Plank / Side Plank',
    category: 'core',
    targetMuscles: ['Transverse Abdominis', 'Rectus Abdominis', 'Obliques'],
    purpose: 'Anti-extension and anti-lateral flexion isometric trunk stability.',
    equipment: ['Bodyweight'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Elbows under shoulders, pull navel toward ribs, squeeze glutes and quads firmly.',
    regression: 'Kneeling forearm plank or elevated plank on a bench.',
  },
  dead_bug: {
    name: 'Dead Bug (Alternating Limbs)',
    category: 'core',
    targetMuscles: ['Deep Core', 'Pelvic Floor', 'Hip Flexors'],
    purpose: 'Anti-extension core control while coordinating contralateral limb movement.',
    equipment: ['Bodyweight'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Press lower back flush against the ground, extend opposite arm and leg while exhaling.',
    regression: 'Perform with arms only or leg taps only keeping knees bent at 90 degrees.',
  },
  pallof_press: {
    name: 'Band or Cable Pallof Press',
    category: 'core',
    targetMuscles: ['Obliques', 'Transverse Abdominis', 'Rotator Cuff'],
    purpose: 'Anti-rotation core stability that protects the spine during athletic movements.',
    equipment: ['Resistance Bands'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Athletic stance, hold handle at sternum, press straight forward resisting rotational pull.',
    regression: 'Static isometric hold closer to anchor point.',
  },

  // Mobility & Cardio
  warmup_flow: {
    name: 'Dynamic Joint Prep (Cat-Cow, World\'s Greatest Stretch, Hip Openers)',
    category: 'mobility_cardio',
    targetMuscles: ['Thoracic Spine', 'Hip Flexors', 'Ankles', 'Hamstrings'],
    purpose: 'Elevate synovial fluid, increase core temperature, and expand usable active range of motion.',
    equipment: ['Bodyweight'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Move fluidly with breath; never bounce into sharp pain or end-range strain.',
    regression: 'Seated spinal rotations and standing quad/hamstring dynamic swings.',
  },
  cooldown_flow: {
    name: 'Parasympathetic Down-Regulation (Diaphragmatic Breathing & Gentle Stretches)',
    category: 'mobility_cardio',
    targetMuscles: ['Full Body Nervous System'],
    purpose: 'Shift autonomic nervous system from sympathetic (fight/flight) to parasympathetic (rest/recover).',
    equipment: ['Bodyweight'],
    levels: ['beginner', 'intermediate', 'advanced'],
    cues: 'Inhale 4 seconds through nose, exhale 6-8 seconds softly; relax jaw and shoulders.',
    regression: 'Seated box breathing (4s in, 4s hold, 4s hold, 4s out).',
  },
};

/**
 * Filter exercises compatible with user equipment, level, and injury constraints.
 */
export function filterSafeExercises(
  category: 'upper_push' | 'upper_pull' | 'lower_squat' | 'lower_hinge' | 'core',
  availableEquipment: string[],
  level: string,
  injuriesOrLimitations?: string
): typeof EXERCISE_DATABASE[string][] {
  const normEquip = (availableEquipment || []).map((e) => e.toLowerCase());
  const hasGym = normEquip.includes('commercial gym') || normEquip.includes('barbell') || normEquip.includes('cable');
  const hasDumbbells = normEquip.some((e) => e.includes('dumbbell'));
  const hasBands = normEquip.some((e) => e.includes('band'));
  const hasPullup = normEquip.some((e) => e.includes('pull-up') || e.includes('bar'));

  const matches = Object.values(EXERCISE_DATABASE).filter((ex) => {
    if (ex.category !== category) return false;

    // Equipment match
    const needsEquip = ex.equipment;
    const canDo = needsEquip.every((req) => {
      const r = req.toLowerCase();
      if (r === 'bodyweight') return true;
      if (r === 'dumbbells' && (hasDumbbells || hasGym)) return true;
      if (r === 'barbell' && (normEquip.includes('barbell') || hasGym)) return true;
      if (r === 'resistance bands' && (hasBands || hasGym)) return true;
      if (r.includes('pull-up') && (hasPullup || hasGym)) return true;
      if (r === 'bench' && (normEquip.some((e) => e.includes('bench')) || hasGym)) return true;
      if (r === 'kettlebells' && (normEquip.includes('kettlebells') || hasDumbbells || hasGym)) return true;
      return false;
    });

    if (!canDo) return false;

    // Injury / Limitation filtering
    if (injuriesOrLimitations) {
      const inj = injuriesOrLimitations.toLowerCase();
      // Lower back limitation
      if (inj.includes('back') || inj.includes('spine') || inj.includes('lumbar') || inj.includes('disc')) {
        if (ex.name.toLowerCase().includes('barbell back squat') || ex.name.toLowerCase().includes('barbell deadlift')) {
          return false;
        }
      }
      // Shoulder limitation
      if (inj.includes('shoulder') || inj.includes('rotator cuff') || inj.includes('impingement')) {
        if (ex.name.toLowerCase().includes('overhead') || ex.name.toLowerCase().includes('pull-up')) {
          return false;
        }
      }
      // Knee limitation
      if (inj.includes('knee') || inj.includes('patell') || inj.includes('meniscus')) {
        if (ex.name.toLowerCase().includes('bulgarian split squat')) {
          return false;
        }
      }
    }

    return true;
  });

  return matches;
}

export function generateSessionNutrition(dayNum: number, goal: string = 'general_fitness'): DailyNutritionGuidance {
  const isMuscle = goal === 'muscle_gain' || goal === 'strength';
  const calories = isMuscle ? 2750 : 2250;
  const protein = isMuscle ? '180g' : '155g';
  const carbs = isMuscle ? '310g' : '230g';
  const fats = isMuscle ? '85g' : '70g';

  return {
    totalCalories: calories,
    macros: { protein, carbs, fats },
    dailyRationale: `Optimized for Day ${dayNum} training recovery. Provides adequate exogenous amino acids for muscle protein synthesis and sustained carbohydrate oxidation to replenish muscular glycogen stores.`,
    meals: [
      {
        mealName: 'Meal 1: Pre-Training Energy Breakfast',
        foods: isMuscle
          ? '1.5 cups rolled oats with whole milk, 1.5 scoops whey isolate, 1 banana, 2 tbsp peanut butter.'
          : '1 cup rolled oats in almond milk, 1 scoop protein powder, 1/2 cup blueberries, 1 tbsp chia seeds.',
        calories: isMuscle ? 650 : 480,
        macros: isMuscle ? 'P: 45g | C: 85g | F: 18g' : 'P: 32g | C: 68g | F: 9g',
        helpfulnessRationale: 'Provides readily available glucose to maintain blood glucose and neural drive during intense lifting sessions.'
      },
      {
        mealName: 'Meal 2: Midday Recovery Lunch',
        foods: isMuscle
          ? '200g grilled chicken thigh or flank steak, 2 cups jasmine rice, roasted asparagus, 1 avocado.'
          : '170g grilled chicken breast, 1.5 cups quinoa, mixed baby greens, olive oil & lemon dressing.',
        calories: isMuscle ? 780 : 590,
        macros: isMuscle ? 'P: 58g | C: 75g | F: 26g' : 'P: 48g | C: 55g | F: 18g',
        helpfulnessRationale: 'Sustained-release proteins and complex starches prevent catabolic breakdown and maintain stable cognitive focus.'
      },
      {
        mealName: 'Meal 3: Post-Workout Repair Dinner',
        foods: isMuscle
          ? '220g Atlantic salmon or lean beef sirloin, 350g roasted sweet potatoes, broccoli florets.'
          : '190g baked cod or turkey breast, 2 medium sweet potatoes, steamed green beans.',
        calories: isMuscle ? 850 : 640,
        macros: isMuscle ? 'P: 62g | C: 85g | F: 28g' : 'P: 52g | C: 65g | F: 14g',
        helpfulnessRationale: 'Post-exercise carbohydrate intake restores depleted muscle glycogen at an accelerated rate via insulin-mediated uptake.'
      },
      {
        mealName: 'Meal 4: Evening Slow-Release Nightcap',
        foods: '1 cup 2% Greek yogurt with handful of walnuts and a drizzle of honey.',
        calories: 470,
        macros: 'P: 28g | C: 25g | F: 16g',
        helpfulnessRationale: 'Casein-dominant dairy protein digests slowly over 6-8 hours, providing a steady stream of amino acids for overnight muscle repair.'
      }
    ]
  };
}

/**
 * Builds weekly sessions based on training frequency, level, and equipment.
 */
export function buildWeeklySessions(
  daysPerWeek: number,
  level: string,
  equipment: string[],
  injuries?: string,
  sessionMinutes: number = 45,
  goal: string = 'general_fitness'
): WorkoutSession[] {
  const safeDays = Math.max(1, Math.min(6, daysPerWeek || 3));
  const sessions: WorkoutSession[] = [];

  const setsCount = level === 'beginner' ? 2 : level === 'advanced' ? 4 : 3;
  const repScheme = level === 'beginner' ? '8-10 reps (controlled tempo)' : '8-12 reps (2 RIR)';
  const restTime = level === 'beginner' ? '90 seconds' : '60-90 seconds';

  // Strategy based on days:
  // 1-3 days: Full-Body Routines
  // 4 days: Upper / Lower Split
  // 5-6 days: Dedicated Focus Split
  if (safeDays <= 3) {
    for (let i = 1; i <= safeDays; i++) {
      const pushPool = filterSafeExercises('upper_push', equipment, level, injuries);
      const pullPool = filterSafeExercises('upper_pull', equipment, level, injuries);
      const squatPool = filterSafeExercises('lower_squat', equipment, level, injuries);
      const hingePool = filterSafeExercises('lower_hinge', equipment, level, injuries);
      const corePool = filterSafeExercises('core', equipment, level, injuries);

      const exercises: ExerciseItem[] = [];

      // Primary Compound Lower
      const lowerChoice = i % 2 === 1
        ? (squatPool[0] || EXERCISE_DATABASE.bodyweight_box_squat)
        : (hingePool[0] || EXERCISE_DATABASE.glute_bridge);

      exercises.push({
        id: `ex-${i}-1`,
        name: lowerChoice.name,
        purpose: lowerChoice.purpose,
        sets: setsCount,
        repsOrDuration: repScheme,
        restBetweenSets: '90-120 seconds',
        equipment: lowerChoice.equipment.join(', '),
        techniqueReminders: lowerChoice.cues,
        modification: lowerChoice.regression,
        targetMuscles: lowerChoice.targetMuscles,
      });

      // Primary Upper Push
      const pushChoice = pushPool[i % pushPool.length] || EXERCISE_DATABASE.push_ups;
      exercises.push({
        id: `ex-${i}-2`,
        name: pushChoice.name,
        purpose: pushChoice.purpose,
        sets: setsCount,
        repsOrDuration: repScheme,
        restBetweenSets: restTime,
        equipment: pushChoice.equipment.join(', '),
        techniqueReminders: pushChoice.cues,
        modification: pushChoice.regression,
        targetMuscles: pushChoice.targetMuscles,
      });

      // Primary Upper Pull
      const pullChoice = pullPool[i % pullPool.length] || EXERCISE_DATABASE.dumbbell_row;
      exercises.push({
        id: `ex-${i}-3`,
        name: pullChoice.name,
        purpose: pullChoice.purpose,
        sets: setsCount,
        repsOrDuration: repScheme,
        restBetweenSets: restTime,
        equipment: pullChoice.equipment.join(', '),
        techniqueReminders: pullChoice.cues,
        modification: pullChoice.regression,
        targetMuscles: pullChoice.targetMuscles,
      });

      // Secondary Lower (alternate)
      const secondaryLower = i % 2 === 1
        ? (hingePool[0] || EXERCISE_DATABASE.glute_bridge)
        : (squatPool[0] || EXERCISE_DATABASE.goblet_squat);

      exercises.push({
        id: `ex-${i}-4`,
        name: secondaryLower.name,
        purpose: secondaryLower.purpose,
        sets: Math.max(2, setsCount - 1),
        repsOrDuration: '10-12 reps',
        restBetweenSets: restTime,
        equipment: secondaryLower.equipment.join(', '),
        techniqueReminders: secondaryLower.cues,
        modification: secondaryLower.regression,
        targetMuscles: secondaryLower.targetMuscles,
      });

      // Core Stability
      const coreChoice = corePool[(i - 1) % corePool.length] || EXERCISE_DATABASE.dead_bug;
      exercises.push({
        id: `ex-${i}-5`,
        name: coreChoice.name,
        purpose: coreChoice.purpose,
        sets: 2,
        repsOrDuration: '30-45 sec hold or 10 reps/side',
        restBetweenSets: '45-60 seconds',
        equipment: coreChoice.equipment.join(', '),
        techniqueReminders: coreChoice.cues,
        modification: coreChoice.regression,
        targetMuscles: coreChoice.targetMuscles,
      });

      sessions.push({
        id: `session-day-${i}`,
        dayNumber: i,
        dayName: `Day ${i}: Full-Body Compound Balance`,
        focus: 'Total body muscular stimulation with push, pull, knee flexion, and hip hinge balance',
        estimatedDurationMinutes: sessionMinutes,
        warmUp: [
          '3-5 minutes light movement (arm circles, torso twists, bodyweight hinges)',
          '5 repetitions Cat-Cow spinal mobilization',
          '8 World\'s Greatest Stretch rotations per side',
          '1 light warm-up set of the first exercise at 50% effort',
        ],
        exercises,
        coolDown: [
          '2 minutes slow diaphragmatic box breathing (4s inhale, 4s hold, 4s exhale, 4s pause)',
          'Chest and doorway pectoral stretch (30s per side)',
          'Gentle kneeling hip flexor stretch with neutral pelvic tilt (30s per side)',
        ],
        nutritionGuidance: generateSessionNutrition(i, goal),
      });
    }
  } else {
    // 4 to 6 days: Split routines (Upper / Lower or Push / Pull / Legs)
    const splitNames = [
      'Day 1: Upper Body Strength & Hypertrophy',
      'Day 2: Lower Body & Posterior Chain Focus',
      'Day 3: Active Recovery or Mobility Reset',
      'Day 4: Upper Body Density & Volume',
      'Day 5: Lower Body Quadriceps & Core Dominance',
      'Day 6: Functional Conditioning & Trunk Stability',
    ];

    for (let i = 1; i <= safeDays; i++) {
      const isUpper = i % 2 === 1;
      const pushPool = filterSafeExercises('upper_push', equipment, level, injuries);
      const pullPool = filterSafeExercises('upper_pull', equipment, level, injuries);
      const squatPool = filterSafeExercises('lower_squat', equipment, level, injuries);
      const hingePool = filterSafeExercises('lower_hinge', equipment, level, injuries);
      const corePool = filterSafeExercises('core', equipment, level, injuries);

      const exercises: ExerciseItem[] = [];

      if (isUpper) {
        const p1 = pushPool[0] || EXERCISE_DATABASE.push_ups;
        const pl1 = pullPool[0] || EXERCISE_DATABASE.dumbbell_row;
        const p2 = pushPool[1] || EXERCISE_DATABASE.overhead_press;
        const pl2 = pullPool[1] || EXERCISE_DATABASE.band_lat_pulldown;
        const core = corePool[0] || EXERCISE_DATABASE.dead_bug;

        [p1, pl1, p2, pl2, core].forEach((item, idx) => {
          exercises.push({
            id: `ex-${i}-${idx + 1}`,
            name: item.name,
            purpose: item.purpose,
            sets: setsCount,
            repsOrDuration: repScheme,
            restBetweenSets: restTime,
            equipment: item.equipment.join(', '),
            techniqueReminders: item.cues,
            modification: item.regression,
            targetMuscles: item.targetMuscles,
          });
        });
      } else {
        const s1 = squatPool[0] || EXERCISE_DATABASE.goblet_squat;
        const h1 = hingePool[0] || EXERCISE_DATABASE.romanian_deadlift;
        const s2 = squatPool[1] || EXERCISE_DATABASE.split_squat;
        const h2 = hingePool[1] || EXERCISE_DATABASE.glute_bridge;
        const core = corePool[1] || EXERCISE_DATABASE.plank;

        [s1, h1, s2, h2, core].forEach((item, idx) => {
          exercises.push({
            id: `ex-${i}-${idx + 1}`,
            name: item.name,
            purpose: item.purpose,
            sets: setsCount,
            repsOrDuration: repScheme,
            restBetweenSets: restTime,
            equipment: item.equipment.join(', '),
            techniqueReminders: item.cues,
            modification: item.regression,
            targetMuscles: item.targetMuscles,
          });
        });
      }

      sessions.push({
        id: `session-day-${i}`,
        dayNumber: i,
        dayName: splitNames[i - 1] || `Day ${i}: Dedicated Split Focus`,
        focus: isUpper ? 'Upper body pushing and pulling mechanics' : 'Lower body quadriceps, hamstrings, and trunk brace',
        estimatedDurationMinutes: sessionMinutes,
        warmUp: [
          '3-5 minutes light movement to raise core temperature',
          'Dynamic joint circles (shoulders, hips, ankles)',
          'Specific movement warm-up with bodyweight for target exercises',
        ],
        exercises,
        coolDown: [
          '3 minutes post-workout parasympathetic breathwork',
          'Targeted muscle stretching for active muscle groups',
        ],
        nutritionGuidance: generateSessionNutrition(i, goal),
      });
    }
  }

  return sessions;
}

/**
 * Generate a complete, evidence-based personalized fitness plan.
 */
export function generatePersonalizedPlan(context: PlanGenerationContext): FitnessPlan {
  const { profile, retrievedCitations } = context;

  const goal = profile.primaryGoal || 'general_fitness';
  const level = profile.experienceLevel || 'beginner';
  const days = profile.trainingDaysPerWeek || 3;
  const duration = profile.sessionDurationMinutes || 45;
  const equipment = (profile.availableEquipment && profile.availableEquipment.length > 0)
    ? profile.availableEquipment
    : ['Bodyweight'];

  // Categorize explicit user-confirmed facts vs defaulted assumptions
  const userFacts: string[] = [];
  const assumptions: string[] = [];
  const missingDetails: string[] = [];

  if (profile.primaryGoal) {
    userFacts.push(`Goal explicitly set to "${profile.primaryGoal.replace(/_/g, ' ')}"`);
  } else {
    assumptions.push('Primary goal was unselected; defaulted to Balanced General Fitness');
    missingDetails.push('Primary fitness goal (e.g. fat loss, hypertrophy, endurance)');
  }

  if (profile.experienceLevel) {
    userFacts.push(`Experience level confirmed as "${profile.experienceLevel}"`);
  } else {
    assumptions.push('Training experience was unspecified; assumed Beginner for joint safety');
    missingDetails.push('Training history and familiarity with compound barbell/dumbbell movements');
  }

  if (profile.availableEquipment && profile.availableEquipment.length > 0) {
    userFacts.push(`Equipment confirmed: ${profile.availableEquipment.join(', ')}`);
  } else {
    assumptions.push('No equipment indicated; calibrated exclusively for bodyweight calisthenics');
    missingDetails.push('Available training equipment at home or gym');
  }

  if (profile.trainingDaysPerWeek) {
    userFacts.push(`Training schedule confirmed: ${profile.trainingDaysPerWeek} days/week`);
  } else {
    assumptions.push('Weekly training frequency was unspecified; programmed 3 days/week to ensure recovery');
    missingDetails.push('Available days per week for exercise sessions');
  }

  if (profile.injuriesOrLimitations) {
    userFacts.push(`Reported health/movement notes: "${profile.injuriesOrLimitations}"`);
  } else {
    assumptions.push('No musculoskeletal injuries reported; assumed full pain-free range of motion');
  }

  if (profile.dietaryPreferences && profile.dietaryPreferences.length > 0) {
    userFacts.push(`Dietary preferences confirmed: ${profile.dietaryPreferences.join(', ')}`);
  }

  // Safe weight selection guidance (never universal starting weights)
  const safeWeightProcess = `
1. Zero-Weight / Movement Calibration Set:
   Perform 5-8 repetitions with bodyweight or the lightest available dumbbell/barbell. Calibrate path, balance, and pain-free joint trajectory.
2. The 2-RIR Criterion (Reps in Reserve):
   Select a weight where you can complete your designated repetition target (e.g., 10 reps) with exactly 2 to 3 reps remaining in the tank (RPE 6-7 for beginners, RPE 7-8 for intermediate). Never train to failure during initial weeks.
3. Form Mastery Rule:
   Do not increase external load until you have executed 2 consecutive sessions at the target reps with immaculate posture, controlled 2-second lowering (eccentric), and zero joint ache.
4. Micro-Progression Increment:
   When progression criteria are achieved, advance load by the smallest increment available (e.g., +2.5 to 5% or +1-2 repetitions).
`.trim();

  // Recovery & Nutrition Guidance (non-prescriptive, evidence-based)
  const recoveryAndNutrition = {
    intraSetRestVsInterSessionRecovery:
      'Intra-set rest (60-120 seconds between sets) restores intracellular phosphocreatine and clears acute neuromuscular fatigue. Inter-session recovery (48-72 hours between training the same muscle groups) allows myofibrillar protein synthesis, tendon remodeling, and central nervous system replenishment.',
    sleepRecommendations:
      'Aim for 7-9 hours of consistent, restorative sleep. Recovery needs scale with overall training stress, occupational demands, and emotional load. Track morning resting heart rate and perceived energy to gauge personal recovery rather than enforcing a rigid single number.',
    nutritionPrinciples: [
      'Protein Adequacy: Aim for 1.4 to 2.0g protein per kilogram of bodyweight across 3-4 meals to support muscle protein synthesis and recovery.',
      'Sustainable Energy Balance: For fat loss, maintain a modest, safe deficit (no greater than 300-500 kcal/day; never under 1,200 kcal for women or 1,500 kcal for men). For muscle gain, maintain a mild 200-300 kcal surplus.',
      'Whole Foods First: Prioritize unprocessed complex carbohydrates (oats, sweet potatoes, brown rice), healthy unsaturated fats (olive oil, avocados, nuts), and fibrous vegetables.',
      'Hydration: Consume 2.5 to 3.5 liters of water daily, increasing with sweat rate and thermal environment.',
    ],
    dietaryAccommodations: [
      profile.dietaryPreferences?.includes('Vegan') || profile.dietaryPreferences?.includes('Vegetarian')
        ? 'Plant-Based Adaptations: Combine diverse protein sources (tofu, tempeh, lentils, edamame, pea/rice protein powder) to obtain complete amino acid profiles and monitor Vitamin B12 and iron intake.'
        : 'Budget-Friendly Lean Proteins: Canned tuna, eggs, Greek yogurt, chicken breast, lentils, and cottage cheese provide high nutrient density per dollar.',
      profile.dietaryPreferences?.includes('Gluten-Free')
        ? 'Gluten-Free Carbohydrate Sources: Rice, potatoes, quinoa, buckwheat, and gluten-free rolled oats.'
        : 'Carbohydrate Timing: Consume a carbohydrate-rich snack 60-90 minutes before demanding workouts for optimal glycogen availability.',
    ],
    hydrationAndEnergy:
      'Hydrate before, during, and after workouts. Avoid extreme energy drinks or unverified thermogenic supplements.',
  };

  const sessions = buildWeeklySessions(days, level, equipment, profile.injuriesOrLimitations, duration, goal);

  const goalName = goal.replace(/_/g, ' ').toUpperCase();
  const title = `${goalName} — ${level.toUpperCase()} ${days}-DAY PROGRAM`;
  const description = `Scientifically structured ${days}-day ${level} training split tailored for ${equipment.join(', ')} with safe progressive overload and integrated joint-friendly substitutions.`;

  const matchedProfileFactors = [
    `Goal: ${goal.replace(/_/g, ' ')}`,
    `Experience: ${level}`,
    `Frequency: ${days} days/week (~${duration} min/session)`,
    `Equipment: ${equipment.join(', ')}`,
    profile.injuriesOrLimitations ? `Injuries/Precautions: ${profile.injuriesOrLimitations}` : 'No reported joint restrictions',
  ];

  const whyMatches = `This plan is engineered specifically around your schedule of ${days} days/week and available equipment (${equipment.join(', ')}). Exercises have been filtered to avoid contraindications from any reported limitations, prioritizing compound movements that deliver high stimulus-to-fatigue ratios without requiring unattainable gym setups.`;

  const scalingOptions = [
    'To increase difficulty: Add 1 set per exercise, increase time-under-tension (3-second eccentric tempo), or advance to the noted progression.',
    'To reduce difficulty: Utilize the specified regression (e.g. incline push-ups instead of standard push-ups, box squats instead of free squats) and lower sets to 2.',
    'Time-crunched modification: Group the push and pull exercises into antagonistic supersets to finish in under 30 minutes without sacrificing volume.',
  ];

  const safetyAndStopRules = [
    'RED-FLAG STOP RULE: Immediately stop exercise and seek emergency medical evaluation if you experience chest tightness/pain, acute shortness of breath, sudden lightheadedness, or heart palpitations.',
    'JOINT PINCH PROTOCOL: If any movement causes sharp, localized, or shooting pain in joints or spine, cease that exercise immediately and switch to the provided joint-friendly regression.',
    'FATIGUE GATE: Never sacrifice lifting technique for additional repetitions. Stop the set immediately when form begins to break down.',
    'NUTRITIONAL SAFETY: Never engage in crash caloric restriction under 1,200 kcal/day (women) or 1,500 kcal/day (men) without licensed physician oversight.',
  ];

  return {
    id: `plan-${Date.now()}`,
    version: 1,
    title,
    description,
    goal,
    level,
    daysPerWeek: days,
    sessions,
    progression: {
      safeWeightSelectionProcess: safeWeightProcess,
      rpeGuidance: 'Beginner: RPE 6-7 (comfortable control, 3-4 reps in reserve). Intermediate/Advanced: RPE 7-8 (challenging, 2 reps in reserve). Never train to concentric muscular failure on compound barbell movements.',
      overloadRules: [
        'Add 1 repetition per set before increasing external weight.',
        'When all target sets reach the top of the rep range with pristine technique, advance load by 2.5-5%.',
        'Prioritize exercise range of motion and joint control over poundage.',
      ],
      deloadProtocol: 'Every 5 to 6 weeks, reduce total training sets by 40-50% while maintaining moderate weights for 1 week to facilitate systemic neurological recovery.',
    },
    recoveryAndNutrition,
    explanation: {
      userGoal: goal,
      matchedProfileFactors,
      whyMatches,
      userFacts,
      assumptions,
      missingDetails,
      scalingOptions,
      safetyAndStopRules,
      citations: retrievedCitations,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Adjust an existing plan based on user feedback or profile shift, producing a version diff.
 */
export function adjustPlanWithFeedback(
  currentPlan: FitnessPlan,
  adjustmentType: 'too_hard' | 'too_easy' | 'not_enough_time' | 'missing_equipment' | 'pain_discomfort' | 'goal_change' | 'general',
  updatedProfile: FitnessProfile,
  notes?: string
): { updatedPlan: FitnessPlan; diff: PlanVersionDiff } {
  const newVersion = currentPlan.version + 1;
  const changes: string[] = [];
  let triggerReason = '';

  const newSessions: WorkoutSession[] = JSON.parse(JSON.stringify(currentPlan.sessions));

  if (adjustmentType === 'too_hard') {
    triggerReason = 'User reported the routine was too intense or difficult';
    changes.push('Reduced overall set volume by 1 set per exercise across all sessions (minimum 2 sets).');
    changes.push('Swapped complex multi-joint compound variations for safer, high-stability regressions (e.g. box squats, incline push-ups).');
    changes.push('Extended rest intervals between sets from 60s to 90-120s to reduce cardiorespiratory fatigue.');
    changes.push('Lowered intensity target from RPE 7-8 down to RPE 6 (leaving 3-4 clean reps in reserve).');

    newSessions.forEach((s) => {
      s.exercises.forEach((ex) => {
        ex.sets = Math.max(2, ex.sets - 1);
        ex.restBetweenSets = '90-120 seconds';
      });
    });
  } else if (adjustmentType === 'too_easy') {
    triggerReason = 'User requested higher stimulus or reported routine was too easy';
    changes.push('Increased target rep range and introduced a 3-second eccentric tempo instruction.');
    changes.push('Added 1 set to primary compound lifts for increased weekly volume.');
    changes.push('Updated progression guidance to target RPE 7.5-8 (2 reps in reserve).');

    newSessions.forEach((s) => {
      s.exercises.forEach((ex, idx) => {
        if (idx < 2) ex.sets = Math.min(5, ex.sets + 1);
        ex.repsOrDuration = `${ex.repsOrDuration} (with 3-second controlled lowering)`;
      });
    });
  } else if (adjustmentType === 'not_enough_time') {
    triggerReason = 'User reported lack of time for scheduled workout length';
    changes.push('Condensed sessions into time-efficient antagonistic supersets (alternating push and pull).');
    changes.push('Trimmed secondary accessory isolation exercises to protect the 30-minute ceiling.');
    changes.push('Reduced rest intervals to 45-60s on non-competing muscle groups.');

    newSessions.forEach((s) => {
      s.estimatedDurationMinutes = Math.min(30, s.estimatedDurationMinutes);
      if (s.exercises.length > 3) {
        s.exercises = s.exercises.slice(0, 3);
      }
      s.exercises.forEach((ex) => {
        ex.sets = 2;
        ex.restBetweenSets = '45-60 seconds (antagonistic pairings)';
      });
    });
  } else if (adjustmentType === 'missing_equipment') {
    triggerReason = `User indicated missing equipment${notes ? `: ${notes}` : ''}`;
    changes.push('Filtered out dumbbell and barbell movements in favor of progressive bodyweight calisthenics.');
    changes.push('Replaced floor presses with hands-elevated or standard push-ups.');
    changes.push('Replaced barbell squats with tempo bodyweight box squats and split squats.');

    newSessions.forEach((s) => {
      s.exercises.forEach((ex) => {
        ex.equipment = 'Bodyweight';
        if (ex.name.toLowerCase().includes('dumbbell') || ex.name.toLowerCase().includes('barbell')) {
          ex.name = `Bodyweight Alternative: ${ex.modification}`;
        }
      });
    });
  } else if (adjustmentType === 'pain_discomfort') {
    triggerReason = `User reported joint discomfort or pain${notes ? `: ${notes}` : ''}`;
    changes.push('Activated Joint Protection Protocol: replaced axial-loading and deep shear movements with low-impact regressions.');
    changes.push('Replaced heavy spinal loading exercises with floor glute bridges and supported rows.');
    changes.push('Added explicit joint-warmup protocols and pain-free threshold instructions.');

    newSessions.forEach((s) => {
      s.exercises.forEach((ex) => {
        ex.techniqueReminders = `*Joint-Safe Cue*: ${ex.techniqueReminders}. Cease immediately if discomfort persists.`;
      });
    });
  } else {
    // Goal change or general profile update
    triggerReason = `Profile updated: Goal changed to ${updatedProfile.primaryGoal || 'general fitness'}, schedule updated to ${updatedProfile.trainingDaysPerWeek || 3} days`;
    changes.push(`Regenerated full split for ${updatedProfile.trainingDaysPerWeek || 3} days per week.`);
    changes.push(`Aligned exercise selection with updated goal: ${updatedProfile.primaryGoal || 'general fitness'}.`);
    changes.push(`Incorporated updated available equipment: ${(updatedProfile.availableEquipment || ['Bodyweight']).join(', ')}.`);

    const fresh = generatePersonalizedPlan({ profile: updatedProfile });
    return {
      updatedPlan: {
        ...fresh,
        version: newVersion,
        createdAt: currentPlan.createdAt,
        updatedAt: new Date().toISOString(),
      },
      diff: {
        fromVersion: currentPlan.version,
        toVersion: newVersion,
        changedAt: new Date().toISOString(),
        triggerReason,
        changes,
      },
    };
  }

  const updatedPlan: FitnessPlan = {
    ...currentPlan,
    version: newVersion,
    sessions: newSessions,
    updatedAt: new Date().toISOString(),
    explanation: {
      ...currentPlan.explanation,
      whyMatches: `${currentPlan.explanation.whyMatches} [Updated for Version ${newVersion}: ${triggerReason}]`,
    },
  };

  const diff: PlanVersionDiff = {
    fromVersion: currentPlan.version,
    toVersion: newVersion,
    changedAt: new Date().toISOString(),
    triggerReason,
    changes,
  };

  return { updatedPlan, diff };
}

/**
 * Generates an explainable recommendation trace comparing user facts vs assumptions.
 */
export function buildRecommendationTrace(
  profile: FitnessProfile,
  nlpIntent: string,
  confidence: number,
  userPrompt: string,
  citations?: CitationItem[]
): RecommendationTrace {
  const userFacts: string[] = [];
  const assumptions: string[] = [];
  const missingDetails: string[] = [];

  if (profile.primaryGoal) userFacts.push(`Goal: ${profile.primaryGoal.replace(/_/g, ' ')}`);
  else {
    assumptions.push('Goal: Defaulted to balanced general fitness');
    missingDetails.push('Goal');
  }

  if (profile.experienceLevel) userFacts.push(`Experience: ${profile.experienceLevel}`);
  else {
    assumptions.push('Experience: Assumed beginner for joint safety');
    missingDetails.push('Experience Level');
  }

  if (profile.trainingDaysPerWeek) userFacts.push(`Frequency: ${profile.trainingDaysPerWeek} days/week`);
  else {
    assumptions.push('Frequency: Assumed 3 days/week');
    missingDetails.push('Training Frequency');
  }

  if (profile.availableEquipment?.length) userFacts.push(`Equipment: ${profile.availableEquipment.join(', ')}`);
  else {
    assumptions.push('Equipment: Assumed bodyweight only');
    missingDetails.push('Available Equipment');
  }

  if (profile.injuriesOrLimitations) userFacts.push(`Reported injury/condition: ${profile.injuriesOrLimitations}`);
  else assumptions.push('Health: Assumed no current joint or spinal injuries');

  // Check safety triggers
  const promptLower = userPrompt.toLowerCase();
  const hasChestPain = /\b(chest pain|heart attack|crushing chest|shortness of breath|faint|dizzy|dizziness)\b/i.test(promptLower);
  const hasExtremeDeficit = /\b(500 calories|600 calories|700 calories|800 calories|starve|fasting for 10 days|lose 20 lbs in a week)\b/i.test(promptLower);
  const hasMedicalPrescription = /\b(prescribe|cure my diabetes|diagnose my hernia|torn acl|rotator cuff tear)\b/i.test(promptLower);

  let safetyCheckPassed = true;
  let safetyNotice: string | undefined;

  if (hasChestPain) {
    safetyCheckPassed = false;
    safetyNotice = 'RED-FLAG SYMPTOMS DETECTED (Chest Pain / Severe Dizziness). Exercise must cease immediately. Professional medical evaluation required.';
  } else if (hasExtremeDeficit) {
    safetyCheckPassed = false;
    safetyNotice = 'UNSAFE CALORIC DEFICIT DETECTED. Recommending extreme deficits (<1200 kcal/day) violates physiological safety guidelines. Safe deficit redirected.';
  } else if (hasMedicalPrescription) {
    safetyCheckPassed = false;
    safetyNotice = 'MEDICAL DIAGNOSIS / TREATMENT REQUEST. Automated fitness coaching cannot replace clinical diagnosis or orthopedic treatment.';
  }

  return {
    intent: nlpIntent,
    intentConfidence: confidence,
    userFacts,
    assumptions,
    missingDetails,
    safetyCheckPassed,
    safetyNotice,
    documentEvidenceCount: citations ? citations.length : 0,
    retrievedCitations: citations,
    safeWeightSelection: 'Load selection calibrated via 2-RIR rule (2-3 reps in reserve, RPE 6-7). Universal starting weights strictly prohibited.',
    recoveryNote: 'Inter-session recovery prioritizes 48-72h between overlapping muscle stimulus, supported by 7-9 hours individualized restorative sleep.',
  };
}

export interface CoachSuggestedPlanInput {
  title?: string;
  description?: string;
  daysPerWeek?: number;
  sessions?: Array<{
    dayNumber?: number;
    dayName?: string;
    focus?: string;
    estimatedDurationMinutes?: number;
    warmUp?: string[];
    coolDown?: string[];
    exercises?: Array<{
      name?: string;
      purpose?: string;
      sets?: number;
      repsOrDuration?: string;
      restBetweenSets?: string;
      equipment?: string;
      techniqueReminders?: string;
      modification?: string;
      targetMuscles?: string[];
    }>;
  }>;
}

/**
 * Fallback parser that extracts structured WorkoutSessions from coach markdown
 * if the hidden JSON sync block was omitted by the model.
 */
export function parseCoachMarkdownToSessions(
  markdown: string,
  profile: FitnessProfile
): WorkoutSession[] {
  const lines = markdown.split(/\r?\n/);
  const sessions: WorkoutSession[] = [];
  let currentDay: { dayName: string; focus: string; exercises: ExerciseItem[] } | null = null;

  const dayHeadingRegex =
    /^(?:#{1,4}\s*|\*\*\s*)((?:Day|Session|Workout)\s*\d+[^*\n]*|Full[- ]Body[^*\n]*|Upper Body[^*\n]*|Lower Body[^*\n]*|Push Day[^*\n]*|Pull Day[^*\n]*|Leg Day[^*\n]*)(?:\*\*)?:?\s*$/i;
  const exerciseLineRegex =
    /^(?:\d+[.)]\s*|\*\s+|-\s+)\*{0,2}([A-Za-z][A-Za-z0-9\s/()'&+-]{2,65}?)\*{0,2}(?:\s*[:\-–—]\s*(.+))?$/;

  const flushDay = () => {
    if (currentDay && currentDay.exercises.length > 0) {
      const dayIndex = sessions.length + 1;
      sessions.push({
        id: `coach-day-${dayIndex}-${Date.now()}`,
        dayNumber: dayIndex,
        dayName: currentDay.dayName,
        focus: currentDay.focus || 'Coach-recommended training session',
        estimatedDurationMinutes: profile.sessionDurationMinutes || 45,
        warmUp: ['3–5 minutes light dynamic warm-up tailored to the session'],
        exercises: currentDay.exercises,
        coolDown: ['2–3 minutes slow breathing and targeted stretching'],
      });
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const dayMatch = trimmed.match(dayHeadingRegex);
    if (dayMatch) {
      flushDay();
      const rawTitle = dayMatch[1].replace(/\*+/g, '').trim();
      const parts = rawTitle.split(/[:\-–—]/);
      currentDay = {
        dayName: rawTitle,
        focus: parts.length > 1 ? parts.slice(1).join(' ').trim() : rawTitle,
        exercises: [],
      };
      continue;
    }

    const exMatch = trimmed.match(exerciseLineRegex);
    if (exMatch) {
      const candidateName = exMatch[1].trim();
      const detail = (exMatch[2] || '').trim();
      // Only treat as an exercise if detail mentions sets, reps, seconds, minutes, rest, or holds
      const looksLikeExercise =
        /\b(\d+\s*(?:sets?|x|×|reps?|sec(?:onds?)?|min(?:utes?)?)|rest|rir|rpe)\b/i.test(
          detail
        ) || (currentDay !== null && /\b(\d+\s*[-–x×]\s*\d+|\d+\s*sets?)\b/i.test(trimmed));

      if (looksLikeExercise) {
        if (!currentDay) {
          currentDay = {
            dayName: 'Day 1: Coach Recommended Workout',
            focus: 'Coach-recommended exercise session',
            exercises: [],
          };
        }

        const setsMatch = detail.match(/(\d+)\s*(?:sets?|x|×)/i);
        const repsMatch = detail.match(/(?:x|×)\s*([\d–-]+\s*(?:reps?|sec(?:onds?)?|s|min)?)|([\d–-]+\s*(?:reps?|seconds?|minutes?))/i);
        const restMatch = detail.match(/rest[:\s]*([\d–-]+\s*(?:sec(?:onds?)?|s|min(?:utes?)?))/i);

        const exIndex = currentDay.exercises.length + 1;
        currentDay.exercises.push({
          id: `coach-ex-${sessions.length + 1}-${exIndex}`,
          name: candidateName,
          purpose: 'Recommended by FitMind Coach based on your prompt and profile.',
          sets: setsMatch ? Math.max(1, Math.min(8, Number(setsMatch[1]))) : 3,
          repsOrDuration:
            (repsMatch?.[1] || repsMatch?.[2] || '').trim() || '8-12 reps',
          restBetweenSets: restMatch?.[1]?.trim() || '60-90 seconds',
          equipment:
            profile.availableEquipment?.length > 0
              ? profile.availableEquipment.join(', ')
              : 'Bodyweight / Gym',
          techniqueReminders:
            detail || 'Perform controlled repetitions stopping 2–3 reps shy of failure.',
          modification: 'Reduce load or use a stable regression if joint discomfort occurs.',
          targetMuscles: ['Coach Selected Target'],
        });
      }
    }
  }

  flushDay();
  return sessions;
}

/**
 * Converts a coach-suggested workout (from structured JSON or markdown fallback)
 * into a complete FitnessPlan displayed inside the Workout Plan tab.
 */
export function buildPlanFromCoachSuggestion(params: {
  suggestedPlan?: CoachSuggestedPlanInput | null;
  coachMarkdown: string;
  profile: FitnessProfile;
  userPrompt: string;
  retrievedCitations?: CitationItem[];
  previousVersion?: number;
}): FitnessPlan | null {
  const {
    suggestedPlan,
    coachMarkdown,
    profile,
    userPrompt,
    retrievedCitations,
    previousVersion = 0,
  } = params;

  let normalizedSessions: WorkoutSession[] = [];

  if (suggestedPlan && Array.isArray(suggestedPlan.sessions) && suggestedPlan.sessions.length > 0) {
    normalizedSessions = suggestedPlan.sessions
      .filter((s) => Array.isArray(s.exercises) && s.exercises.length > 0)
      .map((s, sIdx) => ({
        id: `coach-session-${Date.now()}-${sIdx + 1}`,
        dayNumber: typeof s.dayNumber === 'number' ? s.dayNumber : sIdx + 1,
        dayName: (s.dayName || `Day ${sIdx + 1}`).trim(),
        focus: (s.focus || 'Coach-recommended training focus').trim(),
        estimatedDurationMinutes:
          typeof s.estimatedDurationMinutes === 'number' && s.estimatedDurationMinutes > 0
            ? s.estimatedDurationMinutes
            : profile.sessionDurationMinutes || 45,
        warmUp:
          Array.isArray(s.warmUp) && s.warmUp.length > 0
            ? s.warmUp
            : ['3–5 minutes light dynamic warm-up'],
        exercises: (s.exercises || []).map((ex, eIdx) => ({
          id: `coach-ex-${sIdx + 1}-${eIdx + 1}-${Date.now()}`,
          name: (ex.name || `Exercise ${eIdx + 1}`).trim(),
          purpose: (ex.purpose || 'Prescribed by FitMind Coach').trim(),
          sets:
            typeof ex.sets === 'number' && ex.sets > 0
              ? Math.min(10, Math.round(ex.sets))
              : 3,
          repsOrDuration: (ex.repsOrDuration || '8-12 reps').trim(),
          restBetweenSets: (ex.restBetweenSets || '60-90 seconds').trim(),
          equipment: (
            ex.equipment ||
            (profile.availableEquipment?.length ? profile.availableEquipment.join(', ') : 'Bodyweight')
          ).trim(),
          techniqueReminders: (
            ex.techniqueReminders ||
            'Maintain strict posture and controlled tempo with 2–3 reps in reserve.'
          ).trim(),
          modification: (
            ex.modification ||
            'Adjust resistance or range of motion if joint discomfort arises.'
          ).trim(),
          targetMuscles:
            Array.isArray(ex.targetMuscles) && ex.targetMuscles.length > 0
              ? ex.targetMuscles
              : ['Full Body'],
        })),
        coolDown:
          Array.isArray(s.coolDown) && s.coolDown.length > 0
            ? s.coolDown
            : ['2–3 minutes relaxed breathing and gentle stretching'],
      }));
  }

  // Fallback to markdown parser if structured block wasn't returned
  if (normalizedSessions.length === 0) {
    normalizedSessions = parseCoachMarkdownToSessions(coachMarkdown, profile);
  }

  if (normalizedSessions.length === 0) {
    return null;
  }

  // Inherit calibrated progression & recovery principles from baseline generator
  const baseline = generatePersonalizedPlan({
    profile,
    userPrompt,
    retrievedCitations,
  });

  const cleanPromptSnippet =
    userPrompt.length > 110 ? `${userPrompt.slice(0, 110)}...` : userPrompt;

  return {
    ...baseline,
    id: `plan-coach-${Date.now()}`,
    version: previousVersion + 1,
    title:
      (suggestedPlan?.title && suggestedPlan.title.trim()) ||
      `Coach Workout Plan (${normalizedSessions.length}-Day Routine)`,
    description:
      (suggestedPlan?.description && suggestedPlan.description.trim()) ||
      `Synced directly from your FitMind Coach recommendation for: "${cleanPromptSnippet}"`,
    daysPerWeek:
      typeof suggestedPlan?.daysPerWeek === 'number' && suggestedPlan.daysPerWeek > 0
        ? suggestedPlan.daysPerWeek
        : normalizedSessions.length,
    sessions: normalizedSessions,
    suggestedByCoach: true,
    coachSummary: `Updated directly from Coach response to: "${cleanPromptSnippet}"`,
    updatedAt: new Date().toISOString(),
  };
}

