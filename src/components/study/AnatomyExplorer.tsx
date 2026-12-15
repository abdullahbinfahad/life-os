import { useEffect, useMemo, useRef, useState } from 'react';
import './AnatomyExplorer.css';
import SexEducation from './SexEducation';

/**
 * Human Anatomy explorer for Study Studio.
 * Scientific, educational diagrams of the adult male and female body.
 * Every labelled structure is clickable on the figure and in the index;
 * the detail panel shows a zoomed diagram plus structure and function.
 */

type Sex = 'male' | 'female';
type Side = 'front' | 'back';
type Layer = 'surface' | 'muscles' | 'organs' | 'xray';

interface Part {
  id: string;
  name: string;
  latin: string;
  system: string;
  sex: 'both' | Sex;
  side: 'both' | Side;
  /** S = surface, M = muscles, O = organs, X = x-ray */
  views: string;
  x: number;
  y: number;
  summary: string;
  structure: string;
  fn: string;
  facts: string[];
  health: string;
}

const P = (
  id: string, name: string, latin: string, system: string,
  sex: Part['sex'], side: Part['side'], views: string, x: number, y: number,
  summary: string, structure: string, fn: string, facts: string, health: string,
): Part => ({ id, name, latin, system, sex, side, views, x, y, summary, structure, fn, facts: facts.split('|'), health });

const BN_NAMES: Record<string, string> = {
  'brain': 'মস্তিষ্ক',
  'skull': 'মাথার খুলি',
  'eye': 'চোখ',
  'ear': 'কান',
  'nose': 'নাক ও সাইনাস',
  'mouth': 'মুখ ও ঠোঁট',
  'teeth': 'দাঁত',
  'tongue': 'জিহ্বা',
  'neck': 'ঘাড়',
  'thyroid': 'থাইরয়েড গ্রন্থি',
  'larynx': 'স্বরযন্ত্র ও শ্বাসনালী',
  'lungs': 'ফুসফুস',
  'heart': 'হৃদপিণ্ড',
  'ribs': 'পাঁজরের হাড়',
  'diaphragm': 'ডায়াফ্রাম',
  'liver': 'যকৃত',
  'gallbladder': 'পিত্তথলি',
  'stomach': 'পাকস্থলী',
  'spleen': 'প্লীহা',
  'pancreas': 'অগ্ন্যাশয়',
  'kidneys': 'কিডনি',
  'small-intestine': 'ক্ষুদ্রান্ত্র',
  'large-intestine': 'বৃহদন্ত্র',
  'bladder': 'মূত্রথলি',
  'rectum-anus': 'মলনালী ও মলদ্বার',
  'skin': 'ত্বক',
  'hair-scalp': 'চুল ও মাথার ত্বক',
  'shoulder': 'কাঁধ',
  'upper-arm': 'বাহু',
  'elbow': 'কনুই',
  'forearm': 'কনুই থেকে কবজি',
  'wrist': 'কবজি',
  'hand': 'হাত',
  'fingers': 'আঙুল ও নখ',
  'spine': 'মেরুদণ্ড',
  'spinal-cord': 'সুষুম্না কাণ্ড ও স্নায়ু',
  'pelvis-hip': 'পেলভিস ও নিতম্বের হাড়',
  'buttocks': 'নিতম্বের পেশি',
  'thigh': 'উরু',
  'knee': 'হাঁটু',
  'lower-leg': 'পায়ের নিচের অংশ',
  'ankle': 'গোড়ালি',
  'foot': 'পায়ের পাতা',
  'toes': 'পায়ের আঙুল',
  'blood-vessels': 'রক্তনালী ও রক্ত',
  'lymph-immune': 'লসিকা ও রোগপ্রতিরোধ ব্যবস্থা',
  'bones': 'কঙ্কাল',
  'muscles': 'পেশি ব্যবস্থা',
  'breasts': 'স্তন',
  'penis': 'পুরুষাঙ্গ',
  'scrotum-testes': 'অণ্ডথলি ও অণ্ডকোষ',
  'prostate': 'প্রোস্টেট গ্রন্থি',
  'vas-seminal': 'শুক্রনালী ও সেমিনাল ভেসিকল',
  'vulva': 'যোনিদ্বার (ভালভা)',
  'clitoris': 'ভগাঙ্কুর',
  'vagina': 'যোনি',
  'cervix': 'জরায়ুমুখ',
  'uterus': 'জরায়ু',
  'ovaries-tubes': 'ডিম্বাশয় ও ফ্যালোপিয়ান নালী',
  'hormones': 'হরমোন',
  'pituitary': 'পিটুইটারি গ্রন্থি',
  'adrenals': 'অ্যাড্রিনাল গ্রন্থি',
  'testosterone': 'টেস্টোস্টেরন',
  'estrogen-progesterone': 'ইস্ট্রোজেন ও প্রোজেস্টেরন',
  'cranial-nerves': 'ক্রেনিয়াল স্নায়ু',
  'peripheral-nerves': 'প্রান্তীয় স্নায়ু',
  'autonomic': 'স্বয়ংক্রিয় স্নায়ুতন্ত্র',
  'touch-receptors': 'স্পর্শ ও ব্যথার গ্রাহক',
  'puberty': 'বয়ঃসন্ধি',
  'sexual-response': 'যৌন প্রতিক্রিয়ার ধাপ',
  'intercourse': 'মিলন',
  'erection-ejaculation': 'উত্থান ও বীর্যপাত',
  'arousal-orgasm-female': 'নারীর উত্তেজনা ও চরম আনন্দ',
  'menstrual-cycle': 'মাসিক চক্র',
  'fertilization-pregnancy': 'নিষেক, গর্ভধারণ ও প্রসব',
  'contraception-sti': 'জন্মনিয়ন্ত্রণ ও যৌনরোগ প্রতিরোধ',
};

const PARTS: Part[] = [
  // ---- Head, brain and senses ----
  P('brain', 'Brain', 'Encephalon', 'Nervous', 'both', 'both', 'O', 200, 52,
    'The control centre of the nervous system, about 1.3 to 1.4 kg in adults.',
    'Two cerebral hemispheres (frontal, parietal, temporal and occipital lobes), cerebellum and brainstem, wrapped in meninges and bathed in cerebrospinal fluid. About 86 billion neurons connected by trillions of synapses.',
    'Perception, movement, memory, language, emotion, and regulation of breathing, heart rate and hormones through the hypothalamus and brainstem.',
    'Uses about 20% of the body resting energy|Signals travel up to about 120 m/s in myelinated axons|The cerebellum holds more than half of all neurons',
    'Stroke, concussion, meningitis and dementia are major conditions. Sudden weakness, speech loss or facial droop is an emergency.'),
  P('skull', 'Skull', 'Cranium', 'Skeletal', 'both', 'both', 'X', 200, 34,
    '22 bones that protect the brain and form the face.',
    'Cranial bones (frontal, parietal, temporal, occipital, sphenoid, ethmoid) joined by sutures, plus facial bones including the mandible, the only movable skull bone.',
    'Protects the brain, anchors the eyes, ears, nose and teeth, and gives attachment to jaw and neck muscles.',
    'The mandible is the strongest facial bone|Fontanelles in infants allow the skull to flex during birth|The smallest bones, the ear ossicles, sit inside the temporal bone',
    'Fractures and raised intracranial pressure after head injury need urgent assessment.'),
  P('eye', 'Eye', 'Oculus', 'Senses', 'both', 'front', 'SO', 181, 76,
    'A camera-like organ that converts light into neural signals.',
    'Cornea and lens focus light onto the retina, where about 120 million rods (dim light) and 6 million cones (colour) photoreceptors sit. The optic nerve carries signals to the visual cortex.',
    'Vision: acuity, colour, depth and peripheral awareness. The iris adjusts pupil size to control light entry.',
    'The cornea has no blood supply and takes oxygen from air|You blink roughly 15 to 20 times a minute|The retina is technically part of the brain',
    'Refractive errors, cataract, glaucoma and retinal detachment are common causes of vision loss.'),
  P('ear', 'Ear', 'Auris', 'Senses', 'both', 'both', 'SO', 156, 84,
    'Hearing and balance organ in three parts: outer, middle and inner ear.',
    'Pinna and ear canal, eardrum, three ossicles (malleus, incus, stapes), then the cochlea for hearing and semicircular canals plus otolith organs for balance.',
    'Converts sound vibrations into nerve signals and detects head rotation, tilt and acceleration for balance.',
    'The stapes is the smallest bone in the body, about 3 mm|The cochlea uncoiled would be about 35 mm long|Balance signals also stabilise your gaze while moving',
    'Wax build-up, otitis media, noise damage and Meniere disease affect hearing or balance.'),
  P('nose', 'Nose and sinuses', 'Nasus', 'Respiratory', 'both', 'front', 'SO', 200, 92,
    'Airway entrance and the organ of smell.',
    'Bone and cartilage framework, two nasal cavities lined with mucosa and turbinates, olfactory epithelium at the roof, and four pairs of paranasal sinuses.',
    'Warms, humidifies and filters inhaled air; detects odours; contributes to voice resonance.',
    'Humans can distinguish over a trillion odour combinations in laboratory tests|Smell is closely wired to memory and emotion centres|Most taste perception actually comes from smell',
    'Rhinitis, sinusitis, polyps and a deviated septum are common causes of blockage.'),
  P('mouth', 'Mouth and lips', 'Cavum oris', 'Digestive', 'both', 'front', 'SO', 200, 110,
    'Entrance to the digestive tract and essential for speech.',
    'Lips, cheeks, hard and soft palate, gums, salivary gland ducts and the oral cavity. Saliva contains amylase, which starts starch digestion.',
    'Ingestion, chewing, taste, speech articulation and initial digestion.',
    'You produce about 0.5 to 1.5 litres of saliva a day|Lip skin is thin, which is why lips look redder|Lips have a very high density of touch receptors',
    'Ulcers, gingivitis and oral cancers are screened by regular dental checks.'),
  P('teeth', 'Teeth', 'Dentes', 'Digestive', 'both', 'front', 'SOX', 200, 104,
    '32 permanent teeth in a complete adult set, including wisdom teeth.',
    'Enamel (hardest substance in the body) over dentine, with pulp containing nerves and vessels. Incisors cut, canines tear, premolars and molars grind.',
    'Mechanical breakdown of food, speech sounds and support of facial structure.',
    'Enamel is about 96% mineral|Teeth are not bone and cannot remodel themselves|Each tooth has a unique shape, like a fingerprint',
    'Caries, periodontal disease and enamel erosion are largely preventable with fluoride and hygiene.'),
  P('tongue', 'Tongue', 'Lingua', 'Digestive', 'both', 'front', 'SO', 200, 118,
    'A muscular organ for taste, speech and swallowing.',
    'Intrinsic muscles change its shape, extrinsic muscles move it. The surface carries papillae with roughly 2,000 to 8,000 taste buds.',
    'Taste (sweet, salt, sour, bitter, umami), manipulating food, swallowing and forming speech sounds.',
    'The tongue is several muscles working as a muscular hydrostat, like an octopus arm|Taste buds are replaced about every 10 to 14 days|Its underside veins absorb some medicines rapidly',
    'Persistent ulcers, patches or lumps lasting over two weeks should be examined.'),
  P('neck', 'Neck', 'Collum', 'Musculoskeletal', 'both', 'both', 'SM', 200, 138,
    'Connects head to trunk and carries vital air, food, blood and nerve pathways.',
    'Cervical vertebrae C1 to C7, sternocleidomastoid and trapezius muscles, carotid arteries, jugular veins, trachea, oesophagus and thyroid gland.',
    'Supports and rotates the head while protecting the spinal cord and vessels to the brain.',
    'C1 (atlas) holds the skull and C2 (axis) allows rotation|You can feel the carotid pulse beside the trachea|The neck contains more lymph nodes than most regions',
    'Whiplash, cervical disc problems and lymph node swelling are common presentations.'),
  P('thyroid', 'Thyroid gland', 'Glandula thyroidea', 'Endocrine', 'both', 'front', 'O', 200, 146,
    'Butterfly-shaped endocrine gland in front of the trachea.',
    'Two lobes joined by an isthmus, made of follicles that store thyroglobulin. Parathyroid glands sit on its back surface and regulate calcium.',
    'Produces thyroxine (T4) and triiodothyronine (T3), setting metabolic rate, growth and temperature regulation.',
    'It concentrates iodine from the diet to build its hormones|It moves up when you swallow, a classic examination sign|Thyroid hormone affects almost every cell',
    'Hypothyroidism, hyperthyroidism, goitre and nodules are assessed with TSH blood tests and ultrasound.'),
  P('larynx', 'Larynx and trachea', 'Larynx, trachea', 'Respiratory', 'both', 'front', 'O', 200, 162,
    'Voice box above, windpipe below.',
    'Laryngeal cartilages (thyroid, cricoid, epiglottis) and vocal folds; the trachea is held open by C-shaped cartilage rings and lined with ciliated mucus-producing cells.',
    'Voice production, protecting the airway during swallowing, and conducting air to the bronchi.',
    'The epiglottis folds over the airway when you swallow|Male vocal folds are longer, giving a lower pitch|Tracheal cilia sweep mucus upward like an escalator',
    'Laryngitis, vocal nodules and tracheal narrowing cause hoarseness or noisy breathing.'),
  // ---- Chest and abdomen organs ----
  P('lungs', 'Lungs', 'Pulmones', 'Respiratory', 'both', 'both', 'O', 158, 228,
    'Paired organs of gas exchange; right lung has three lobes, left has two.',
    'Bronchi branch into bronchioles ending in about 300 to 500 million alveoli wrapped in capillaries. The pleura lets lungs slide against the chest wall.',
    'Oxygen enters blood and carbon dioxide leaves across the alveolar membrane; also filters small clots and produces surfactant.',
    'Total alveolar surface is roughly the size of a tennis court|The left lung is smaller to make room for the heart|You breathe about 20,000 times a day',
    'Asthma, pneumonia, COPD, tuberculosis and lung cancer are major conditions.'),
  P('heart', 'Heart', 'Cor', 'Cardiovascular', 'both', 'front', 'O', 213, 222,
    'A four-chambered muscular pump, roughly the size of your fist.',
    'Right and left atria and ventricles, four valves, coronary arteries feeding the muscle, and an electrical system starting at the sinoatrial node.',
    'Pumps about 5 litres of blood per minute at rest through pulmonary and systemic circuits, delivering oxygen and removing waste.',
    'Beats about 100,000 times a day|The left ventricle wall is thickest because it pumps to the whole body|Its electrical impulse can be recorded as an ECG',
    'Coronary artery disease, heart failure, valve disease and arrhythmias; chest pain needs urgent evaluation.'),
  P('ribs', 'Ribcage and sternum', 'Costae, sternum', 'Skeletal', 'both', 'both', 'X', 248, 248,
    '12 pairs of ribs forming a protective cage.',
    'True ribs attach directly to the sternum, false ribs via cartilage, floating ribs end free. Intercostal muscles sit between ribs.',
    'Protects heart and lungs and drives breathing by expanding the chest.',
    'Ribs 11 and 12 are floating ribs|The sternum is a common site for bone marrow sampling|Ribcage movement contributes most of quiet breathing volume change',
    'Fractures are painful and can injure lung or spleen, especially lower left ribs.'),
  P('diaphragm', 'Diaphragm', 'Diaphragma', 'Respiratory', 'both', 'both', 'MO', 200, 278,
    'Dome-shaped main muscle of breathing between chest and abdomen.',
    'A sheet of skeletal muscle with central tendon, pierced by the oesophagus, aorta and inferior vena cava. Supplied by the phrenic nerve from C3 to C5.',
    'Contracts and flattens to draw air in; also aids coughing, vomiting and defecation by raising abdominal pressure.',
    'Hiccups are involuntary diaphragm spasms|It moves about 1 to 2 cm in quiet breathing, more in exercise|C3, C4, C5 keep the diaphragm alive is the classic mnemonic',
    'Hiatus hernia and phrenic nerve palsy affect its function.'),
  P('liver', 'Liver', 'Hepar', 'Digestive', 'both', 'front', 'O', 164, 292,
    'Largest internal organ, about 1.5 kg, under the right ribs.',
    'Right and left lobes of hepatocytes arranged around sinusoids, receiving blood from the hepatic artery and portal vein from the gut.',
    'Processes nutrients, detoxifies drugs and alcohol, makes bile, stores glycogen and vitamins, produces clotting factors and albumin.',
    'It can regenerate after losing a large portion|It performs over 500 known functions|All blood from the intestines passes through it first',
    'Viral hepatitis, fatty liver, cirrhosis and drug injury; often silent until advanced.'),
  P('gallbladder', 'Gallbladder', 'Vesica biliaris', 'Digestive', 'both', 'front', 'O', 178, 308,
    'Small pear-shaped sac under the liver storing bile.',
    'A muscular pouch connected by the cystic duct to the bile duct system; concentrates bile between meals.',
    'Releases bile into the duodenum after fatty meals; bile salts emulsify fat for digestion.',
    'It can concentrate bile up to about tenfold|People live normally without it after removal|Bile pigment gives stool its brown colour',
    'Gallstones can cause biliary colic, cholecystitis or pancreatitis.'),
  P('stomach', 'Stomach', 'Gaster', 'Digestive', 'both', 'front', 'O', 228, 298,
    'J-shaped muscular sac in the left upper abdomen.',
    'Cardia, fundus, body and pylorus; wall glands secrete acid, pepsinogen, mucus and intrinsic factor for vitamin B12 absorption.',
    'Stores and churns food into chyme, begins protein digestion, kills many microbes with acid.',
    'Stomach acid is about pH 1.5 to 2|The lining renews itself every few days|It can stretch from about 50 ml empty to over a litre',
    'Gastritis, peptic ulcers, reflux and stomach cancer are key conditions.'),
  P('spleen', 'Spleen', 'Splen', 'Immune', 'both', 'front', 'O', 254, 296,
    'Fist-sized lymphoid organ under the left ribs.',
    'Red pulp filters blood; white pulp contains lymphocytes. It is highly vascular and fragile.',
    'Removes old red blood cells, recycles iron, stores platelets and mounts immune responses to blood-borne microbes.',
    'It filters about 200 to 300 ml of blood per minute|People without a spleen need extra vaccinations|It can enlarge greatly in some infections',
    'Rupture after trauma can cause internal bleeding; enlargement has many causes.'),
  P('pancreas', 'Pancreas', 'Pancreas', 'Digestive / Endocrine', 'both', 'front', 'O', 200, 316,
    'Gland behind the stomach with digestive and hormonal roles.',
    'Acinar cells secrete enzymes into the duodenum; islets of Langerhans secrete insulin and glucagon into blood.',
    'Digests protein, fat and carbohydrate; insulin and glucagon tightly regulate blood glucose.',
    'It makes about 1.5 litres of enzyme-rich juice daily|Beta cells are only about 1 to 2% of its mass yet vital|Its enzymes activate only after reaching the intestine',
    'Pancreatitis and diabetes (type 1 and type 2) are the major disorders.'),
  P('kidneys', 'Kidneys and ureters', 'Renes', 'Urinary', 'both', 'both', 'O', 162, 328,
    'Two bean-shaped filters at the back of the abdomen, either side of the spine.',
    'Each kidney has about a million nephrons: glomerulus plus tubules. Ureters carry urine to the bladder by peristalsis. Adrenal glands sit on top.',
    'Filter about 180 litres of fluid daily, reclaiming most; regulate water, salts, acid, blood pressure and red cell production via erythropoietin.',
    'You can live with one kidney|They receive about 20% of cardiac output|Vitamin D is activated in the kidney',
    'Stones, infection, chronic kidney disease and obstruction; blood pressure control protects them.'),
  P('small-intestine', 'Small intestine', 'Intestinum tenue', 'Digestive', 'both', 'front', 'O', 200, 366,
    'About 6 metres of coiled tube where most absorption happens.',
    'Duodenum, jejunum and ileum; folds, villi and microvilli multiply surface area enormously. Receives bile and pancreatic juice.',
    'Digests and absorbs carbohydrates, proteins, fats, vitamins, minerals and water into blood and lymph.',
    'Its absorptive surface is roughly 200 square metres|Villi contain both capillaries and a lacteal for fat|Most iron and B12 absorb at specific sites',
    'Coeliac disease, inflammatory bowel disease, obstruction and malabsorption.'),
  P('large-intestine', 'Large intestine (colon)', 'Intestinum crassum', 'Digestive', 'both', 'front', 'O', 142, 362,
    'About 1.5 metres framing the small intestine.',
    'Caecum with appendix, ascending, transverse, descending and sigmoid colon, then rectum. Houses trillions of gut bacteria.',
    'Absorbs water and salts, hosts the microbiome that makes vitamin K and short-chain fatty acids, forms and stores faeces.',
    'Gut bacteria outnumber your own cells in the colon lumen|The appendix may act as a safe house for good bacteria|Most water absorption happens here and in the small bowel',
    'Colorectal cancer screening, diverticulitis, appendicitis and IBD are important.'),
  P('bladder', 'Urinary bladder', 'Vesica urinaria', 'Urinary', 'both', 'front', 'O', 200, 412,
    'Muscular reservoir in the pelvis holding urine.',
    'Detrusor muscle wall lined by transitional epithelium that stretches; internal and external sphincters control outflow.',
    'Stores 300 to 500 ml of urine comfortably and empties by coordinated detrusor contraction and sphincter relaxation.',
    'Stretch receptors trigger the urge to void|Its lining is almost impermeable to urine|Normal voiding is controlled by brainstem and cortex',
    'Urinary tract infection, overactive bladder, retention and stones.'),
  P('rectum-anus', 'Rectum and anus', 'Rectum, anus', 'Digestive', 'both', 'both', 'O', 200, 448,
    'Final segment of the digestive tract.',
    'Rectum stores faeces; anal canal has internal (involuntary) and external (voluntary) sphincters and a rich nerve supply.',
    'Continence and controlled defecation; rectal stretch signals the need to empty.',
    'The external sphincter is under voluntary control|Haemorrhoids are normal vascular cushions that can become symptomatic|Rectal examination can assess prostate in males',
    'Haemorrhoids, fissures, prolapse and rectal cancer; bleeding should be checked.'),
  // ---- Musculoskeletal and surface ----
  P('skin', 'Skin', 'Cutis', 'Integumentary', 'both', 'both', 'S', 296, 356,
    'Largest organ of the body, about 2 square metres and 3 to 4 kg.',
    'Epidermis (renewing surface), dermis (collagen, vessels, nerves, glands, hair follicles) and subcutaneous fat. Melanin in melanocytes gives colour and UV protection.',
    'Barrier against microbes and water loss, temperature regulation by sweat and blood flow, sensation, vitamin D production.',
    'You shed tens of thousands of skin cells every minute|Fingerprints form before birth and never change|Goosebumps come from tiny arrector pili muscles',
    'Eczema, acne, infections and skin cancers; changing moles should be examined.'),
  P('hair-scalp', 'Hair and scalp', 'Capilli', 'Integumentary', 'both', 'both', 'S', 200, 22,
    'About 100,000 scalp hairs growing from follicles in the dermis.',
    'Hair shaft of keratin; follicle cycles through growth (anagen), transition and rest phases. Sebaceous glands oil the shaft.',
    'Protection from sun and minor injury, insulation, and sensory detection via follicle nerves.',
    'Scalp hair grows about 1 cm per month|Each follicle cycles independently|Hair colour comes from melanin type and amount',
    'Androgenetic alopecia, alopecia areata, dandruff and scalp infections.'),
  P('shoulder', 'Shoulder', 'Articulatio humeri', 'Musculoskeletal', 'both', 'both', 'SMX', 140, 170,
    'The most mobile joint in the body, a ball and socket.',
    'Humeral head in the shallow glenoid, stabilised by the rotator cuff muscles, labrum, capsule and ligaments; clavicle and scapula complete the girdle.',
    'Positions the arm in almost any direction for reaching, lifting and throwing.',
    'Mobility is traded for stability, so it dislocates more than other joints|The rotator cuff centres the ball during movement|The clavicle is the most commonly fractured bone',
    'Dislocation, rotator cuff tears, frozen shoulder and impingement.'),
  P('upper-arm', 'Upper arm', 'Brachium', 'Musculoskeletal', 'both', 'both', 'SMX', 112, 248,
    'Between shoulder and elbow, built around the humerus.',
    'Biceps brachii and brachialis flex the elbow; triceps extends it. Brachial artery and median, ulnar and radial nerves run through.',
    'Lifting, carrying, pushing and positioning the hand.',
    'The biceps also rotates the forearm palm-up|The brachial pulse is felt on the inner arm|Triceps makes up about two-thirds of upper arm mass',
    'Humerus fractures and biceps tendon rupture; nerve injury affects hand function.'),
  P('elbow', 'Elbow', 'Cubitus', 'Musculoskeletal', 'both', 'both', 'SMX', 108, 302,
    'Hinge joint of humerus, radius and ulna.',
    'Trochlea and capitulum of humerus meet ulna and radius; collateral ligaments and the annular ligament stabilise rotation.',
    'Flexion and extension of the forearm, plus pronation and supination via the radius.',
    'The funny bone feeling is the ulnar nerve at the inner elbow|The olecranon forms the point of the elbow|Full extension locks the joint for carrying loads',
    'Tennis and golfer elbow, bursitis, fractures and dislocation.'),
  P('forearm', 'Forearm', 'Antebrachium', 'Musculoskeletal', 'both', 'both', 'SMX', 106, 358,
    'Radius and ulna with muscles that move wrist and fingers.',
    'Flexor muscles on the front, extensors on the back, interosseous membrane between the two bones.',
    'Grip strength, wrist movement, finger control and forearm rotation.',
    'Most finger muscles actually live in the forearm|Rotation crosses the radius over the ulna|Grip force can exceed 50 kg in trained adults',
    'Radius fractures after falls, compartment syndrome and tendon overuse.'),
  P('wrist', 'Wrist', 'Carpus', 'Musculoskeletal', 'both', 'both', 'SMX', 104, 416,
    'Eight small carpal bones in two rows.',
    'Scaphoid, lunate, triquetrum, pisiform, trapezium, trapezoid, capitate and hamate, bound by ligaments; tendons and median nerve pass through the carpal tunnel.',
    'Bends and rotates the hand while transmitting grip forces.',
    'The scaphoid is the most commonly fractured carpal|The carpal tunnel contains nine tendons and one nerve|Wrist position strongly affects grip strength',
    'Scaphoid fracture, carpal tunnel syndrome and sprains.'),
  P('hand', 'Hand', 'Manus', 'Musculoskeletal', 'both', 'both', 'SMX', 102, 452,
    '27 bones and intrinsic muscles built for precision and power grip.',
    'Carpals, five metacarpals and phalanges; thenar muscles move the thumb; palmar fascia and skin creases aid grip.',
    'Manipulation, tool use, writing, touch exploration and communication.',
    'The thumb provides about half of hand function|Fingertips are among the most sensitive skin areas|Handedness reflects brain lateralisation',
    'Trigger finger, Dupuytren contracture, arthritis and tendon injuries.'),
  P('fingers', 'Fingers and nails', 'Digiti', 'Musculoskeletal', 'both', 'both', 'SX', 100, 486,
    'Five digits, each (except thumb) with three phalanges.',
    'Flexor and extensor tendons, pulleys, digital nerves and arteries; nails are keratin plates from the nail matrix.',
    'Fine manipulation, pinch, typing and detailed touch; nails protect fingertips and aid picking up small objects.',
    'Nails grow about 3 mm per month, faster on the dominant hand|Fingertip ridges improve grip and touch sensitivity|Each finger has its own flexor tendon system',
    'Paronychia, nail changes reflecting systemic disease, and fingertip injuries.'),
  P('spine', 'Spine (vertebral column)', 'Columna vertebralis', 'Skeletal', 'both', 'back', 'MX', 200, 292,
    '33 vertebrae in a curved, flexible column.',
    '7 cervical, 12 thoracic, 5 lumbar, 5 fused sacral and 4 coccygeal vertebrae, separated by intervertebral discs with a gel-like nucleus.',
    'Supports the trunk, protects the spinal cord, allows bending and twisting, and anchors ribs and pelvis.',
    'You are taller in the morning as discs rehydrate overnight|Curves increase strength like a spring|Discs have almost no blood supply in adults',
    'Disc herniation, stenosis, scoliosis and osteoporotic fractures.'),
  P('spinal-cord', 'Spinal cord and nerves', 'Medulla spinalis', 'Nervous', 'both', 'back', 'O', 200, 238,
    'The main cable between brain and body, ending around L1 to L2.',
    'Grey matter core with white matter tracts, 31 pairs of spinal nerves, protected by vertebrae, meninges and cerebrospinal fluid. Peripheral nerves branch to every tissue.',
    'Carries sensory signals up and motor commands down; runs reflex arcs for withdrawal, posture and bladder control.',
    'Reflexes can act before the brain is aware|Nerve fibres can regrow slowly in the periphery, about 1 mm a day|Dermatomes map skin areas to spinal levels',
    'Cord injury, radiculopathy (trapped nerve), neuropathy and multiple sclerosis.'),
  P('pelvis-hip', 'Pelvis and hip', 'Pelvis, coxa', 'Musculoskeletal', 'both', 'both', 'MX', 146, 404,
    'Bony ring joining spine to legs; hip is a deep ball and socket.',
    'Ilium, ischium and pubis fused into each hip bone, sacrum behind; femoral head sits in the acetabulum with strong ligaments and gluteal muscles.',
    'Transfers body weight to legs, protects pelvic organs, and in females forms the birth canal.',
    'Female pelvis is wider with a broader outlet for childbirth|Hip joint bears several times body weight when walking|The sacroiliac joints move only slightly',
    'Hip arthritis, labral tears, fractures in older adults and pelvic floor disorders.'),
  P('buttocks', 'Gluteal muscles (buttocks)', 'Musculi glutei', 'Musculoskeletal', 'both', 'back', 'SM', 166, 438,
    'Gluteus maximus is the largest muscle in the body.',
    'Gluteus maximus, medius and minimus over the pelvis, with fat and skin; sciatic nerve passes beneath.',
    'Hip extension for standing, climbing and running; medius stabilises the pelvis when walking.',
    'Humans have unusually large gluteus maximus for upright running|It is mostly quiet in level walking, active on hills|Injections here avoid the sciatic nerve zone',
    'Sciatica, piriformis irritation and hip abductor weakness causing a limp.'),
  P('thigh', 'Thigh', 'Femur (region)', 'Musculoskeletal', 'both', 'both', 'SMX', 166, 502,
    'Built around the femur, the longest and strongest bone.',
    'Quadriceps front (knee extension), hamstrings back (knee flexion, hip extension), adductors inner; femoral artery and nerve in front.',
    'Walking, running, jumping, squatting and standing stability.',
    'The femur can bear many times body weight|Quadriceps is among the strongest muscle groups|The femoral pulse is felt in the groin crease',
    'Femur fracture is a major injury; muscle strains are common in sport.'),
  P('knee', 'Knee', 'Genu', 'Musculoskeletal', 'both', 'both', 'SMX', 172, 588,
    'Largest joint: femur, tibia and patella (kneecap).',
    'Menisci cushion and stabilise; cruciate ligaments control front-back movement; collateral ligaments control side movement; quadriceps tendon holds the patella.',
    'Bearing weight while bending for walking, stairs, squatting and running.',
    'The patella increases quadriceps leverage by up to about 30%|Menisci distribute load across the joint|Knee cartilage has no direct blood supply',
    'ACL tears, meniscus injury, patellofemoral pain and osteoarthritis.'),
  P('lower-leg', 'Lower leg and calf', 'Crus', 'Musculoskeletal', 'both', 'both', 'SMX', 170, 652,
    'Tibia (shin bone) and fibula with powerful calf muscles.',
    'Gastrocnemius and soleus join into the Achilles tendon; front compartment lifts the foot; deep veins run with arteries.',
    'Push-off in walking and running, balance, and the calf muscle pump returning blood to the heart.',
    'The Achilles is the strongest tendon in the body|Soleus is a postural muscle active whenever you stand|Calf pump is called the second heart',
    'Shin splints, Achilles rupture, deep vein thrombosis and compartment syndrome.'),
  P('ankle', 'Ankle', 'Talocrural joint', 'Musculoskeletal', 'both', 'both', 'SMX', 170, 724,
    'Hinge of tibia, fibula and talus.',
    'Medial and lateral ligaments, Achilles tendon behind, tendons and nerves passing to the foot.',
    'Dorsiflexion and plantarflexion for walking, running and balance on uneven ground.',
    'It bears the highest forces per unit area of any joint in running|Lateral sprains are the commonest sports injury|The talus has no muscle attachments',
    'Sprains, fractures and chronic instability.'),
  P('foot', 'Foot', 'Pes', 'Musculoskeletal', 'both', 'both', 'SMX', 168, 756,
    '26 bones forming arches that act as spring and lever.',
    'Tarsals, metatarsals and phalanges; plantar fascia and intrinsic muscles maintain medial and lateral arches.',
    'Support, shock absorption, balance and propulsion; rich sole sensation informs posture.',
    'A quarter of all your bones are in your feet|The arch stores and returns elastic energy each step|Feet contain about 200,000 nerve endings',
    'Plantar fasciitis, bunions, flat foot and diabetic foot ulcers.'),
  P('toes', 'Toes', 'Digiti pedis', 'Musculoskeletal', 'both', 'both', 'SX', 160, 782,
    'Five toes; the big toe (hallux) is key for push-off.',
    'Phalanges with flexor and extensor tendons, sesamoid bones under the big toe joint, nails protecting tips.',
    'Balance, grip on ground and final propulsion in gait.',
    'The big toe bears much of the load at push-off|Toes splay to widen the base when balancing|Sesamoids act as pulleys for tendons',
    'Ingrown nails, hammer toes, gout in the big toe joint and fractures.'),
  P('blood-vessels', 'Blood vessels and blood', 'Vasa sanguinea', 'Cardiovascular', 'both', 'both', 'O', 292, 250,
    'About 100,000 km of vessels carrying about 5 litres of blood.',
    'Arteries carry blood from the heart, capillaries exchange materials, veins return blood with valves. Blood contains red cells, white cells, platelets and plasma.',
    'Delivery of oxygen and nutrients, removal of waste, immune defence, clotting and temperature control.',
    'Red blood cells live about 120 days|Capillaries are one cell thick|Bone marrow makes millions of blood cells every second',
    'Atherosclerosis, hypertension, anaemia, clots and bleeding disorders.'),
  P('lymph-immune', 'Lymphatic and immune system', 'Systema lymphaticum', 'Immune', 'both', 'both', 'O', 96, 196,
    'Network of vessels, nodes, spleen, thymus and bone marrow.',
    'Lymph drains tissue fluid back to veins; nodes filter it; lymphocytes (B and T cells) and antibodies provide specific immunity; innate cells give rapid defence.',
    'Fluid balance, fat absorption from gut, and defence against infection and abnormal cells.',
    'The thymus trains T cells and shrinks after puberty|You have roughly 600 lymph nodes|Memory cells can protect for decades after vaccination',
    'Autoimmune disease, immunodeficiency, allergy and lymphoma.'),
  P('bones', 'Skeleton (all bones)', 'Skeleton', 'Skeletal', 'both', 'both', 'X', 234, 520,
    '206 bones in the adult skeleton.',
    'Compact and spongy bone with marrow inside many bones; joints, cartilage, ligaments and tendons complete the system. Bone constantly remodels.',
    'Support, protection, movement levers, mineral storage (calcium, phosphate) and blood cell production in marrow.',
    'Babies are born with about 300 bones that fuse|Bone is stronger than concrete weight for weight|Half of bone mass is replaced roughly every decade',
    'Osteoporosis, fractures, arthritis and vitamin D deficiency.'),
  P('muscles', 'Muscular system', 'Musculi', 'Musculoskeletal', 'both', 'both', 'M', 238, 186,
    'Over 600 skeletal muscles, about 40% of body mass.',
    'Muscle fibres contain actin and myosin filaments that slide to contract; tendons attach muscle to bone; motor units grade force.',
    'Movement, posture, breathing, facial expression, heat production and joint stability.',
    'Smiling uses about a dozen muscles, frowning more|Muscles can only pull, never push|Shivering is rapid muscle contraction to make heat',
    'Strains, muscular dystrophies, myositis and age-related sarcopenia.'),
  // ---- Reproductive and chest ----
  P('breasts', 'Breasts', 'Mammae', 'Reproductive', 'both', 'front', 'SO', 177, 224,
    'Mammary glands on the chest; developed in females, present in rudimentary form in males.',
    '15 to 20 lobes of glandular tissue with ducts opening at the nipple, supported by Cooper ligaments, with fat and skin. Areola surrounds the nipple.',
    'Milk production and feeding in females under prolactin and oxytocin; erogenous sensation in both sexes.',
    'Milk is produced on demand, supply follows feeding|Male breast tissue can also develop cancer, though rarely|Breast size mainly reflects fat, not gland amount',
    'Mastitis, cysts, fibroadenoma and breast cancer; new lumps or skin changes need assessment.'),
  P('penis', 'Penis', 'Penis', 'Reproductive', 'male', 'front', 'SO', 200, 446,
    'Male external genital organ for urination and sexual reproduction.',
    'Root, shaft and glans; two corpora cavernosa and one corpus spongiosum of erectile tissue around the urethra; foreskin (prepuce) covers the glans in uncircumcised males.',
    'Conducts urine from bladder; erection (blood filling erectile tissue under parasympathetic control) enables intercourse and semen delivery.',
    'Erection is a vascular event controlled by nitric oxide signalling|The glans is richly supplied with sensory nerves|No bone is present in the human penis, unlike many mammals',
    'Erectile dysfunction can signal cardiovascular disease; phimosis, Peyronie disease, infections and penile cancer also occur.'),
  P('scrotum-testes', 'Scrotum and testes', 'Scrotum, testes', 'Reproductive', 'male', 'front', 'SO', 200, 474,
    'Testes sit in the scrotal sac outside the abdomen.',
    'Each testis contains seminiferous tubules where sperm form, and Leydig cells making testosterone; epididymis on the back stores and matures sperm; spermatic cord carries vessels and vas deferens.',
    'Sperm production (spermatogenesis, about 64 days) and testosterone secretion for male development, libido, muscle and bone.',
    'Scrotal temperature is kept about 2 to 3 degrees below core temperature for sperm production|Millions of sperm are produced daily|The left testis often hangs slightly lower',
    'Testicular torsion is a surgical emergency; varicocele, hydrocele, infertility and testicular cancer; self-examination helps early detection.'),
  P('prostate', 'Prostate gland', 'Prostata', 'Reproductive', 'male', 'front', 'O', 200, 426,
    'Walnut-sized gland below the bladder, around the urethra.',
    'Glandular and muscular tissue in zones; the peripheral zone is where most cancers arise; ducts open into the urethra.',
    'Secretes alkaline fluid forming about a third of semen volume, nourishing and protecting sperm.',
    'It grows with age under androgen influence|PSA blood test measures a prostate protein|It can be felt through the rectal wall on examination',
    'Benign enlargement causing urinary symptoms, prostatitis and prostate cancer.'),
  P('vas-seminal', 'Vas deferens and seminal vesicles', 'Ductus deferens, vesiculae seminales', 'Reproductive', 'male', 'front', 'O', 172, 428,
    'Tubes and glands completing the male tract.',
    'Vas deferens carries sperm from epididymis to ejaculatory duct; seminal vesicles behind the bladder add fructose-rich fluid; bulbourethral glands add lubricating mucus.',
    'Transport of sperm and production of most semen volume, fuelling sperm motility.',
    'Semen is mostly fluid from seminal vesicles and prostate, sperm are a small fraction|Vasectomy cuts the vas deferens and does not affect testosterone|Fructose in semen powers sperm movement',
    'Obstruction causes infertility; infection can inflame the tract.'),
  P('vulva', 'Vulva', 'Vulva', 'Reproductive', 'female', 'front', 'SO', 200, 446,
    'Female external genitalia, collectively the vulva.',
    'Mons pubis, labia majora and minora, clitoral glans and hood, urethral opening, vaginal opening and Bartholin glands for lubrication.',
    'Protects internal openings, directs urine flow, and provides sexual sensation, especially via the clitoris.',
    'Labia vary widely in size, colour and symmetry; variation is normal|Bartholin glands lubricate the vaginal opening|Pubic hair reduces friction and protects skin',
    'Vulvitis, Bartholin cysts, lichen sclerosus and vulval cancer; persistent itching or skin change should be checked.'),
  P('clitoris', 'Clitoris', 'Clitoris', 'Reproductive', 'female', 'front', 'SO', 200, 436,
    'Erectile sensory organ, mostly internal.',
    'Glans visible externally; body and two crura extend internally around the vagina, with erectile tissue similar to the penis; dense sensory nerve supply from the pudendal nerve.',
    'Sexual pleasure; engorgement during arousal. It has no urinary or reproductive tract role.',
    'The internal structure is much larger than the visible glans|It contains thousands of nerve endings|It develops from the same embryonic tissue as the penis',
    'Pain, skin conditions and rarely clitoral pathology; normal anatomy is often under-taught.'),
  P('vagina', 'Vagina', 'Vagina', 'Reproductive', 'female', 'front', 'O', 200, 432,
    'Muscular canal from vulva to cervix, about 7 to 10 cm long.',
    'Elastic fibromuscular walls with rugae, lined by stratified epithelium; lactobacilli keep it acidic (pH about 3.8 to 4.5); hymen is a variable fold at the opening.',
    'Menstrual outflow, intercourse, and birth canal; acidity defends against infection.',
    'It is self-cleaning; douching disrupts protective bacteria|Walls expand greatly during childbirth|Normal discharge varies across the cycle',
    'Thrush, bacterial vaginosis, sexually transmitted infections and prolapse.'),
  P('cervix', 'Cervix', 'Cervix uteri', 'Reproductive', 'female', 'front', 'O', 200, 416,
    'Lower neck of the uterus opening into the vagina.',
    'Fibromuscular canal with mucus-producing glands; transformation zone where most cervical cancers begin.',
    'Produces mucus that changes with the cycle to aid or block sperm; stays closed in pregnancy and dilates in labour.',
    'Cervical screening detects precancerous changes from HPV|Mucus becomes clear and stretchy near ovulation|It dilates to about 10 cm in labour',
    'HPV infection, cervical intraepithelial neoplasia and cervical cancer; vaccination prevents most cases.'),
  P('uterus', 'Uterus (womb)', 'Uterus', 'Reproductive', 'female', 'front', 'O', 200, 398,
    'Pear-shaped muscular organ in the pelvis, about 7.5 cm long when not pregnant.',
    'Fundus, body and cervix; wall layers: endometrium (lining), myometrium (muscle) and perimetrium. Supported by ligaments and pelvic floor.',
    'Menstruation when the endometrium sheds; implantation and growth of a pregnancy; contractions expel the baby and placenta.',
    'In pregnancy it expands to hold a full-term baby and about 5 litres|Myometrium is among the strongest muscles by force|Endometrium rebuilds every cycle under oestrogen and progesterone',
    'Fibroids, endometriosis, adenomyosis, prolapse and endometrial cancer.'),
  P('ovaries-tubes', 'Ovaries and fallopian tubes', 'Ovaria, tubae uterinae', 'Reproductive', 'female', 'front', 'O', 164, 398,
    'Paired gonads and tubes either side of the uterus.',
    'Ovaries contain follicles with oocytes and produce oestrogen and progesterone; fallopian tubes with fimbriae capture the egg and carry it by cilia and peristalsis.',
    'Ovulation of usually one egg per cycle, hormone production, and the site where fertilisation normally occurs.',
    'A female is born with all her oocytes, about 1 to 2 million, declining over life|Fertilisation happens in the tube, not the uterus|Ovarian hormones drive the menstrual cycle and bone health',
    'Polycystic ovary syndrome, cysts, ectopic pregnancy, torsion and ovarian cancer.'),
  // ---- Hormones, nerves and sexual health ----
  P('hormones', 'Hormones (endocrine system)', 'Systema endocrinum', 'Endocrine', 'both', 'front', 'O', 200, 186,
    'Chemical messengers released into blood by glands, acting on distant target cells with matching receptors.',
    'Hypothalamus and pituitary in the brain command most glands: thyroid (T3, T4), parathyroids (PTH, calcium), adrenals (cortisol, aldosterone, adrenaline), pancreas (insulin, glucagon), gonads (testosterone, oestrogen, progesterone), pineal (melatonin), plus local hormones from gut, kidney, heart and fat.',
    'Growth, metabolism, stress response, blood pressure, blood sugar, sleep, puberty, menstrual cycle, pregnancy, mood and sexual function, mostly through negative feedback loops that keep levels in range.',
    'Hormones act at extremely low concentrations, often parts per billion|Feedback loops work like a thermostat: high levels switch off the signal that raised them|Melatonin rises in darkness and sets sleep timing|Cortisol peaks in the morning and rises with stress',
    'Diabetes, thyroid disease, PCOS, Cushing syndrome and pituitary tumours are endocrine disorders; blood tests are interpreted with time of day and cycle phase.'),
  P('pituitary', 'Pituitary gland and hypothalamus', 'Hypophysis, hypothalamus', 'Endocrine', 'both', 'both', 'O', 200, 88,
    'Master control centre at the base of the brain, pea-sized pituitary under the hypothalamus.',
    'Hypothalamus senses blood and brain signals and releases controlling hormones; anterior pituitary makes growth hormone, TSH, ACTH, LH, FSH and prolactin; posterior pituitary releases ADH (water balance) and oxytocin (labour, milk let-down, bonding).',
    'Coordinates growth, thyroid and adrenal activity, puberty, ovulation, sperm production, lactation, thirst and temperature.',
    'LH surge triggers ovulation|Prolactin rises after birth to make milk|ADH concentrates urine when you are dehydrated|The pituitary sits in a bony saddle called the sella turcica',
    'Pituitary adenomas can overproduce hormones or press on the optic nerves, affecting side vision.'),
  P('adrenals', 'Adrenal glands', 'Glandulae suprarenales', 'Endocrine', 'both', 'both', 'O', 246, 314,
    'Triangular glands on top of each kidney.',
    'Outer cortex makes cortisol (stress and metabolism), aldosterone (salt and blood pressure) and weak androgens; inner medulla makes adrenaline and noradrenaline for fight or flight.',
    'Stress response, blood pressure and electrolyte control, energy mobilisation and alertness.',
    'Adrenaline raises heart rate and opens airways within seconds|Cortisol follows a daily rhythm, highest on waking|Aldosterone tells kidneys to retain sodium and water',
    'Addison disease (too little cortisol) can be life-threatening; Cushing syndrome is cortisol excess.'),
  P('testosterone', 'Testosterone', 'Testosteronum', 'Endocrine', 'male', 'front', 'O', 216, 478,
    'Main male sex hormone, made by Leydig cells in the testes under LH control.',
    'Steroid hormone travelling in blood bound to SHBG and albumin; converted in some tissues to dihydrotestosterone (DHT) or oestradiol, both biologically active.',
    'Puberty: voice deepening, facial and body hair, muscle and bone growth, penis and testes growth; adult: sperm production, libido, erections, mood, red blood cell production.',
    'Levels peak in the morning and decline slowly with age|Some testosterone converts to oestrogen, which men need for bone health|External anabolic steroids suppress natural production and sperm',
    'Low testosterone causes low libido, fatigue and infertility; testing needs morning blood samples, repeated.'),
  P('estrogen-progesterone', 'Oestrogen and progesterone', 'Oestrogenum, progesteronum', 'Endocrine', 'female', 'front', 'O', 248, 404,
    'Main female sex hormones, made by ovaries across the menstrual cycle.',
    'Oestrogen rises as a follicle grows before ovulation; after ovulation the corpus luteum makes progesterone (and oestrogen) to prepare the uterus. In pregnancy the placenta takes over production.',
    'Puberty: breast development, hip widening, pubic hair, growth; adult: cycle control, uterine lining, bone, brain, skin and vaginal health, pregnancy maintenance.',
    'Oestrogen protects bone, which is why bone loss speeds after menopause|Progesterone raises basal body temperature slightly after ovulation|Hormonal contraception works mainly by preventing ovulation',
    'PCOS, endometriosis, menopause symptoms and hormone-sensitive cancers involve these hormones.'),
  P('cranial-nerves', 'Cranial nerves', 'Nervi craniales', 'Nervous', 'both', 'front', 'O', 170, 96,
    '12 pairs of nerves leaving the brain directly.',
    'I smell, II vision, III IV VI eye movement, V face sensation and chewing, VII facial expression and taste, VIII hearing and balance, IX X swallowing, voice and organs, XI shoulder, XII tongue.',
    'Senses of the head, facial movement, speech, swallowing, and vagus nerve control of heart, lungs and gut.',
    'The vagus nerve is the longest cranial nerve, reaching the colon|Bell palsy affects facial nerve VII|Testing cranial nerves is a core neurological examination',
    'Stroke, tumours, infections and Bell palsy can affect individual nerves.'),
  P('peripheral-nerves', 'Peripheral nerves', 'Nervi peripherici', 'Nervous', 'both', 'both', 'O', 100, 330,
    'Nerves outside brain and spinal cord, reaching every tissue.',
    'Bundles of axons wrapped in myelin by Schwann cells; sensory fibres carry touch, pain, temperature and position; motor fibres command muscle; mixed nerves carry both.',
    'Sensation, movement, reflexes and automatic control of glands and vessels.',
    'Largest nerve is the sciatic, about as thick as a thumb|Peripheral axons can regrow about 1 mm a day after injury|Myelin speeds signals up to about 100 times',
    'Diabetic neuropathy, carpal tunnel, sciatica and nerve injuries.'),
  P('autonomic', 'Autonomic nervous system', 'Systema nervosum autonomicum', 'Nervous', 'both', 'both', 'O', 200, 252,
    'Automatic control of organs: sympathetic (fight or flight) and parasympathetic (rest and digest).',
    'Sympathetic outflow from thoracic and lumbar cord speeds heart, opens airways, dilates pupils; parasympathetic via vagus and sacral cord slows heart, drives digestion, erection and bladder emptying.',
    'Balances arousal and recovery, blood pressure, digestion, pupil size, sweating, sexual arousal and orgasm.',
    'Erection is parasympathetic, ejaculation is sympathetic|Heart rate variability reflects autonomic balance|Blushing and goosebumps are autonomic responses',
    'Autonomic dysfunction causes dizziness on standing, gastroparesis and erectile problems, often with diabetes.'),
  P('touch-receptors', 'Touch, pain and temperature receptors', 'Receptores sensorii', 'Senses', 'both', 'both', 'SO', 88, 430,
    'Specialised nerve endings in skin and tissues reporting the world and the body itself.',
    'Meissner corpuscles (light touch), Pacinian corpuscles (vibration), Merkel discs (pressure and texture), Ruffini endings (stretch), free nerve endings (pain, temperature, itch), plus proprioceptors in muscle and joints.',
    'Fine touch, grip control, balance, protection from injury, sexual sensation and body awareness.',
    'Fingertips and lips have the densest receptors, the back the sparsest|Pain signals travel in fast sharp and slow dull fibre types|Proprioception lets you touch your nose with eyes closed',
    'Neuropathy reduces protective sensation, a major risk for foot ulcers in diabetes.'),
  P('puberty', 'Puberty', 'Pubertas', 'Intimacy and health', 'both', 'front', 'S', 200, 182,
    'Hormone-driven maturation from child to adult body, usually starting between 8 and 14 years.',
    'Brain releases GnRH, pituitary releases LH and FSH, gonads produce testosterone or oestrogen. Growth spurt, body hair, voice change and testes growth in males; breast development, hip widening and first period (menarche) in females; acne and body odour in both.',
    'Sexual maturation and fertility, adult body shape, bone strength and brain development.',
    'Girls usually start puberty about a year before boys|The growth spurt adds roughly 20 to 25 cm of height|Timing varies widely and is largely genetic',
    'Very early or absent puberty should be assessed by a doctor.'),
  P('sexual-response', 'Sexual response cycle', 'Responsum sexuale', 'Intimacy and health', 'both', 'front', 'SO', 160, 446,
    'Four phases described by Masters and Johnson: excitement, plateau, orgasm, resolution.',
    'Excitement: blood flow to genitals rises, penis erects, vagina lubricates and swells, heart rate and breathing increase. Plateau: arousal intensifies. Orgasm: rhythmic pelvic muscle contractions, ejaculation in males. Resolution: body returns to baseline, with a refractory period in most males.',
    'Reproduction and pair bonding; sexual pleasure is a normal part of adult health.',
    'Arousal is vascular and nervous, not only psychological|Orgasm involves oxytocin and prolactin release|Desire, arousal and orgasm can each be affected separately by stress, illness or medicines',
    'Persistent pain, loss of desire or orgasm difficulties are common and treatable; consent and communication are essential in every sexual act.'),
  P('intercourse', 'Sexual intercourse', 'Coitus', 'Intimacy and health', 'both', 'front', 'SO', 240, 446,
    'Vaginal intercourse: penetration of the vagina by the erect penis, between consenting adults.',
    'Arousal first: vaginal lubrication and expansion, penile erection. Penetration and rhythmic movement increase stimulation; friction, pressure and position affect comfort and depth. Orgasm may occur for either partner; male ejaculation deposits semen near the cervix, from where sperm swim through cervical mucus, uterus and tubes.',
    'Reproduction when sperm meets egg, plus intimacy and pleasure. Pregnancy can occur without orgasm and from pre-ejaculate in some cases.',
    'Average vaginal length expands significantly with arousal|Pain during intercourse is not something to push through; it has treatable causes|Consent can be withdrawn at any point, and stopping is always required',
    'Use condoms for STI protection, contraception to prevent pregnancy, and seek care for pain, bleeding or discharge.'),
  P('erection-ejaculation', 'Erection and ejaculation', 'Erectio, ejaculatio', 'Intimacy and health', 'male', 'front', 'SO', 224, 462,
    'Two distinct processes: erection is blood flow, ejaculation is a spinal reflex.',
    'Sexual stimulation releases nitric oxide, arteries open, erectile tissue fills and veins compress. Emission moves semen into the urethra; expulsion contracts pelvic muscles in pulses. Orgasm usually accompanies ejaculation but they are separable.',
    'Enables intercourse and delivery of sperm into the vagina.',
    'Morning erections are normal and a sign of healthy blood flow|Erectile dysfunction can be an early warning of heart disease|Retrograde ejaculation sends semen into the bladder, harmless but affects fertility',
    'Persistent erectile difficulty deserves medical review, including blood pressure, diabetes and medicines.'),
  P('arousal-orgasm-female', 'Female arousal, lubrication and orgasm', 'Excitatio feminae', 'Intimacy and health', 'female', 'front', 'SO', 176, 462,
    'Arousal swells the vulva and clitoris and lubricates the vagina.',
    'Blood flow engorges labia, clitoral body and vaginal walls; fluid filters through vaginal walls as lubrication; uterus lifts and inner vagina expands. Orgasm is rhythmic contractions of pelvic floor and uterus, most reliably from clitoral stimulation.',
    'Comfortable intercourse, pleasure and possibly sperm transport; lubrication protects delicate tissue.',
    'Most women do not orgasm from penetration alone; clitoral stimulation is usually key|Lubrication varies with cycle, hormones, medicines and arousal time|Multiple orgasms are possible because there is usually no refractory period',
    'Dryness, pain or inability to orgasm are common and usually treatable; lubricants help and are safe with condoms if water or silicone based.'),
  P('menstrual-cycle', 'Menstrual cycle', 'Cyclus menstrualis', 'Intimacy and health', 'female', 'front', 'O', 176, 398,
    'Roughly monthly cycle preparing for possible pregnancy, typically 21 to 35 days in adults.',
    'Days 1 to 5: period, endometrium sheds. Follicular phase: FSH grows a follicle, oestrogen rebuilds lining. Mid-cycle LH surge triggers ovulation. Luteal phase: progesterone prepares lining; if no pregnancy, hormones fall and the next period starts.',
    'Releases an egg and prepares the uterus; the cycle also reflects overall hormonal health.',
    'Ovulation usually occurs about 14 days before the next period, not always day 14|An egg survives 12 to 24 hours, sperm up to 5 days|Period blood loss is typically 30 to 80 ml',
    'Very heavy, painful, irregular or absent periods should be assessed; severe pain is not normal.'),
  P('fertilization-pregnancy', 'Fertilization, pregnancy and childbirth', 'Fertilizatio, graviditas', 'Intimacy and health', 'female', 'front', 'O', 224, 398,
    'From one cell to a baby in about 40 weeks.',
    'Sperm fertilizes egg in the fallopian tube; embryo implants in endometrium about a week later; placenta forms, exchanging oxygen and nutrients and making hCG, progesterone and oestrogen. Trimesters: organs form, then growth, then maturation. Labour: cervix dilates, baby descends and is born, placenta follows; oxytocin drives contractions and milk let-down.',
    'Reproduction and continuation of the species; breastfeeding provides nutrition and antibodies.',
    'hCG is what pregnancy tests detect|The placenta is an organ made by the baby, shared with the mother|Uterus grows from about 70 g to about 1 kg in pregnancy',
    'Antenatal care, folic acid before conception, and urgent care for bleeding, severe headache or reduced fetal movement.'),
  P('contraception-sti', 'Contraception and STI prevention', 'Contraceptio', 'Intimacy and health', 'both', 'front', 'S', 252, 428,
    'Preventing pregnancy and sexually transmitted infections are two separate jobs.',
    'Most effective contraception: implant and IUDs, over 99% effective. Pill, patch, ring about 93% with typical use. Condoms about 87% typical use for pregnancy and are the only method that also prevents STIs. Emergency contraception works best as soon as possible after unprotected sex. STIs include chlamydia, gonorrhoea, syphilis, HIV, HPV and herpes; many have no symptoms.',
    'Family planning, sexual health and disease prevention.',
    'Withdrawal and fertility apps are among the least effective methods|HPV vaccination prevents most cervical cancers and genital warts|Regular STI testing is recommended with new or multiple partners, even without symptoms',
    'PrEP prevents HIV for people at higher risk; post-exposure prophylaxis must start within 72 hours.'),
];

const LAYERS: { id: Layer; label: string; code: string; hint: string }[] = [
  { id: 'surface', label: 'Body surface', code: 'S', hint: 'External anatomy, exactly as it is' },
  { id: 'muscles', label: 'Muscles', code: 'M', hint: '600+ skeletal muscles' },
  { id: 'organs', label: 'Organs', code: 'O', hint: 'Internal organs and systems' },
  { id: 'xray', label: 'X-ray', code: 'X', hint: 'Skeleton, 206 bones' },
];

const SKIN_TONES = [
  { name: 'Light', light: '#f6d7b8', mid: '#eec39e', dark: '#d99e73', deep: '#b97a4e' },
  { name: 'Medium', light: '#eec39e', mid: '#dda273', dark: '#c07f52', deep: '#96603a' },
  { name: 'Tan', light: '#dda273', mid: '#c07f52', dark: '#9c6238', deep: '#774826' },
  { name: 'Deep', light: '#b97a4e', mid: '#96603a', dark: '#774826', deep: '#57331a' },
];
interface FigureProps {
  tone?: typeof SKIN_TONES[number];
  sex: Sex;
  side: Side;
  layer: Layer;
  uid: string;
  viewBox?: string;
  hotspots?: Part[];
  selectedId?: string;
  onPick?: (part: Part) => void;
}

function BodyFigure({ tone = SKIN_TONES[0], sex, side, layer, uid, viewBox = '0 0 400 800', hotspots = [], selectedId, onPick }: FigureProps) {
  const female = sex === 'female';
  const xray = layer === 'xray';
  const skin = xray ? '#101827' : layer === 'muscles' ? `url(#muscle-${uid})` : layer === 'organs' ? 'rgba(232,184,150,0.34)' : `url(#skin-${uid})`;
  const skinLine = xray ? '#3b4a63' : 'rgba(120,72,40,0.16)';
  const body = female
    ? 'M176,128 C150,136 136,150 134,174 C132,208 140,248 150,286 C157,316 155,344 144,376 C134,406 136,444 143,500 C148,544 148,574 153,600 C157,640 156,690 158,728 L154,760 C153,779 168,789 182,783 L186,730 C188,684 186,640 188,598 C190,544 194,492 200,454 C206,492 210,544 212,598 C214,640 212,684 214,730 L218,783 C232,789 247,779 246,760 L242,728 C244,690 243,640 247,600 C252,574 252,544 257,500 C264,444 266,406 256,376 C245,344 243,316 250,286 C260,248 268,208 266,174 C264,150 250,136 224,128 C214,139 186,139 176,128 Z'
    : 'M172,126 C138,134 120,150 120,178 C120,216 132,260 142,300 C148,330 146,362 144,396 C142,442 146,500 150,554 C152,580 152,602 154,626 C156,670 156,706 158,730 L155,762 C154,780 169,789 182,784 L186,730 C188,680 186,636 188,596 C190,542 194,492 200,456 C206,492 210,542 212,596 C214,636 212,680 214,730 L218,784 C231,789 246,780 245,762 L242,730 C244,706 244,670 246,626 C248,602 248,580 250,554 C254,500 258,442 256,396 C254,362 252,330 258,300 C268,260 280,216 280,178 C280,150 262,134 228,126 C216,138 184,138 172,126 Z';
  const armL = female
    ? 'M142,156 C122,166 113,196 111,242 C109,302 107,362 103,410 L101,436 C100,452 107,466 115,464 C123,462 125,446 127,426 C131,376 137,298 143,228 C146,194 152,168 142,156 Z'
    : 'M132,152 C108,164 98,198 96,246 C94,306 92,364 88,410 L86,436 C85,454 93,468 102,466 C111,464 113,446 115,424 C119,372 126,296 134,224 C137,190 144,164 132,152 Z';
  const armR = female
    ? 'M258,156 C278,166 287,196 289,242 C291,302 293,362 297,410 L299,436 C300,452 293,466 285,464 C277,462 275,446 273,426 C269,376 263,298 257,228 C254,194 248,168 258,156 Z'
    : 'M268,152 C292,164 302,198 304,246 C306,306 308,364 312,410 L314,436 C315,454 307,468 298,466 C289,464 287,446 285,424 C281,372 274,296 266,224 C263,190 256,164 268,152 Z';
  const handX = female ? [114, 286] : [101, 299];
  const bone = { stroke: '#e8edf5', strokeWidth: 7, strokeLinecap: 'round' as const, fill: 'none' };
  const boneThin = { ...bone, strokeWidth: 4 };
  return (
    <svg className="anatomy-svg" viewBox={viewBox} role="img" aria-label={`${sex} human body, ${side} view, ${layer} layer`}>
      <defs>
        <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone.dark} /><stop offset="0.28" stopColor={tone.mid} /><stop offset="0.5" stopColor={tone.light} /><stop offset="0.72" stopColor={tone.mid} /><stop offset="1" stopColor={tone.dark} />
        </linearGradient>
        <linearGradient id={`muscle-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7e272e" /><stop offset="0.5" stopColor="#b83a42" /><stop offset="1" stopColor="#7e272e" />
        </linearGradient>
        <radialGradient id={`organ-${uid}`} cx="0.4" cy="0.35" r="0.9">
          <stop offset="0" stopColor="#f2a49b" /><stop offset="1" stopColor="#c75b63" />
        </radialGradient>
        <radialGradient id={`breast-${uid}`} cx="0.5" cy="0.38" r="0.75">
          <stop offset="0" stopColor={tone.light} /><stop offset="0.75" stopColor={tone.mid} /><stop offset="1" stopColor={tone.dark} />
        </radialGradient>
        <filter id={`soft-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      {xray && <rect x="0" y="0" width="400" height="800" fill="#070d18" />}
      <path d={armL} fill={skin} stroke={skinLine} strokeWidth="1.2" />
      <path d={armR} fill={skin} stroke={skinLine} strokeWidth="1.2" />
      {handX.map((cx) => (
        <g key={cx} fill={skin} stroke={skinLine} strokeWidth="1">
          <ellipse cx={cx} cy="452" rx="13" ry="21" />
          <rect x={cx - 11} y="464" width="5.5" height="24" rx="2.7" />
          <rect x={cx - 4} y="467" width="5.5" height="27" rx="2.7" />
          <rect x={cx + 3} y="465" width="5.5" height="24" rx="2.7" />
          <rect x={cx + 9} y="458" width="5" height="18" rx="2.5" />
        </g>
      ))}
      <path d={body} fill={skin} stroke={skinLine} strokeWidth="1.2" />
      <path d="M184,104 L216,104 L220,140 C208,148 192,148 180,140 Z" fill={skin} />
      <ellipse cx="161" cy="78" rx="8" ry="13" fill={skin} />
      <ellipse cx="239" cy="78" rx="8" ry="13" fill={skin} />
      <path d="M200,20 C227,20 239,44 237,72 C235,99 223,122 200,126 C177,122 165,99 163,72 C161,44 173,20 200,20 Z" fill={skin} stroke={skinLine} strokeWidth="1.2" />
      <g stroke={skinLine} strokeWidth="1.6" strokeLinecap="round">
        <path d="M160,776 L159,786 M170,779 L170,789 M180,778 L181,787" />
        <path d="M240,776 L241,786 M230,779 L230,789 M220,778 L219,787" />
      </g>

      {layer === 'surface' && (
        <g>
          <ellipse cx="200" cy="138" rx="24" ry="9" fill="rgba(120,72,40,0.16)" />
          <path d="M152,300 C158,340 156,380 150,414 M248,300 C242,340 244,380 250,414" stroke="rgba(120,72,40,0.10)" strokeWidth="10" fill="none" />
          <path d="M190,470 C192,530 190,560 188,592 M210,470 C208,530 210,560 212,592" stroke="rgba(120,72,40,0.10)" strokeWidth="8" fill="none" />
        </g>
      )}

      {layer === 'surface' && side === 'front' && (
        <g>
          <path d={female
            ? 'M162,78 C158,34 176,14 200,14 C224,14 242,34 238,78 C240,116 244,150 240,184 C230,190 226,170 226,132 C226,96 224,58 200,50 C176,58 174,96 174,132 C174,170 170,190 160,184 C156,150 160,116 162,78 Z'
            : 'M163,70 C164,34 180,16 200,16 C220,16 236,34 237,70 C228,48 216,42 200,43 C184,42 172,48 163,70 Z'} fill="#35241a" />
          <path d="M172,70 Q181,65 190,70 M210,70 Q219,65 228,70" stroke="#35241a" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M173,80 Q181,75 189,80 Q181,85 173,80 Z M211,80 Q219,75 227,80 Q219,85 211,80 Z" fill="#fff" />
          <circle cx="181" cy="80" r="3.1" fill="#3a2417" /><circle cx="219" cy="80" r="3.1" fill="#3a2417" />
          <path d="M200,84 C198,92 196,97 195,101 C198,104 203,104 206,101" stroke="rgba(120,72,40,0.55)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <ellipse cx="176" cy="98" rx="9" ry="5" fill="rgba(210,120,100,0.22)" />
          <ellipse cx="224" cy="98" rx="9" ry="5" fill="rgba(210,120,100,0.22)" />
          <path d="M187,112 C193,108 197,110 200,112 C203,110 207,108 213,112 C208,119 192,119 187,112 Z" fill="#b45a5e" />
          {female ? (
            <g>
              <path d="M199,192 C184,182 160,186 152,206 C145,226 154,250 174,255 C194,260 203,240 201,216 C200,206 200,198 199,192 Z" fill={`url(#breast-${uid})`} />
              <path d="M201,192 C216,182 240,186 248,206 C255,226 246,250 226,255 C206,260 197,240 199,216 C200,206 200,198 201,192 Z" fill={`url(#breast-${uid})`} />
              <circle cx="176" cy="226" r="6" fill="#b07a68" opacity="0.55" /><circle cx="224" cy="226" r="6" fill="#b07a68" opacity="0.55" />
              <circle cx="176" cy="226" r="2.4" fill="#7d463c" opacity="0.8" /><circle cx="224" cy="226" r="2.4" fill="#7d463c" opacity="0.8" />
            </g>
          ) : (
            <g>
              <path d="M138,206 C158,192 186,190 198,202 C196,222 182,234 162,232 C144,230 134,220 138,206 Z" fill="rgba(255,220,190,0.20)" />
              <path d="M262,206 C242,192 214,190 202,202 C204,222 218,234 238,232 C256,230 266,220 262,206 Z" fill="rgba(255,220,190,0.20)" />
              <path d="M142,228 C162,240 186,240 198,230 M258,228 C238,240 214,240 202,230" stroke="rgba(120,72,40,0.35)" strokeWidth="3" fill="none" />
              <circle cx="168" cy="216" r="4.5" fill="#a96a5e" /><circle cx="232" cy="216" r="4.5" fill="#a96a5e" />
              <path d="M200,252 L200,344 M174,282 L226,282 M176,312 L224,312" stroke="rgba(120,72,40,0.22)" strokeWidth="3" />
              <path d="M168,356 C180,392 190,416 196,436 M232,356 C220,392 210,416 204,436" stroke="rgba(120,72,40,0.25)" strokeWidth="3.5" fill="none" />
            </g>
          )}
          <g stroke="rgba(120,72,40,0.30)" strokeWidth="2.4" fill="none" strokeLinecap="round">
            <path d="M200,158 C182,150 164,150 150,160 M200,158 C218,150 236,150 250,160" />
            <path d="M200,168 L200,196" strokeWidth="2" />
            <path d="M156,262 C168,274 184,280 198,280 M244,262 C232,274 216,280 202,280" strokeWidth="2" />
            <path d="M152,398 C164,390 180,388 192,394 M248,398 C236,390 220,388 208,394" />
            <path d="M172,470 C168,520 168,556 172,586 M228,470 C232,520 232,556 228,586" strokeWidth="2" />
            <path d="M162,626 C166,660 166,694 164,722 M238,626 C234,660 234,694 236,722" strokeWidth="2" />
            <path d="M186,128 C190,140 196,146 200,148 C204,146 210,140 214,128" strokeWidth="2" />
          </g>
          <ellipse cx="200" cy="350" rx="3.6" ry="5.5" fill="rgba(120,72,40,0.55)" />
          {female ? (
            <g>
              <path d="M176,420 C188,410 212,410 224,420 C222,442 214,458 200,460 C186,458 178,442 176,420 Z" fill="rgba(217,158,115,0.75)" />
              <path d="M200,428 C193,436 191,448 196,458 M200,428 C207,436 209,448 204,458" stroke="#9c5f4c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              <path d="M200,434 L200,456" stroke="#8a4f3e" strokeWidth="2" strokeLinecap="round" />
              <circle cx="200" cy="432" r="3" fill="#9c5f4c" />
            </g>
          ) : (
            <g>
              <ellipse cx="200" cy="472" rx="19" ry="17" fill="#cf9470" />
              <path d="M200,456 L200,486" stroke="rgba(120,72,40,0.45)" strokeWidth="2" />
              <path d="M190,428 C190,446 191,458 194,466 C197,472 203,472 206,466 C209,458 210,446 210,428 C204,424 196,424 190,428 Z" fill="#dba27b" stroke="rgba(120,72,40,0.35)" />
              <ellipse cx="200" cy="464" rx="8.5" ry="7" fill="#c98a72" />
            </g>
          )}
        </g>
      )}

      {layer === 'surface' && side === 'back' && (
        <g>
          <path d={female
            ? 'M162,80 C158,32 178,12 200,12 C222,12 242,32 238,80 C242,140 246,196 238,238 C224,248 214,224 212,180 L188,180 C186,224 176,248 162,238 C154,196 158,140 162,80 Z'
            : 'M163,74 C164,34 180,14 200,14 C220,14 236,34 237,74 C236,96 228,112 200,114 C172,112 164,96 163,74 Z'} fill="#35241a" />
          <path d="M158,196 C176,186 192,196 194,224 C186,248 164,252 154,232 C148,216 150,202 158,196 Z" fill="rgba(120,72,40,0.15)" />
          <path d="M242,196 C224,186 208,196 206,224 C214,248 236,252 246,232 C252,216 250,202 242,196 Z" fill="rgba(120,72,40,0.15)" />
          <path d="M200,150 L200,404" stroke="rgba(120,72,40,0.38)" strokeWidth="4" />
          <path d="M164,268 C178,300 186,330 188,362 M236,268 C222,300 214,330 212,362" stroke="rgba(120,72,40,0.22)" strokeWidth="5" fill="none" />
          <ellipse cx="172" cy="440" rx="29" ry="36" fill="rgba(246,210,174,0.55)" />
          <ellipse cx="228" cy="440" rx="29" ry="36" fill="rgba(246,210,174,0.55)" />
          <path d="M200,404 L200,472 M148,462 C166,476 188,478 198,468 M252,462 C234,476 212,478 202,468" stroke="rgba(120,72,40,0.35)" strokeWidth="3" fill="none" />
          <path d="M154,596 C166,604 180,604 190,596 M246,596 C234,604 220,604 210,596" stroke="rgba(120,72,40,0.3)" strokeWidth="3" fill="none" />
        </g>
      )}

      {layer === 'muscles' && (
        <g fill="rgba(255,150,140,0.45)" stroke="rgba(90,16,22,0.55)" strokeWidth="1.5">
          <ellipse cx="168" cy="208" rx="31" ry="23" /><ellipse cx="232" cy="208" rx="31" ry="23" />
          {[262, 292, 322].map((y) => (<g key={y}><rect x="172" y={y} width="24" height="24" rx="7" /><rect x="204" y={y} width="24" height="24" rx="7" /></g>))}
          <circle cx="132" cy="184" r="25" /><circle cx="268" cy="184" r="25" />
          <ellipse cx="112" cy="248" rx="16" ry="40" transform="rotate(8 112 248)" />
          <ellipse cx="288" cy="248" rx="16" ry="40" transform="rotate(-8 288 248)" />
          <ellipse cx="104" cy="356" rx="13" ry="42" transform="rotate(5 104 356)" />
          <ellipse cx="296" cy="356" rx="13" ry="42" transform="rotate(-5 296 356)" />
          <ellipse cx="174" cy="512" rx="23" ry="60" /><ellipse cx="226" cy="512" rx="23" ry="60" />
          <ellipse cx="170" cy="650" rx="16" ry="42" /><ellipse cx="230" cy="650" rx="16" ry="42" />
          {side === 'back' && (<g><ellipse cx="200" cy="214" rx="47" ry="60" /><ellipse cx="172" cy="440" rx="29" ry="36" /><ellipse cx="228" cy="440" rx="29" ry="36" /></g>)}
          {side === 'front' && (<g fill="#fff" stroke="none"><ellipse cx="181" cy="80" rx="8" ry="5" /><ellipse cx="219" cy="80" rx="8" ry="5" /></g>)}
        </g>
      )}

      {layer === 'organs' && (
        <g stroke="rgba(90,30,40,0.45)" strokeWidth="1.5">
          <g fill="#e8a7b8">
            <ellipse cx="182" cy="52" rx="23" ry="27" /><ellipse cx="218" cy="52" rx="23" ry="27" />
            <path d="M166,44 Q182,32 196,44 M204,44 Q218,32 234,44 M168,62 Q184,52 196,62 M204,62 Q216,52 232,62" fill="none" stroke="#b96a82" strokeWidth="2.5" />
          </g>
          <rect x="193" y="118" width="14" height="62" rx="6" fill="#d9b8a6" />
          <path d="M200,180 L168,206 M200,180 L232,206" stroke="#d9b8a6" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M186,196 Q146,196 140,244 Q138,282 168,284 Q190,284 190,244 Z" fill="#e58b93" />
          <path d="M214,196 Q254,196 260,244 Q262,282 232,284 Q210,284 210,244 Z" fill="#e58b93" />
          <path className="anatomy-heart" d="M200,206 Q226,200 230,226 Q232,254 208,268 Q190,258 188,234 Q188,212 200,206 Z" fill={`url(#organ-${uid})`} />
          <path d="M142,292 Q200,272 252,288 Q248,318 196,320 Q150,318 142,292 Z" fill="#9c4a3c" />
          <ellipse cx="182" cy="314" rx="10" ry="14" fill="#5f7d4f" />
          <path d="M224,286 Q254,292 246,318 Q228,330 214,316 Q208,296 224,286 Z" fill="#e0a184" />
          <ellipse cx="256" cy="300" rx="12" ry="20" fill="#7d4a72" transform="rotate(18 256 300)" />
          <path d="M176,322 Q210,312 232,322 Q210,334 178,332 Z" fill="#e8c39a" />
          <ellipse cx="156" cy="332" rx="14" ry="24" fill="#a03d4e" transform="rotate(-10 156 332)" />
          <ellipse cx="244" cy="332" rx="14" ry="24" fill="#a03d4e" transform="rotate(10 244 332)" />
          <rect x="152" y="340" width="96" height="62" rx="26" fill="#d98a7d" />
          <path d="M164,356 Q186,344 204,356 Q224,368 240,354 M164,378 Q188,366 206,378 Q226,390 240,376" stroke="#a85a4c" strokeWidth="4" fill="none" />
          <ellipse cx="200" cy="414" rx="24" ry="19" fill="#e6c46a" />
          {female ? (
            <g>
              <path d="M200,382 Q224,382 222,406 Q220,426 200,428 Q180,426 178,406 Q176,382 200,382 Z" fill="#c96a7d" />
              <path d="M182,392 Q162,384 158,398 M218,392 Q238,384 242,398" stroke="#c96a7d" strokeWidth="6" fill="none" strokeLinecap="round" />
              <ellipse cx="154" cy="402" rx="11" ry="8" fill="#e8d8e2" /><ellipse cx="246" cy="402" rx="11" ry="8" fill="#e8d8e2" />
              <rect x="192" y="426" width="16" height="26" rx="7" fill="#d98a9b" />
              {side === 'front' && <ellipse cx="200" cy="454" rx="11" ry="15" fill="#c98a72" />}
            </g>
          ) : (
            <g>
              <circle cx="200" cy="430" r="13" fill="#b0703f" />
              <path d="M188,424 Q168,420 172,448 M212,424 Q232,420 228,448" stroke="#d9b8a6" strokeWidth="5" fill="none" />
              <ellipse cx="186" cy="472" rx="12" ry="16" fill="#e3d3c2" /><ellipse cx="214" cy="472" rx="12" ry="16" fill="#e3d3c2" />
              {side === 'front' && <path d="M191,430 C191,446 192,458 195,465 C198,470 202,470 205,465 C208,458 209,446 209,430 C203,426 197,426 191,430 Z" fill="#dba27b" />}
            </g>
          )}
        </g>
      )}

      {xray && (
        <g>
          <ellipse cx="200" cy="70" rx="38" ry="48" {...bone} strokeWidth="6" />
          <circle cx="182" cy="78" r="10" {...boneThin} /><circle cx="218" cy="78" r="10" {...boneThin} />
          <path d="M200,86 L194,102 L206,102 Z" {...boneThin} />
          <path d="M176,112 Q200,126 224,112" {...bone} />
          {Array.from({ length: 17 }, (_, i) => 140 + i * 16).map((y) => (
            <rect key={y} x="188" y={y} width="24" height="10" rx="3" fill="#dfe6f2" opacity="0.92" />
          ))}
          <path d="M196,158 Q160,150 134,168 M204,158 Q240,150 266,168" {...bone} />
          {[190, 214, 238, 262].map((y) => (
            <g key={y}>
              <path d={`M196,${y} Q148,${y - 4} 140,${y + 26}`} {...boneThin} />
              <path d={`M204,${y} Q252,${y - 4} 260,${y + 26}`} {...boneThin} />
            </g>
          ))}
          <path d="M200,176 L200,272" {...bone} />
          <path d="M148,392 Q200,372 252,392 Q258,432 226,448 Q200,438 174,448 Q142,432 148,392 Z" {...bone} />
          <path d="M134,178 L112,296 M110,304 L102,412 M122,306 L114,410" {...bone} />
          <path d="M266,178 L288,296 M290,304 L298,412 M278,306 L286,410" {...bone} />
          <circle cx="112" cy="300" r="9" fill="#dfe6f2" /><circle cx="288" cy="300" r="9" fill="#dfe6f2" />
          <path d="M104,424 L100,484 M112,424 L112,488 M120,420 L124,478" {...boneThin} />
          <path d="M296,424 L300,484 M288,424 L288,488 M280,420 L276,478" {...boneThin} />
          <path d="M176,446 L172,578 M224,446 L228,578" {...bone} strokeWidth="10" />
          <circle cx="172" cy="588" r="12" fill="#dfe6f2" /><circle cx="228" cy="588" r="12" fill="#dfe6f2" />
          <path d="M168,600 L170,716 M182,602 L182,710 M232,600 L230,716 M218,602 L218,710" {...bone} />
          <path d="M170,724 L158,772 M178,726 L174,778 M230,724 L242,772 M222,726 L226,778" {...boneThin} />
        </g>
      )}

      {hotspots.map((part) => {
        const active = part.id === selectedId;
        return (
          <g key={part.id} className="anatomy-hotspot" onClick={() => onPick?.(part)}>
            <title>{BN_NAMES[part.id] ?? part.name}</title>
            <circle cx={part.x} cy={part.y} r="17" fill="transparent" />
            {active && <circle cx={part.x} cy={part.y} r="15" className="anatomy-pulse" />}
            <circle cx={part.x} cy={part.y} r={active ? 7 : 5} className={active ? 'anatomy-dot active' : 'anatomy-dot'} />
          </g>
        );
      })}
    </svg>
  );
}

const CODE_TO_LAYER: Record<string, Layer> = { S: 'surface', M: 'muscles', O: 'organs', X: 'xray' };

export default function AnatomyExplorer() {
  const [sex, setSex] = useState<Sex>('female');
  const [side, setSide] = useState<Side>('front');
  const [layer, setLayer] = useState<Layer>('surface');
  const [selectedId, setSelectedId] = useState('heart');
  const [query, setQuery] = useState('');
  const [quiz, setQuiz] = useState<{ targetId: string; score: number; attempts: number; message: string } | null>(null);
  const [mode, setMode] = useState<'2d' | '3d'>('3d');
  const [angle, setAngle] = useState(24);
  const [spinning, setSpinning] = useState(false);
  const [toneIndex, setToneIndex] = useState(0);
  const dragRef = useRef<{ startX: number; startAngle: number } | null>(null);
  // Owner-supplied anatomy plate images live in public/anatomy/ and replace
  // the drawn figure when present; the diagram is the fallback.
  const [photoState, setPhotoState] = useState<Record<string, 'loaded' | 'missing'>>({});
  useEffect(() => {
    if (!spinning || mode !== '3d') return;
    const timer = window.setInterval(() => setAngle((a) => (a + 0.9) % 360), 16);
    return () => window.clearInterval(timer);
  }, [spinning, mode]);
  const normalized = ((angle % 360) + 360) % 360;
  const displaySide: Side = mode === '3d' ? (normalized > 90 && normalized < 270 ? 'back' : 'front') : side;
  const scaleX = mode === '3d' ? Math.max(0.16, Math.abs(Math.cos((normalized * Math.PI) / 180))) : 1;
  const shade = mode === '3d' ? Math.abs(Math.sin((normalized * Math.PI) / 180)) * 0.35 : 0;

  const code = LAYERS.find((l) => l.id === layer)?.code ?? 'S';
  const sexParts = useMemo(() => PARTS.filter((p) => p.sex === 'both' || p.sex === sex), [sex]);
  const figureParts = useMemo(
    () => sexParts.filter((p) => (p.side === 'both' || p.side === displaySide) && p.views.includes(code)),
    [sexParts, displaySide, code],
  );
  const selected = sexParts.find((p) => p.id === selectedId) ?? sexParts[0];
  const listParts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sexParts.filter((p) => !q || `${p.name} ${p.latin} ${p.system}`.toLowerCase().includes(q));
  }, [sexParts, query]);
  const systems = useMemo(() => [...new Set(listParts.map((p) => p.system))], [listParts]);

  const changeSex = (next: Sex) => {
    setSex(next);
    setQuiz(null);
    if (selected.sex !== 'both' && selected.sex !== next) setSelectedId('breasts');
  };
  const pickFromList = (part: Part) => {
    setSelectedId(part.id);
    if (part.side !== 'both') setSide(part.side);
    if (!part.views.includes(code)) setLayer(CODE_TO_LAYER[part.views[0]]);
  };
  const pickOnFigure = (part: Part) => {
    if (quiz) {
      const target = PARTS.find((p) => p.id === quiz.targetId);
      if (part.id === quiz.targetId) {
        const pool = figureParts.filter((p) => p.id !== part.id);
        const next = pool[Math.floor(Math.random() * pool.length)];
        setSelectedId(part.id);
        setQuiz({ targetId: next?.id ?? part.id, score: quiz.score + 1, attempts: quiz.attempts + 1, message: `Correct. That is the ${part.name.toLowerCase()}.` });
      } else {
        setQuiz({ ...quiz, attempts: quiz.attempts + 1, message: `That is the ${part.name.toLowerCase()}. Find the ${target?.name.toLowerCase()}.` });
      }
      return;
    }
    setSelectedId(part.id);
  };
  const startQuiz = () => {
    const pool = figureParts.length ? figureParts : sexParts;
    const target = pool[Math.floor(Math.random() * pool.length)];
    setQuiz({ targetId: target.id, score: 0, attempts: 0, message: 'Tap the named structure on the body.' });
  };
  const quizTarget = quiz ? PARTS.find((p) => p.id === quiz.targetId) : null;
  const zoomLayer = selected.views.includes(code) ? layer : CODE_TO_LAYER[selected.views[0]];
  const zoomX = Math.max(0, Math.min(250, selected.x - 75));
  const zoomY = Math.max(0, Math.min(650, selected.y - 75));

  return (
    <div className="anatomy">
      <div className="anatomy-intro">
        <div>
          <h2>Human Anatomy</h2>
          <p>Complete scientific view of the adult male and female body. Tap any dot on the figure, or any name in the index, to open that structure with a zoomed diagram.</p>
        </div>
        <div className="anatomy-stats" aria-label="Body facts">
          <span><b>206</b> bones</span><span><b>600+</b> muscles</span><span><b>37 trillion</b> cells</span><span><b>{sexParts.length}</b> structures here</span>
        </div>
      </div>

      <div className="anatomy-controls">
        <div className="anatomy-seg" role="group" aria-label="Body">
          <button className={sex === 'female' ? 'active' : ''} onClick={() => changeSex('female')}>Female</button>
          <button className={sex === 'male' ? 'active' : ''} onClick={() => changeSex('male')}>Male</button>
        </div>
        <div className="anatomy-seg" role="group" aria-label="Side">
          <button className={displaySide === 'front' ? 'active' : ''} onClick={() => { setSide('front'); setAngle(0); }}>Front</button>
          <button className={displaySide === 'back' ? 'active' : ''} onClick={() => { setSide('back'); setAngle(180); }}>Back</button>
        </div>
        <div className="anatomy-seg" role="group" aria-label="View mode">
          <button className={mode === '3d' ? 'active' : ''} onClick={() => setMode('3d')}>3D view</button>
          <button className={mode === '2d' ? 'active' : ''} onClick={() => { setMode('2d'); setSpinning(false); }}>2D view</button>
        </div>
        {mode === '3d' && (
          <>
            <label className="anatomy-rotate">
              Rotate
              <input type="range" min="0" max="359" value={Math.round(normalized)} onChange={(e) => setAngle(Number(e.target.value))} aria-label="Rotate body" />
              <span>{Math.round(normalized)}°</span>
            </label>
            <button className="anatomy-quiz-btn" onClick={() => setSpinning((s) => !s)}>{spinning ? 'Stop rotation' : 'Auto-rotate'}</button>
          </>
        )}
        <div className="anatomy-seg anatomy-layers" role="group" aria-label="Layer">
          {LAYERS.map((l) => (
            <button key={l.id} className={layer === l.id ? 'active' : ''} onClick={() => { setLayer(l.id); setQuiz(null); }} title={l.hint}>{l.label}</button>
          ))}
        </div>
        <div className="anatomy-seg anatomy-tones" role="group" aria-label="Skin tone">
          {SKIN_TONES.map((tone, i) => (
            <button key={tone.name} className={toneIndex === i ? 'active' : ''} onClick={() => setToneIndex(i)} title={`${tone.name} skin tone`} aria-label={`${tone.name} skin tone`}>
              <span className="anatomy-tone-dot" style={{ background: tone.mid }} />
            </button>
          ))}
        </div>
        <button className="anatomy-quiz-btn" onClick={() => (quiz ? setQuiz(null) : startQuiz())}>
          {quiz ? 'Stop quiz' : 'Test yourself'}
        </button>
      </div>
      <p className="anatomy-hint">{LAYERS.find((l) => l.id === layer)?.hint}. {figureParts.length} structures are tappable in this view; the index below always lists everything.</p>
      {quiz && quizTarget && (
        <div className="anatomy-quiz" role="status">
          <b>Find: {quizTarget.name}</b>
          <span>{quiz.message}</span>
          <span className="anatomy-score">Score {quiz.score} / {quiz.attempts}</span>
        </div>
      )}

      <div className="anatomy-grid">
        <div className={`anatomy-figure ${layer === 'xray' ? 'is-xray' : ''}`}>
          <div
            className={`anatomy-stage ${mode === '3d' ? 'is-3d' : ''}`}
            onPointerDown={(e) => { if (mode === '3d') dragRef.current = { startX: e.clientX, startAngle: angle }; }}
            onPointerMove={(e) => { if (dragRef.current) setAngle(dragRef.current.startAngle + (e.clientX - dragRef.current.startX) * 0.7); }}
            onPointerUp={() => { dragRef.current = null; }}
            onPointerLeave={() => { dragRef.current = null; }}
          >
            <div className="anatomy-turntable" style={{ transform: `scaleX(${scaleX})` }}>
              <div className="anatomy-breathe">
                {(() => {
                  const photoKey = layer === 'surface' ? `${sex}-${displaySide}` : `${sex}-${displaySide}-${layer}`;
                  const photoSrc = `${import.meta.env.BASE_URL}anatomy/${photoKey}.jpg`;
                  if (photoState[photoKey] === 'missing') {
                    return <BodyFigure tone={SKIN_TONES[toneIndex]} sex={sex} side={displaySide} layer={layer} uid="main" hotspots={figureParts} selectedId={quiz ? undefined : selected.id} onPick={pickOnFigure} />;
                  }
                  return (
                    <div className="anatomy-photo-wrap">
                      <img
                        className="anatomy-photo"
                        src={photoSrc}
                        alt={`${sex} human body, ${displaySide} view, ${layer}`}
                        style={{ opacity: photoState[photoKey] === 'loaded' ? 1 : 0 }}
                        onLoad={() => setPhotoState((s) => ({ ...s, [photoKey]: 'loaded' }))}
                        onError={() => setPhotoState((s) => ({ ...s, [photoKey]: 'missing' }))}
                      />
                      {photoState[photoKey] !== 'loaded' && (
                        <BodyFigure tone={SKIN_TONES[toneIndex]} sex={sex} side={displaySide} layer={layer} uid="main" hotspots={figureParts} selectedId={quiz ? undefined : selected.id} onPick={pickOnFigure} />
                      )}
                      {photoState[photoKey] === 'loaded' && (
                        <svg className="anatomy-photo-overlay" viewBox="0 0 400 800" aria-hidden="true">
                          {figureParts.map((part) => {
                            const active = !quiz && part.id === selected.id;
                            return (
                              <g key={part.id} className="anatomy-hotspot" onClick={() => pickOnFigure(part)}>
                                <title>{BN_NAMES[part.id] ?? part.name}</title>
                                <circle cx={part.x} cy={part.y} r="17" fill="transparent" />
                                {active && <circle cx={part.x} cy={part.y} r="15" className="anatomy-pulse" />}
                                <circle cx={part.x} cy={part.y} r={active ? 7 : 5} className={active ? 'anatomy-dot active' : 'anatomy-dot'} />
                              </g>
                            );
                          })}
                        </svg>
                      )}
                    </div>
                  );
                })()}
              </div>
              {shade > 0.02 && <div className="anatomy-shade" style={{ opacity: shade }} />}
            </div>
            {mode === '3d' && <div className="anatomy-floor" />}
          </div>
          <p>{sex === 'female' ? 'Adult female' : 'Adult male'}, {displaySide} view{mode === '3d' ? `, rotated ${Math.round(normalized)} degrees. Drag the body or use the slider to turn it` : ''}, {LAYERS.find((l) => l.id === layer)?.label.toLowerCase()}. Diagram is schematic, proportions vary between people.</p>
        </div>

        <article className="anatomy-detail" aria-live="polite">
          <div className="anatomy-detail-head">
            <div>
              <span className="anatomy-system">{selected.system} system</span>
              <h3>{BN_NAMES[selected.id] ?? selected.name} <span className="anatomy-en-name">{selected.name}</span></h3>
              <p className="anatomy-latin">{selected.latin}</p>
            </div>
            <div className="anatomy-zoom">
              <BodyFigure tone={SKIN_TONES[toneIndex]} sex={sex} side={selected.side === 'both' ? side : selected.side} layer={zoomLayer} uid="zoom"
                viewBox={`${zoomX} ${zoomY} 150 150`} hotspots={[selected]} selectedId={selected.id} />
            </div>
          </div>
          <p className="anatomy-summary">{selected.summary}</p>
          <h4>Structure</h4>
          <p>{selected.structure}</p>
          <h4>Function</h4>
          <p>{selected.fn}</p>
          <h4>Key facts</h4>
          <ul>{selected.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
          <h4>Health notes</h4>
          <p>{selected.health}</p>
          <button
            className="anatomy-copy"
            onClick={() => void navigator.clipboard?.writeText(`${selected.name} (${selected.latin})\n${selected.summary}\nStructure: ${selected.structure}\nFunction: ${selected.fn}`)}
          >
            Copy study notes
          </button>
        </article>
      </div>

      <div className="anatomy-index">
        <div className="anatomy-index-head">
          <h3>Every structure, A to Z by system</h3>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search: heart, vagina, femur, thyroid..." aria-label="Search body structures" />
        </div>
        {systems.map((system) => (
          <div key={system} className="anatomy-system-group">
            <h4>{system}</h4>
            <div className="anatomy-chips">
              {listParts.filter((p) => p.system === system).map((part) => (
                <button key={part.id} className={part.id === selected.id ? 'active' : ''} onClick={() => pickFromList(part)}>
                  {BN_NAMES[part.id] ?? part.name}
                </button>
              ))}
            </div>
          </div>
        ))}
        {listParts.length === 0 && <p>No structure matches that search.</p>}
      </div>

      <p className="anatomy-disclaimer">
        Educational anatomy only, drawn as scientific diagrams. Real bodies vary in size, shape and proportions, and that variation is normal.
        This section does not diagnose or treat anything; for symptoms, see a clinician.
      </p>

      <SexEducation />
    </div>
  );
}
