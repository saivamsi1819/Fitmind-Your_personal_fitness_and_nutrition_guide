import { DocumentItem, PassageItem } from './types';
import { chunkDocument, cleanPassageText } from './chunker';
import { ExtractedDocumentData } from './extractor';

function createSampleDocument(
  id: string,
  title: string,
  filename: string,
  pages: { pageNumber: number; text: string }[]
): DocumentItem {
  const docData: ExtractedDocumentData = {
    title,
    filename,
    fileType: 'txt',
    sizeBytes: pages.reduce((acc, p) => acc + p.text.length, 0),
    pages,
    pageCount: pages.length,
    rawText: pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`).join('\n\n'),
  };

  const passages = chunkDocument(docData, id);

  return {
    id,
    title,
    filename,
    fileType: 'txt',
    sizeBytes: docData.sizeBytes,
    pageCount: pages.length,
    passageCount: passages.length,
    uploadDate: '2026-10-24T00:00:00.000Z',
    isBuiltIn: true,
    status: 'ready',
    passages,
    rawText: docData.rawText,
  };
}

export const SAMPLE_DOCUMENTS: DocumentItem[] = [
  createSampleDocument(
    'builtin-acsm-guidelines',
    'ACSM Guidelines on Resistance Training & Prescription',
    'acsm_resistance_training_guidelines.txt',
    [
      {
        pageNumber: 1,
        text: `American College of Sports Medicine (ACSM) Resistance Training Guidelines for Healthy Adults.
Resistance training is an essential component of a comprehensive fitness program. Healthy adults should train each major muscle group (chest, shoulders, back, arms, abdomen, hips, legs) 2 to 3 days per week with at least 48 hours of recovery between sessions training the same muscle group. For novice lifters, 1 to 3 sets per exercise of 8 to 12 repetitions at 60% to 70% of 1RM (one repetition maximum) is recommended. For intermediate to advanced trainees, 3 to 6 sets per exercise using periodized loading schemes yield superior muscular adaptations. Full body splits or upper and lower body splits are effective modalities for distributing weekly training frequency.`,
      },
      {
        pageNumber: 2,
        text: `ACSM Hypertrophy vs Strength Loading Recommendations and Rest Periods.
To maximize muscle hypertrophy (growth), loads corresponding to 70% to 85% of 1RM for 8 to 12 repetitions per set are optimal, combined with 60 to 90 seconds of rest between sets for moderate intensity isolation movements. Conversely, for development of maximal muscular strength, higher intensities (>85% of 1RM) performed for 1 to 6 repetitions with longer rest periods of 2 to 3 minutes are required to allow phosphagen (ATP-CP) system replenishment. Multi-joint compound exercises (such as squats, deadlifts, bench presses, and rows) should be prioritized early in a session before isolation exercises because they recruit large motor unit pools and yield greater systemic hormonal stimulus.`,
      },
      {
        pageNumber: 3,
        text: `Safety Contraindications and Blood Pressure Considerations in Resistance Training.
Proper breathing mechanics must be maintained during all resistance exercises. Individuals should exhale during the concentric phase (lifting the weight) and inhale during the eccentric phase (lowering the weight). The prolonged Valsalva maneuver (forceful exhalation against a closed glottis) significantly elevates intrathoracic pressure, systolic blood pressure, and intracranial pressure, and is strongly contraindicated for individuals with known hypertension or cardiovascular disease. Ballistic loading and rapid uncontrolled eccentric movements should be avoided to minimize musculoskeletal injury risk. Controlled eccentric tempos of 2 to 3 seconds preserve joint integrity and stimulate greater mechanical tension.`,
      },
    ]
  ),

  createSampleDocument(
    'builtin-issn-protein',
    'ISSN Position Stand: Protein & Nutrient Timing',
    'issn_protein_nutrient_timing.txt',
    [
      {
        pageNumber: 1,
        text: `International Society of Sports Nutrition (ISSN) Position Stand: Protein and Exercise.
An abundance of peer-reviewed scientific literature demonstrates that exercising individuals require greater protein intakes than sedentary individuals. For building and maintaining muscle mass through resistance training, an overall daily protein intake in the range of 1.4 to 2.0 grams of protein per kilogram of body weight per day (g/kg/d) is sufficient for most exercising individuals. During hypocaloric cutting phases aimed at fat loss, higher protein intakes ranging from 1.6 to 2.4 g/kg/d are indicated to prevent the catabolism of lean muscle mass. Daily protein consumption should ideally be distributed evenly across the day, approximately every 3 to 4 hours.`,
      },
      {
        pageNumber: 2,
        text: `Per-Meal Protein Distribution and the Leucine Trigger Threshold.
To maximally stimulate Muscle Protein Synthesis (MPS), individual meals should contain approximately 0.25 to 0.40 grams of high-quality protein per kilogram of body weight (typically 20 to 40 grams total per meal depending on body size). Crucially, the meal must contain an adequate dose of the essential amino acid leucine (approximately 700 to 3,000 mg of leucine, often referred to as the leucine trigger or leucine threshold). Rapidly digested proteins rich in essential amino acids, such as whey protein, egg white protein, or soy and pea protein isolates, stimulate MPS more robustly post-workout than slower digesting sources, although total daily intake remains the overarching determinant of muscular gains.`,
      },
      {
        pageNumber: 3,
        text: `Creatine Monohydrate Supplementation Protocol and Safety.
Creatine monohydrate is the most extensively studied and scientifically validated ergogenic nutritional supplement currently available. Chronic supplementation increases intramuscular creatine stores, accelerating adenosine triphosphate (ATP) resynthesis during repeated bouts of high-intensity resistance training. The most effective protocol for rapid tissue saturation involves a loading phase of 20 grams per day (divided into four 5g doses) for 5 to 7 days, followed by a maintenance dose of 3 to 5 grams per day. Alternatively, consuming 3 to 5 grams daily without a loading phase achieves full saturation within 28 days with no gastrointestinal discomfort. Creatine is safe in healthy adults and does not induce renal dysfunction.`,
      },
    ]
  ),

  createSampleDocument(
    'builtin-spine-knee-biomechanics',
    'Clinical Biomechanics of Lumbar Spine & Knee in Lifting',
    'biomechanics_spine_and_knee_lifting.txt',
    [
      {
        pageNumber: 1,
        text: `Biomechanical Principles of Lumbar Spine Loading in Deadlifts and Squats.
The human lumbar spine is engineered to tolerate substantial axial compressive forces when maintained in a neutral lordotic alignment. However, combining end-range lumbar flexion with heavy axial load dramatically multiplies anterior shear forces on intervertebral discs. Research by Dr. Stuart McGill demonstrates that repeated spinal flexion under load strains the posterior annulus fibrosus, substantially elevating the risk of disc bulging or herniation. Proper execution of the hip hinge transfers load to the gluteus maximus and hamstrings, protecting the lumbar spine. Lifters should establish intra-abdominal pressure via 360-degree diaphragmatic bracing rather than passive arching or rounding.`,
      },
      {
        pageNumber: 2,
        text: `Patellofemoral Joint Stress Across Squat Depths and Variations.
Patellofemoral and tibiofemoral joint forces vary significantly across squat depths and variations. Deep knee flexion past 90 degrees increases patellofemoral contact area, which distributes compressive force across the retro-patellar cartilage. However, anterior shear forces peak near 60 degrees of knee flexion. For lifters experiencing patellar tendonitis or anterior knee discomfort, box squats and goblet squats reduce forward knee travel and excessive tibial angle, decreasing shear stress across the patellar tendon while maintaining quadricep activation. Exercises emphasizing vertical shins, such as Romanian deadlifts and hip thrusts, minimize patellofemoral joint stress.`,
      },
      {
        pageNumber: 3,
        text: `Scapular Plane Mechanics and Subacromial Impingement Prevention.
Subacromial impingement occurs when the supraspinatus tendon or subacromial bursa becomes compressed against the acromion during overhead arm elevation. Performing shoulder presses or lateral raises strictly in the frontal (coronal) plane with internal shoulder rotation narrows the subacromial space. Positioning the humerus 30 to 45 degrees anterior to the frontal plane (the scapular plane or 'scaption') provides optimal bony alignment, prevents mechanical impingement of the rotator cuff tendons, and aligns the glenohumeral joint for maximal muscle recruitment with reduced joint degradation.`,
      },
    ]
  ),
];
