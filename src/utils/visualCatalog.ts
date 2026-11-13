export type VisualCategoryKind = 'equipment' | 'exercise';

export interface BaseVisualItem {
  id: string;
  kind: VisualCategoryKind;
  order: number;
  name: string;
  category: string;
  imagePath: string;
  description: string;
  aliases: string[];
}

export interface EquipmentVisualItem extends BaseVisualItem {
  kind: 'equipment';
  primaryUses: string[];
  setupAndSafetyCue: string;
}

export interface ExerciseVisualItem extends BaseVisualItem {
  kind: 'exercise';
  targetMuscles: string[];
  formCues: string[];
  commonMistakeToAvoid: string;
}

export type VisualCatalogItem = EquipmentVisualItem | ExerciseVisualItem;

export const EQUIPMENT_VISUALS: EquipmentVisualItem[] = [
  {
    id: 'yoga-mat',
    kind: 'equipment',
    order: 1,
    name: 'Yoga Mat',
    category: 'Floorwork & Mobility',
    imagePath: '/assets/aistudio/image_10bd64c4.png',
    description:
      'High-traction cushioned mat providing joint comfort, spinal support, and slip resistance for floor-based strength, core stabilization, and mobility sessions.',
    primaryUses: [
      'Forearm & side planks, dead bugs, and glute bridges',
      'Push-ups and warm-up / cool-down mobility flows',
      'Diaphragmatic breathing and post-session stretching',
    ],
    setupAndSafetyCue:
      'Place flat on a clean dry surface. Verify grip before plank or push-up sets to prevent wrist or foot slippage.',
    aliases: ['yoga mat', 'yoga mats', 'exercise mat', 'exercise mats', 'floor mat', 'training mat', 'mat', 'mats'],
  },
  {
    id: 'dumbbells',
    kind: 'equipment',
    order: 2,
    name: 'Dumbbells',
    category: 'Free Weights',
    imagePath: '/assets/aistudio/image_b6ac630c.png',
    description:
      'Versatile paired free weights enabling independent left-and-right limb loading, natural wrist orientation, and balanced strength progression.',
    primaryUses: [
      'Single-arm rows, floor/bench presses, and overhead shoulder presses',
      'Goblet squats, Romanian deadlifts (RDL), and split squats',
      'Addressing side-to-side strength asymmetries safely',
    ],
    setupAndSafetyCue:
      'Select a load that satisfies the 2-RIR rule (2–3 clean reps in reserve). Brace your core before lifting weights off the rack or floor.',
    aliases: ['dumbbells', 'dumbbell', 'db', 'dbs'],
  },
  {
    id: 'barbells-plates',
    kind: 'equipment',
    order: 3,
    name: 'Barbells & Plates',
    category: 'Compound Free Weights',
    imagePath: '/assets/aistudio/image_28f849f3.png',
    description:
      'Olympic or standard bar loaded with calibrated weight plates for bilateral compound strength movements and fine incremental progressive overload.',
    primaryUses: [
      'Barbell back squats and conventional or Romanian deadlifts',
      'Flat barbell bench presses and overhead presses',
      'Micro-loading progression (+2.5–5%) across mesocycles',
    ],
    setupAndSafetyCue:
      'Always secure plates evenly with collars on both sleeves and calibrate bar path with an empty bar warm-up set first.',
    aliases: [
      'barbells & plates',
      'barbell & plates',
      'barbell and plates',
      'barbells and plates',
      'barbells',
      'barbell',
      'weight plates',
      'bumper plates',
      'plates',
    ],
  },
  {
    id: 'resistance-bands',
    kind: 'equipment',
    order: 4,
    name: 'Resistance Bands',
    category: 'Variable Elastic Resistance',
    imagePath: '/assets/aistudio/image_55352e47.png',
    description:
      'Portable elastic bands delivering ascending accommodating tension through the range of motion with minimal joint shear stress.',
    primaryUses: [
      'Band lat pulldowns and seated rows',
      'Anti-rotation Pallof presses and band-assisted pull-ups',
      'Shoulder external rotation and warm-up activation drills',
    ],
    setupAndSafetyCue:
      'Inspect band rubber for nicks or tears before tensioning and double-check door or post anchors so the band cannot snap back.',
    aliases: [
      'resistance bands',
      'resistance band',
      'exercise bands',
      'exercise band',
      'loop bands',
      'loop band',
      'mini bands',
      'mini band',
      'bands',
      'band',
    ],
  },
  {
    id: 'kettlebell',
    kind: 'equipment',
    order: 5,
    name: 'Kettlebell',
    category: 'Ballistic & Offset Free Weight',
    imagePath: '/assets/aistudio/image_a627c0bb.png',
    description:
      'Cast-iron offset-center-of-mass weight with a wide handle suited for anterior-loaded squats, hip hinges, carries, and posterior-chain conditioning.',
    primaryUses: [
      'Kettlebell goblet squats with upright torso counterbalance',
      'Elevated kettlebell deadlifts and hip hinge drills',
      'Suitcase carries for anti-lateral core stability',
    ],
    setupAndSafetyCue:
      'Keep wrists neutral ("punch through the handle") and hike or lower with a flat neutral spine rather than rounding the lumbar region.',
    aliases: ['kettlebells', 'kettlebell', 'kb'],
  },
  {
    id: 'pull-up-bar',
    kind: 'equipment',
    order: 6,
    name: 'Pull-Up Bar',
    category: 'Vertical Pulling Rig',
    imagePath: '/assets/aistudio/image_6020f655.png',
    description:
      'Overhead horizontal bar station for vertical upper-body pulling, scapular depression training, grip strength, and dead-hang shoulder decompression.',
    primaryUses: [
      'Assisted and unassisted pull-ups / chin-ups',
      'Slow negative eccentric pull-up regressions',
      'Active dead hangs and hanging knee raises',
    ],
    setupAndSafetyCue:
      'Verify doorway or power-tower stability before weighting. Initiate every repetition by depressing your shoulder blades away from your ears.',
    aliases: [
      'pull-up bar',
      'pull up bar',
      'pullup bar',
      'chin-up bar',
      'chin up bar',
      'chinup bar',
    ],
  },
  {
    id: 'weight-bench',
    kind: 'equipment',
    order: 7,
    name: 'Weight Bench',
    category: 'Support & Pressing Station',
    imagePath: '/assets/aistudio/image_b19afe89.png',
    description:
      'Sturdy flat or adjustable bench providing thoracic support for pressing, unilateral rows, hands-elevated push-up regressions, and split-squat setups.',
    primaryUses: [
      'Dumbbell and barbell flat or incline bench presses',
      'Chest-supported or single-arm dumbbell rows',
      'Hands-elevated push-ups, box squats, and Bulgarian split squats',
    ],
    setupAndSafetyCue:
      'Confirm locking pins are fully seated before adjusting backrest angle and keep both feet planted firmly on the floor during presses.',
    aliases: [
      'weight bench',
      'weight benches',
      'workout bench',
      'flat bench',
      'incline bench',
      'adjustable bench',
      'benches',
      'bench',
    ],
  },
];

export const EXERCISE_VISUALS: ExerciseVisualItem[] = [
  // Lower Body (1–7)
  {
    id: 'goblet-squat',
    kind: 'exercise',
    order: 1,
    name: 'Goblet Squat (Dumbbell or Kettlebell)',
    category: 'Lower Body · Knee Dominant',
    imagePath: '/assets/aistudio/image_1a596965.png',
    description:
      'Front-loaded squat using a dumbbell or kettlebell held tight at the sternum, naturally counterbalancing the hips for upright torso alignment and deep knee flexion.',
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Adductors', 'Anterior Core'],
    formCues: [
      'Hold the weight close to your chest with elbows tucked down inside your knees.',
      'Track knees smoothly in line with your second toes while keeping whole feet planted.',
      'Lower until thighs reach parallel (or pain-free depth) without rounding the lower back.',
    ],
    commonMistakeToAvoid:
      'Avoid letting your heels peel off the floor or holding the weight far away from your torso.',
    aliases: ['goblet squats', 'goblet squat'],
  },
  {
    id: 'bodyweight-squat',
    kind: 'exercise',
    order: 2,
    name: 'Bodyweight Squat (or Chair/Air Squat)',
    category: 'Lower Body · Movement Foundation',
    imagePath: '/assets/aistudio/image_658921d9.png',
    description:
      'Zero-load fundamental squat pattern ideal for calibrating squat depth, ankle dorsiflexion, and symmetrical weight distribution before adding external load.',
    targetMuscles: ['Rectus Femoris', 'Vastus Lateralis', 'Vastus Medialis', 'Gluteus Maximus', 'Calves'],
    formCues: [
      'Extend arms forward as a counterbalance and set feet roughly shoulder-width apart.',
      'Initiate by unlocking hips and knees together, sitting smoothly between your heels.',
      'Drive evenly through the midfoot tripod (big toe, pinky toe, heel) to stand tall.',
    ],
    commonMistakeToAvoid:
      'Do not allow knees to cave inward (valgus collapse) at the bottom or during the ascent.',
    aliases: [
      'bodyweight box squats',
      'bodyweight box squat',
      'bodyweight squats',
      'bodyweight squat',
      'chair squats',
      'chair squat',
      'air squats',
      'air squat',
      'box squats',
      'box squat',
    ],
  },
  {
    id: 'barbell-back-squat',
    kind: 'exercise',
    order: 3,
    name: 'Barbell Back Squat',
    category: 'Lower Body · Heavy Compound',
    imagePath: '/assets/aistudio/image_57a8c0f5.png',
    description:
      'Primary axial-loaded lower-body strength movement placing a balanced barbell across the upper traps/posterior delts for maximal quadriceps, glute, and trunk force.',
    targetMuscles: ['Quadriceps', 'Glutes', 'Adductors', 'Spinal Erectors'],
    formCues: [
      'Retract shoulder blades to form a muscular shelf on upper traps; keep bar over midfoot.',
      'Inhale into your belly and brace 360 degrees around the trunk before descending.',
      'Maintain a consistent torso angle and drive hips and chest upward together.',
    ],
    commonMistakeToAvoid:
      'Avoid pitching forward onto your toes ("good-morning" squat) or squatting without safety pins set.',
    aliases: ['barbell back squats', 'barbell back squat', 'back squats', 'back squat'],
  },
  {
    id: 'bulgarian-split-squat',
    kind: 'exercise',
    order: 4,
    name: 'Bulgarian Split Squat',
    category: 'Lower Body · Unilateral',
    imagePath: '/assets/aistudio/image_1a2dba72.png',
    description:
      'Single-leg squat with the rear foot elevated on a flat bench, demanding unilateral hip stability, quadriceps hypertrophy, and side-to-side strength balance.',
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Hamstrings', 'Hip Stabilizers'],
    formCues: [
      'Place laces of rear foot lightly on the bench; take ~2–3 feet forward stance with working leg.',
      'Lower your back knee straight down and slightly back while keeping front heel grounded.',
      'Keep hips square to the front and drive upward through the front midfoot and glute.',
    ],
    commonMistakeToAvoid:
      'Avoid pushing excessively off the elevated back foot or letting the front knee drift inward.',
    aliases: ['bulgarian split squats', 'bulgarian split squat', 'split squats', 'split squat', 'static lunges', 'static lunge'],
  },
  {
    id: 'dumbbell-rdl',
    kind: 'exercise',
    order: 5,
    name: 'Dumbbell Romanian Deadlift (RDL)',
    category: 'Lower Body · Hip Hinge',
    imagePath: '/assets/aistudio/image_408311a0.png',
    description:
      'Controlled top-down hip hinge pattern emphasizing eccentric hamstring tension, glute drive, and neutral lumbar bracing without floor contact between reps.',
    targetMuscles: ['Hamstrings', 'Gluteus Maximus', 'Erector Spinae', 'Lats'],
    formCues: [
      'Maintain soft (~15 degree) unlocked knees while pushing hips horizontally backward.',
      'Keep dumbbells shaving closely down the front of your thighs and shins.',
      'Stop lowering once hips stop moving backward (usually mid-shin), then drive hips forward.',
    ],
    commonMistakeToAvoid:
      'Do not reach weights to the floor by rounding your lower back after hip hinge range ends.',
    aliases: [
      'dumbbell romanian deadlifts',
      'dumbbell romanian deadlift',
      'romanian deadlifts',
      'romanian deadlift',
      'dumbbell rdl',
      'rdls',
      'rdl',
    ],
  },
  {
    id: 'barbell-deadlift',
    kind: 'exercise',
    order: 6,
    name: 'Conventional Barbell Deadlift',
    category: 'Posterior Chain · Maximal Strength',
    imagePath: '/assets/aistudio/image_615351fc.png',
    description:
      'Total-body floor pull engaging the hamstrings, glutes, lats, spinal erectors, and grip from a dead stop over the midfoot.',
    targetMuscles: ['Glutes', 'Hamstrings', 'Posterior Chain', 'Traps & Lats', 'Grip'],
    formCues: [
      'Position barbell directly over mid-foot (~1 inch from shins) and grip just outside knees.',
      'Pull slack out of the bar, pack lats down ("protect armpits"), and lift chest slightly.',
      'Push the floor away with legs until bar passes knees, then finish smoothly by locking hips.',
    ],
    commonMistakeToAvoid:
      'Avoid jerking the bar off the floor with bent arms or hyperextending the lower back at lockout.',
    aliases: [
      'conventional or trap bar deadlift',
      'conventional barbell deadlifts',
      'conventional barbell deadlift',
      'conventional deadlifts',
      'conventional deadlift',
      'barbell deadlifts',
      'barbell deadlift',
      'trap bar deadlift',
    ],
  },
  {
    id: 'glute-bridge',
    kind: 'exercise',
    order: 7,
    name: 'Glute Bridge',
    category: 'Lower Body · Spine-Friendly Hinge',
    imagePath: '/assets/aistudio/image_cbdd29f1.png',
    description:
      'Supine hip extension performed on the floor with zero axial spinal compression—ideal for activating glutes safely during back sensitivity.',
    targetMuscles: ['Gluteus Maximus', 'Hamstrings', 'Deep Core'],
    formCues: [
      'Lie supine with knees bent ~90 degrees, feet flat and hip-width apart; rest dumbbell on hip crease if loaded.',
      'Exhale softly, tuck pelvis slightly posteriorly, and drive upward through your heels.',
      'Pause 1 second at top hip alignment without flaring ribs or arching the lower back.',
    ],
    commonMistakeToAvoid:
      'Do not push hips too high by hyperextending the lumbar spine; tension belongs in the glutes.',
    aliases: ['glute bridges', 'glute bridge', 'hip bridges', 'hip bridge', 'weighted glute bridge'],
  },

  // Upper Push & Pull (8–14)
  {
    id: 'push-ups',
    kind: 'exercise',
    order: 8,
    name: 'Push-Ups (Standard or Incline)',
    category: 'Upper Push · Horizontal Press',
    imagePath: '/assets/aistudio/image_b53b9c41.png',
    description:
      'Compound horizontal pressing movement building pectoral, tricep, and anterior deltoid strength while developing anti-extension core stability.',
    targetMuscles: ['Pectorals (Chest)', 'Triceps', 'Anterior Deltoids', 'Transverse Abdominis'],
    formCues: [
      'Set hands slightly wider than shoulder-width with fingers facing forward; maintain a rigid plank body line.',
      'Tuck elbows at a 45-degree angle relative to your torso (avoid flaring elbows out).',
      'Lower chest under control until it gently hovers above the floor, then press straight up.',
    ],
    commonMistakeToAvoid:
      'Avoid letting your hips sag toward the floor or flaring elbows out to 90 degrees.',
    aliases: ['push-ups', 'push ups', 'pushups', 'push-up', 'push up', 'pushup', 'incline push-ups', 'incline pushups'],
  },
  {
    id: 'dumbbell-bench-press',
    kind: 'exercise',
    order: 9,
    name: 'Dumbbell Bench Press / Floor Press',
    category: 'Upper Push · Horizontal Press',
    imagePath: '/assets/aistudio/image_c9a1be01.png',
    description:
      'Independent dumbbell horizontal press allowing unrestricted wrist rotation and deeper stretch across the pectoral musculature.',
    targetMuscles: ['Pectorals', 'Triceps', 'Anterior Deltoids', 'Serratus Anterior'],
    formCues: [
      'Plant feet flat, retract shoulder blades securely into the bench or floor, and maintain a slight chest arch.',
      'Lower weights under control until elbows reach roughly 90 degrees or touch the floor.',
      'Press upward and slightly inward, converging the dumbbells over your mid-chest.',
    ],
    commonMistakeToAvoid:
      'Avoid bouncing dumbbells off your chest or losing upper back retraction at lockout.',
    aliases: [
      'dumbbell bench press',
      'dumbbell flat bench press',
      'dumbbell floor press',
      'dumbbell floor presses',
      'dumbbell bench presses',
      'db bench press',
      'floor press',
      'floor presses',
    ],
  },
  {
    id: 'barbell-bench-press',
    kind: 'exercise',
    order: 10,
    name: 'Barbell Bench Press',
    category: 'Upper Push · Heavy Horizontal Press',
    imagePath: '/assets/aistudio/image_e32cf17e.png',
    description:
      'Benchmark bilateral barbell pressing movement maximizing total upper body pushing force and pectoral hypertrophy.',
    targetMuscles: ['Pectorals', 'Anterior Deltoids', 'Triceps Brachii'],
    formCues: [
      'Set grip so forearms are vertical when the bar touches your mid-sternum.',
      'Unrack with stable wrists, lower bar with a 2-second eccentric phase to touch your chest lightly.',
      'Drive feet firmly into the floor and press the barbell upward along a slight J-curve path.',
    ],
    commonMistakeToAvoid:
      'Avoid lifting your glutes off the bench or bouncing the barbell off your sternum.',
    aliases: [
      'barbell bench press',
      'barbell flat bench press',
      'barbell bench presses',
      'bench press',
      'bench presses',
      'barbell press',
    ],
  },
  {
    id: 'overhead-shoulder-press',
    kind: 'exercise',
    order: 11,
    name: 'Dumbbell Overhead Shoulder Press',
    category: 'Upper Push · Vertical Press',
    imagePath: '/assets/aistudio/image_4affec87.png',
    description:
      'Seated or standing vertical shoulder press developing deltoid mass, upper chest, and overhead stability.',
    targetMuscles: ['Deltoids (Shoulders)', 'Triceps', 'Upper Pectorals', 'Core Stabilizers'],
    formCues: [
      'Hold dumbbells at shoulder height with palms angled slightly inward (neutral-pronated grip).',
      'Keep ribcage down and core braced so your lower back does not arch during the press.',
      'Press weights overhead until arms are fully extended without shrugging shoulders to ears.',
    ],
    commonMistakeToAvoid:
      'Avoid excessively arching your lower back or leaning backward to lift heavier weights.',
    aliases: [
      'dumbbell overhead shoulder press',
      'overhead shoulder press',
      'shoulder press',
      'overhead press',
      'dumbbell overhead press',
      'military press',
    ],
  },
  {
    id: 'dumbbell-row',
    kind: 'exercise',
    order: 12,
    name: 'Single-Arm Dumbbell Row',
    category: 'Upper Pull · Horizontal Pull',
    imagePath: '/assets/aistudio/image_eea00bc9.png',
    description:
      'Unilateral horizontal pulling exercise targeting the latissimus dorsi, rhomboids, rear delts, and biceps while supporting posture.',
    targetMuscles: ['Latissimus Dorsi', 'Rhomboids', 'Rear Deltoids', 'Biceps', 'Core'],
    formCues: [
      'Support upper body with one hand and knee on a bench; keep spine flat and parallel to the floor.',
      'Pull the dumbbell toward your hip socket rather than straight up toward your armpit.',
      'Pause for 1 second at the top contraction, squeezing your shoulder blade toward your spine.',
    ],
    commonMistakeToAvoid:
      'Avoid rotating your torso excessively or using momentum from your lower back to yank the weight.',
    aliases: [
      'single-arm dumbbell row',
      'single arm dumbbell row',
      'dumbbell row',
      'dumbbell rows',
      'single arm row',
      'db row',
    ],
  },
  {
    id: 'inverted-row',
    kind: 'exercise',
    order: 13,
    name: 'Inverted Bodyweight Row',
    category: 'Upper Pull · Relative Strength Horizontal Pull',
    imagePath: '/assets/aistudio/image_69d3092b.png',
    description:
      'Calisthenics horizontal pull performed underneath a secured bar or suspension straps, offering high upper-back volume with zero lumbar spinal load.',
    targetMuscles: ['Upper Back', 'Latissimus Dorsi', 'Biceps', 'Scapular Retractors'],
    formCues: [
      'Set bar or suspension strap at waist height; keep body in a rigid straight line from heels to head.',
      'Pull your chest directly up to the bar while driving elbows back and down.',
      'Lower under control with a 2-second eccentric return to full arm extension.',
    ],
    commonMistakeToAvoid:
      'Avoid letting your hips sag downward or dropping your chin toward your chest.',
    aliases: [
      'inverted bodyweight row',
      'inverted bodyweight rows',
      'inverted row',
      'inverted rows',
      'bodyweight row',
      'bodyweight rows',
    ],
  },
  {
    id: 'pull-ups',
    kind: 'exercise',
    order: 14,
    name: 'Pull-Ups / Chin-Ups',
    category: 'Upper Pull · Vertical Pull',
    imagePath: '/assets/aistudio/image_fd24855b.png',
    description:
      'Ultimate vertical pulling exercise building latissimus width, teres major, biceps, and grip strength.',
    targetMuscles: ['Latissimus Dorsi', 'Biceps', 'Rhomboids', 'Brachialis', 'Forearms'],
    formCues: [
      'Start from a dead hang with active shoulders (depressed scapulae); use an overhand (pull-up) or underhand (chin-up) grip.',
      'Drive elbows down and back, pulling your chest toward the bar.',
      'Lower under strict control back into the full dead hang position.',
    ],
    commonMistakeToAvoid:
      'Avoid kipping or swinging your legs to generate momentum, or cutting range of motion short at the bottom.',
    aliases: [
      'pull-ups / chin-ups (assisted or unassisted)',
      'pull-ups',
      'pullups',
      'pull-up',
      'pull up',
      'chin-ups',
      'chinups',
      'chin-up',
      'chin up',
      'band lat pulldown',
      'resistance band lat pulldown',
      'lat pulldown',
    ],
  },

  // Core & Stabilization (15–17)
  {
    id: 'forearm-plank',
    kind: 'exercise',
    order: 15,
    name: 'Forearm Plank',
    category: 'Core · Isometric Anti-Extension',
    imagePath: '/assets/aistudio/image_982fd084.png',
    description:
      'Isometric core stabilization exercise training anti-extension strength across the deep abdominal wall and spine.',
    targetMuscles: ['Transverse Abdominis', 'Rectus Abdominis', 'Obliques', 'Glutes', 'Quads'],
    formCues: [
      'Place elbows directly beneath shoulders and squeeze glutes and quadriceps firmly.',
      'Draw your belly button inward toward your spine while keeping a straight line from ears to heels.',
      'Breathe steadily through your nose without letting your lower back sag.',
    ],
    commonMistakeToAvoid:
      'Avoid letting your hips drop toward the floor or hiking your hips high into the air.',
    aliases: [
      'forearm plank / side plank',
      'forearm plank',
      'side plank',
      'planks',
      'plank',
    ],
  },
  {
    id: 'dead-bug',
    kind: 'exercise',
    order: 16,
    name: 'Dead Bug',
    category: 'Core · Anti-Extension Coordination',
    imagePath: '/assets/aistudio/image_d839ad80.png',
    description:
      'Supine core coordination exercise maintaining posterior pelvic tilt and flat lumbar contact while moving contralateral limbs.',
    targetMuscles: ['Deep Transverse Abdominis', 'Pelvic Floor', 'Hip Flexors'],
    formCues: [
      'Lie supine with arms extended toward ceiling and knees bent at 90 degrees over hips.',
      'Press your lower back firmly and continuously flush against the floor throughout the movement.',
      'Slowly lower opposite arm and leg toward the floor without losing lower-back floor contact.',
    ],
    commonMistakeToAvoid:
      'Avoid letting your lower back arch or lift off the floor when extending your limbs.',
    aliases: ['dead bug', 'dead bugs', 'dead-bug', 'dead-bugs'],
  },
  {
    id: 'pallof-press',
    kind: 'exercise',
    order: 17,
    name: 'Band / Cable Pallof Press',
    category: 'Core · Anti-Rotation Stability',
    imagePath: '/assets/aistudio/image_95298bfd.png',
    description:
      'Anti-rotation isometric and dynamic trunk stability exercise protecting the spine against rotational forces.',
    targetMuscles: ['Obliques', 'Transverse Abdominis', 'Rotator Cuff', 'Glute Medius'],
    formCues: [
      'Stand perpendicular to a band or cable anchor point in an athletic quarter-squat stance.',
      'Hold the handle at your sternum, then press straight out away from your chest.',
      'Resist the rotational pull of the band for 2 seconds before returning hands to your sternum.',
    ],
    commonMistakeToAvoid:
      'Avoid allowing your torso or hips to twist toward the anchor point while pressing out.',
    aliases: [
      'band or cable pallof press',
      'pallof press',
      'pallof presses',
      'cable pallof press',
      'band pallof press',
    ],
  },
];

export const ALL_VISUAL_ITEMS: VisualCatalogItem[] = [
  ...EXERCISE_VISUALS,
  ...EQUIPMENT_VISUALS,
];

const VISUAL_BY_ID = new Map<string, VisualCatalogItem>(
  ALL_VISUAL_ITEMS.map((item) => [item.id, item])
);

interface AliasEntry {
  aliasLower: string;
  item: VisualCatalogItem;
}

const SORTED_ALIASES: AliasEntry[] = ALL_VISUAL_ITEMS.flatMap((item) =>
  item.aliases.map((alias) => ({
    aliasLower: alias.toLowerCase(),
    item,
  }))
).sort((a, b) => b.aliasLower.length - a.aliasLower.length);

const ALIAS_LOOKUP = new Map<string, VisualCatalogItem>(
  SORTED_ALIASES.map((entry) => [entry.aliasLower, entry.item])
);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Compile longest-first pattern with strict word boundaries across all exercise and equipment aliases
const VISUAL_MATCH_REGEX = new RegExp(
  `\\b(${SORTED_ALIASES.map((e) => escapeRegex(e.aliasLower)).join('|')})\\b`,
  'gi'
);

export function getVisualItemById(id: string | null | undefined): VisualCatalogItem | undefined {
  if (!id) return undefined;
  return VISUAL_BY_ID.get(id);
}

export function getEquipmentById(id: string | null | undefined): EquipmentVisualItem | undefined {
  const item = getVisualItemById(id);
  return item?.kind === 'equipment' ? item : undefined;
}

export function getExerciseById(id: string | null | undefined): ExerciseVisualItem | undefined {
  const item = getVisualItemById(id);
  return item?.kind === 'exercise' ? item : undefined;
}

export function findVisualItemByTerm(term: string | null | undefined): VisualCatalogItem | undefined {
  if (!term) return undefined;
  const cleaned = term.trim().toLowerCase();
  if (!cleaned) return undefined;

  const direct = ALIAS_LOOKUP.get(cleaned);
  if (direct) return direct;

  for (const entry of SORTED_ALIASES) {
    const boundaryRe = new RegExp(`\\b${escapeRegex(entry.aliasLower)}\\b`, 'i');
    if (boundaryRe.test(cleaned)) {
      return entry.item;
    }
  }
  return undefined;
}

export function findEquipmentByTerm(term: string | null | undefined): EquipmentVisualItem | undefined {
  if (!term) return undefined;
  const cleaned = term.trim().toLowerCase();
  if (!cleaned) return undefined;

  for (const entry of SORTED_ALIASES) {
    if (entry.item.kind !== 'equipment') continue;
    const boundaryRe = new RegExp(`\\b${escapeRegex(entry.aliasLower)}\\b`, 'i');
    if (boundaryRe.test(cleaned)) {
      return entry.item;
    }
  }
  return undefined;
}

export function findExerciseByTerm(term: string | null | undefined): ExerciseVisualItem | undefined {
  if (!term) return undefined;
  const cleaned = term.trim().toLowerCase();
  if (!cleaned) return undefined;

  for (const entry of SORTED_ALIASES) {
    if (entry.item.kind !== 'exercise') continue;
    const boundaryRe = new RegExp(`\\b${escapeRegex(entry.aliasLower)}\\b`, 'i');
    if (boundaryRe.test(cleaned)) {
      return entry.item;
    }
  }
  return undefined;
}

export interface VisualTextSegment {
  text: string;
  item?: VisualCatalogItem;
}

/**
 * Splits arbitrary text into plain substrings and matched visual entities
 * (exercises matched longest-first, followed by equipment terms).
 */
export function splitTextByVisualItems(text: string): VisualTextSegment[] {
  if (!text) return [];
  const segments: VisualTextSegment[] = [];
  let lastIndex = 0;

  VISUAL_MATCH_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = VISUAL_MATCH_REGEX.exec(text)) !== null) {
    const matchedText = match[0];
    const start = match.index;

    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start) });
    }

    const item = ALIAS_LOOKUP.get(matchedText.toLowerCase());
    if (item) {
      segments.push({ text: matchedText, item });
    } else {
      segments.push({ text: matchedText });
    }

    lastIndex = VISUAL_MATCH_REGEX.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ text }];
}
