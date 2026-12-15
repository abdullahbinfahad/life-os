import { useEffect, useMemo, useRef, useState } from 'react';
import './AnatomyExplorer.css';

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
  P('skin', 'Skin', 'Cutis', 'Integumentary', 'both', 'both', 'S', 302, 356,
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
  P('shoulder', 'Shoulder', 'Articulatio humeri', 'Musculoskeletal', 'both', 'both', 'SMX', 126, 168,
    'The most mobile joint in the body, a ball and socket.',
    'Humeral head in the shallow glenoid, stabilised by the rotator cuff muscles, labrum, capsule and ligaments; clavicle and scapula complete the girdle.',
    'Positions the arm in almost any direction for reaching, lifting and throwing.',
    'Mobility is traded for stability, so it dislocates more than other joints|The rotator cuff centres the ball during movement|The clavicle is the most commonly fractured bone',
    'Dislocation, rotator cuff tears, frozen shoulder and impingement.'),
  P('upper-arm', 'Upper arm', 'Brachium', 'Musculoskeletal', 'both', 'both', 'SMX', 104, 232,
    'Between shoulder and elbow, built around the humerus.',
    'Biceps brachii and brachialis flex the elbow; triceps extends it. Brachial artery and median, ulnar and radial nerves run through.',
    'Lifting, carrying, pushing and positioning the hand.',
    'The biceps also rotates the forearm palm-up|The brachial pulse is felt on the inner arm|Triceps makes up about two-thirds of upper arm mass',
    'Humerus fractures and biceps tendon rupture; nerve injury affects hand function.'),
  P('elbow', 'Elbow', 'Cubitus', 'Musculoskeletal', 'both', 'both', 'SMX', 94, 300,
    'Hinge joint of humerus, radius and ulna.',
    'Trochlea and capitulum of humerus meet ulna and radius; collateral ligaments and the annular ligament stabilise rotation.',
    'Flexion and extension of the forearm, plus pronation and supination via the radius.',
    'The funny bone feeling is the ulnar nerve at the inner elbow|The olecranon forms the point of the elbow|Full extension locks the joint for carrying loads',
    'Tennis and golfer elbow, bursitis, fractures and dislocation.'),
  P('forearm', 'Forearm', 'Antebrachium', 'Musculoskeletal', 'both', 'both', 'SMX', 88, 358,
    'Radius and ulna with muscles that move wrist and fingers.',
    'Flexor muscles on the front, extensors on the back, interosseous membrane between the two bones.',
    'Grip strength, wrist movement, finger control and forearm rotation.',
    'Most finger muscles actually live in the forearm|Rotation crosses the radius over the ulna|Grip force can exceed 50 kg in trained adults',
    'Radius fractures after falls, compartment syndrome and tendon overuse.'),
  P('wrist', 'Wrist', 'Carpus', 'Musculoskeletal', 'both', 'both', 'SMX', 84, 418,
    'Eight small carpal bones in two rows.',
    'Scaphoid, lunate, triquetrum, pisiform, trapezium, trapezoid, capitate and hamate, bound by ligaments; tendons and median nerve pass through the carpal tunnel.',
    'Bends and rotates the hand while transmitting grip forces.',
    'The scaphoid is the most commonly fractured carpal|The carpal tunnel contains nine tendons and one nerve|Wrist position strongly affects grip strength',
    'Scaphoid fracture, carpal tunnel syndrome and sprains.'),
  P('hand', 'Hand', 'Manus', 'Musculoskeletal', 'both', 'both', 'SMX', 82, 452,
    '27 bones and intrinsic muscles built for precision and power grip.',
    'Carpals, five metacarpals and phalanges; thenar muscles move the thumb; palmar fascia and skin creases aid grip.',
    'Manipulation, tool use, writing, touch exploration and communication.',
    'The thumb provides about half of hand function|Fingertips are among the most sensitive skin areas|Handedness reflects brain lateralisation',
    'Trigger finger, Dupuytren contracture, arthritis and tendon injuries.'),
  P('fingers', 'Fingers and nails', 'Digiti', 'Musculoskeletal', 'both', 'both', 'SX', 80, 492,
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
  P('pelvis-hip', 'Pelvis and hip', 'Pelvis, coxa', 'Musculoskeletal', 'both', 'both', 'MX', 138, 404,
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
  P('knee', 'Knee', 'Genu', 'Musculoskeletal', 'both', 'both', 'SMX', 166, 586,
    'Largest joint: femur, tibia and patella (kneecap).',
    'Menisci cushion and stabilise; cruciate ligaments control front-back movement; collateral ligaments control side movement; quadriceps tendon holds the patella.',
    'Bearing weight while bending for walking, stairs, squatting and running.',
    'The patella increases quadriceps leverage by up to about 30%|Menisci distribute load across the joint|Knee cartilage has no direct blood supply',
    'ACL tears, meniscus injury, patellofemoral pain and osteoarthritis.'),
  P('lower-leg', 'Lower leg and calf', 'Crus', 'Musculoskeletal', 'both', 'both', 'SMX', 166, 652,
    'Tibia (shin bone) and fibula with powerful calf muscles.',
    'Gastrocnemius and soleus join into the Achilles tendon; front compartment lifts the foot; deep veins run with arteries.',
    'Push-off in walking and running, balance, and the calf muscle pump returning blood to the heart.',
    'The Achilles is the strongest tendon in the body|Soleus is a postural muscle active whenever you stand|Calf pump is called the second heart',
    'Shin splints, Achilles rupture, deep vein thrombosis and compartment syndrome.'),
  P('ankle', 'Ankle', 'Talocrural joint', 'Musculoskeletal', 'both', 'both', 'SMX', 166, 726,
    'Hinge of tibia, fibula and talus.',
    'Medial and lateral ligaments, Achilles tendon behind, tendons and nerves passing to the foot.',
    'Dorsiflexion and plantarflexion for walking, running and balance on uneven ground.',
    'It bears the highest forces per unit area of any joint in running|Lateral sprains are the commonest sports injury|The talus has no muscle attachments',
    'Sprains, fractures and chronic instability.'),
  P('foot', 'Foot', 'Pes', 'Musculoskeletal', 'both', 'both', 'SMX', 162, 758,
    '26 bones forming arches that act as spring and lever.',
    'Tarsals, metatarsals and phalanges; plantar fascia and intrinsic muscles maintain medial and lateral arches.',
    'Support, shock absorption, balance and propulsion; rich sole sensation informs posture.',
    'A quarter of all your bones are in your feet|The arch stores and returns elastic energy each step|Feet contain about 200,000 nerve endings',
    'Plantar fasciitis, bunions, flat foot and diabetic foot ulcers.'),
  P('toes', 'Toes', 'Digiti pedis', 'Musculoskeletal', 'both', 'both', 'SX', 150, 782,
    'Five toes; the big toe (hallux) is key for push-off.',
    'Phalanges with flexor and extensor tendons, sesamoid bones under the big toe joint, nails protecting tips.',
    'Balance, grip on ground and final propulsion in gait.',
    'The big toe bears much of the load at push-off|Toes splay to widen the base when balancing|Sesamoids act as pulleys for tendons',
    'Ingrown nails, hammer toes, gout in the big toe joint and fractures.'),
  P('blood-vessels', 'Blood vessels and blood', 'Vasa sanguinea', 'Cardiovascular', 'both', 'both', 'O', 304, 250,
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
  P('muscles', 'Muscular system', 'Musculi', 'Musculoskeletal', 'both', 'both', 'M', 234, 180,
    'Over 600 skeletal muscles, about 40% of body mass.',
    'Muscle fibres contain actin and myosin filaments that slide to contract; tendons attach muscle to bone; motor units grade force.',
    'Movement, posture, breathing, facial expression, heat production and joint stability.',
    'Smiling uses about a dozen muscles, frowning more|Muscles can only pull, never push|Shivering is rapid muscle contraction to make heat',
    'Strains, muscular dystrophies, myositis and age-related sarcopenia.'),
  // ---- Reproductive and chest ----
  P('breasts', 'Breasts', 'Mammae', 'Reproductive', 'both', 'front', 'SO', 168, 206,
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
  P('peripheral-nerves', 'Peripheral nerves', 'Nervi peripherici', 'Nervous', 'both', 'both', 'O', 96, 330,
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
  P('touch-receptors', 'Touch, pain and temperature receptors', 'Receptores sensorii', 'Senses', 'both', 'both', 'SO', 68, 430,
    'Specialised nerve endings in skin and tissues reporting the world and the body itself.',
    'Meissner corpuscles (light touch), Pacinian corpuscles (vibration), Merkel discs (pressure and texture), Ruffini endings (stretch), free nerve endings (pain, temperature, itch), plus proprioceptors in muscle and joints.',
    'Fine touch, grip control, balance, protection from injury, sexual sensation and body awareness.',
    'Fingertips and lips have the densest receptors, the back the sparsest|Pain signals travel in fast sharp and slow dull fibre types|Proprioception lets you touch your nose with eyes closed',
    'Neuropathy reduces protective sensation, a major risk for foot ulcers in diabetes.'),
  P('puberty', 'Puberty', 'Pubertas', 'Sexual health', 'both', 'front', 'S', 200, 182,
    'Hormone-driven maturation from child to adult body, usually starting between 8 and 14 years.',
    'Brain releases GnRH, pituitary releases LH and FSH, gonads produce testosterone or oestrogen. Growth spurt, body hair, voice change and testes growth in males; breast development, hip widening and first period (menarche) in females; acne and body odour in both.',
    'Sexual maturation and fertility, adult body shape, bone strength and brain development.',
    'Girls usually start puberty about a year before boys|The growth spurt adds roughly 20 to 25 cm of height|Timing varies widely and is largely genetic',
    'Very early or absent puberty should be assessed by a doctor.'),
  P('sexual-response', 'Sexual response cycle', 'Responsum sexuale', 'Sexual health', 'both', 'front', 'SO', 160, 446,
    'Four phases described by Masters and Johnson: excitement, plateau, orgasm, resolution.',
    'Excitement: blood flow to genitals rises, penis erects, vagina lubricates and swells, heart rate and breathing increase. Plateau: arousal intensifies. Orgasm: rhythmic pelvic muscle contractions, ejaculation in males. Resolution: body returns to baseline, with a refractory period in most males.',
    'Reproduction and pair bonding; sexual pleasure is a normal part of adult health.',
    'Arousal is vascular and nervous, not only psychological|Orgasm involves oxytocin and prolactin release|Desire, arousal and orgasm can each be affected separately by stress, illness or medicines',
    'Persistent pain, loss of desire or orgasm difficulties are common and treatable; consent and communication are essential in every sexual act.'),
  P('intercourse', 'Sexual intercourse', 'Coitus', 'Sexual health', 'both', 'front', 'SO', 240, 446,
    'Vaginal intercourse: penetration of the vagina by the erect penis, between consenting adults.',
    'Arousal first: vaginal lubrication and expansion, penile erection. Penetration and rhythmic movement increase stimulation; friction, pressure and position affect comfort and depth. Orgasm may occur for either partner; male ejaculation deposits semen near the cervix, from where sperm swim through cervical mucus, uterus and tubes.',
    'Reproduction when sperm meets egg, plus intimacy and pleasure. Pregnancy can occur without orgasm and from pre-ejaculate in some cases.',
    'Average vaginal length expands significantly with arousal|Pain during intercourse is not something to push through; it has treatable causes|Consent can be withdrawn at any point, and stopping is always required',
    'Use condoms for STI protection, contraception to prevent pregnancy, and seek care for pain, bleeding or discharge.'),
  P('erection-ejaculation', 'Erection and ejaculation', 'Erectio, ejaculatio', 'Sexual health', 'male', 'front', 'SO', 224, 462,
    'Two distinct processes: erection is blood flow, ejaculation is a spinal reflex.',
    'Sexual stimulation releases nitric oxide, arteries open, erectile tissue fills and veins compress. Emission moves semen into the urethra; expulsion contracts pelvic muscles in pulses. Orgasm usually accompanies ejaculation but they are separable.',
    'Enables intercourse and delivery of sperm into the vagina.',
    'Morning erections are normal and a sign of healthy blood flow|Erectile dysfunction can be an early warning of heart disease|Retrograde ejaculation sends semen into the bladder, harmless but affects fertility',
    'Persistent erectile difficulty deserves medical review, including blood pressure, diabetes and medicines.'),
  P('arousal-orgasm-female', 'Female arousal, lubrication and orgasm', 'Excitatio feminae', 'Sexual health', 'female', 'front', 'SO', 176, 462,
    'Arousal swells the vulva and clitoris and lubricates the vagina.',
    'Blood flow engorges labia, clitoral body and vaginal walls; fluid filters through vaginal walls as lubrication; uterus lifts and inner vagina expands. Orgasm is rhythmic contractions of pelvic floor and uterus, most reliably from clitoral stimulation.',
    'Comfortable intercourse, pleasure and possibly sperm transport; lubrication protects delicate tissue.',
    'Most women do not orgasm from penetration alone; clitoral stimulation is usually key|Lubrication varies with cycle, hormones, medicines and arousal time|Multiple orgasms are possible because there is usually no refractory period',
    'Dryness, pain or inability to orgasm are common and usually treatable; lubricants help and are safe with condoms if water or silicone based.'),
  P('menstrual-cycle', 'Menstrual cycle', 'Cyclus menstrualis', 'Sexual health', 'female', 'front', 'O', 176, 398,
    'Roughly monthly cycle preparing for possible pregnancy, typically 21 to 35 days in adults.',
    'Days 1 to 5: period, endometrium sheds. Follicular phase: FSH grows a follicle, oestrogen rebuilds lining. Mid-cycle LH surge triggers ovulation. Luteal phase: progesterone prepares lining; if no pregnancy, hormones fall and the next period starts.',
    'Releases an egg and prepares the uterus; the cycle also reflects overall hormonal health.',
    'Ovulation usually occurs about 14 days before the next period, not always day 14|An egg survives 12 to 24 hours, sperm up to 5 days|Period blood loss is typically 30 to 80 ml',
    'Very heavy, painful, irregular or absent periods should be assessed; severe pain is not normal.'),
  P('fertilization-pregnancy', 'Fertilization, pregnancy and childbirth', 'Fertilizatio, graviditas', 'Sexual health', 'female', 'front', 'O', 224, 398,
    'From one cell to a baby in about 40 weeks.',
    'Sperm fertilizes egg in the fallopian tube; embryo implants in endometrium about a week later; placenta forms, exchanging oxygen and nutrients and making hCG, progesterone and oestrogen. Trimesters: organs form, then growth, then maturation. Labour: cervix dilates, baby descends and is born, placenta follows; oxytocin drives contractions and milk let-down.',
    'Reproduction and continuation of the species; breastfeeding provides nutrition and antibodies.',
    'hCG is what pregnancy tests detect|The placenta is an organ made by the baby, shared with the mother|Uterus grows from about 70 g to about 1 kg in pregnancy',
    'Antenatal care, folic acid before conception, and urgent care for bleeding, severe headache or reduced fetal movement.'),
  P('contraception-sti', 'Contraception and STI prevention', 'Contraceptio', 'Sexual health', 'both', 'front', 'S', 252, 428,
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

interface FigureProps {
  sex: Sex;
  side: Side;
  layer: Layer;
  uid: string;
  viewBox?: string;
  hotspots?: Part[];
  selectedId?: string;
  onPick?: (part: Part) => void;
}

function BodyFigure({ sex, side, layer, uid, viewBox = '0 0 400 800', hotspots = [], selectedId, onPick }: FigureProps) {
  const female = sex === 'female';
  const xray = layer === 'xray';
  const skin = xray ? '#101827' : layer === 'muscles' ? `url(#muscle-${uid})` : layer === 'organs' ? 'rgba(232,184,150,0.38)' : `url(#skin-${uid})`;
  const skinLine = xray ? '#3b4a63' : 'rgba(120,72,40,0.35)';
  const limb = female ? 30 : 36;
  const torso = female
    ? 'M132,158 Q200,138 268,158 L252,250 Q244,320 258,368 Q268,420 238,448 Q200,462 162,448 Q132,420 142,368 Q156,320 148,250 Z'
    : 'M116,156 Q200,136 284,156 L268,252 Q258,322 254,372 Q256,424 232,448 Q200,460 168,448 Q144,424 146,372 Q142,322 132,252 Z';
  const bone = { stroke: '#e8edf5', strokeWidth: 7, strokeLinecap: 'round' as const, fill: 'none' };
  const boneThin = { ...bone, strokeWidth: 4 };
  return (
    <svg className="anatomy-svg" viewBox={viewBox} role="img" aria-label={`${sex} human body, ${side} view, ${layer} layer`}>
      <defs>
        <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d99e73" /><stop offset="0.5" stopColor="#eec39e" /><stop offset="1" stopColor="#d99e73" />
        </linearGradient>
        <linearGradient id={`muscle-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8e2f35" /><stop offset="0.5" stopColor="#c0454c" /><stop offset="1" stopColor="#8e2f35" />
        </linearGradient>
        <radialGradient id={`organ-${uid}`} cx="0.4" cy="0.35" r="0.9">
          <stop offset="0" stopColor="#f2a49b" /><stop offset="1" stopColor="#c75b63" />
        </radialGradient>
      </defs>
      {xray && <rect x="0" y="0" width="400" height="800" fill="#070d18" />}
      {/* limbs behind torso */}
      <g stroke={skin} strokeLinecap="round" fill="none">
        <path d="M132,176 L104,300 L88,416" strokeWidth={limb} />
        <path d="M268,176 L296,300 L312,416" strokeWidth={limb} />
        <path d="M168,436 L166,586" strokeWidth={female ? 54 : 58} />
        <path d="M232,436 L234,586" strokeWidth={female ? 54 : 58} />
        <path d="M166,586 L166,722" strokeWidth={38} />
        <path d="M234,586 L234,722" strokeWidth={38} />
      </g>
      <path d={torso} fill={skin} stroke={skinLine} strokeWidth="1.5" />
      <rect x="186" y="112" width="28" height="42" rx="10" fill={skin} />
      <ellipse cx="157" cy="82" rx="9" ry="14" fill={skin} />
      <ellipse cx="243" cy="82" rx="9" ry="14" fill={skin} />
      <ellipse cx="200" cy="74" rx="43" ry="54" fill={skin} stroke={skinLine} strokeWidth="1.5" />
      <ellipse cx="84" cy="450" rx="16" ry="26" fill={skin} />
      <ellipse cx="316" cy="450" rx="16" ry="26" fill={skin} />
      <g stroke={skin} strokeWidth="7" strokeLinecap="round">
        <path d="M74,470 L72,496" /><path d="M82,474 L82,502" /><path d="M90,472 L92,498" /><path d="M97,464 L102,486" />
        <path d="M326,470 L328,496" /><path d="M318,474 L318,502" /><path d="M310,472 L308,498" /><path d="M303,464 L298,486" />
      </g>
      <ellipse cx="158" cy="748" rx="17" ry="30" fill={skin} />
      <ellipse cx="242" cy="748" rx="17" ry="30" fill={skin} />
      <g stroke={skinLine} strokeWidth="2" strokeLinecap="round">
        <path d="M146,772 L144,786" /><path d="M156,776 L156,790" /><path d="M166,774 L168,786" />
        <path d="M254,772 L256,786" /><path d="M244,776 L244,790" /><path d="M234,774 L232,786" />
      </g>

      {layer === 'surface' && side === 'front' && (
        <g>
          <path d={female ? 'M156,74 Q154,14 200,16 Q246,14 244,74 L250,150 Q236,158 232,120 L230,66 Q200,44 170,66 L168,120 Q164,158 150,150 Z' : 'M157,66 Q160,18 200,18 Q240,18 243,66 Q226,42 200,44 Q174,42 157,66 Z'} fill="#3a2a20" />
          <ellipse cx="181" cy="78" rx="8" ry="5" fill="#fff" /><ellipse cx="219" cy="78" rx="8" ry="5" fill="#fff" />
          <circle cx="181" cy="78" r="3" fill="#2b1c12" /><circle cx="219" cy="78" r="3" fill="#2b1c12" />
          <path d="M171,68 Q181,64 191,68 M209,68 Q219,64 229,68" stroke="#3a2a20" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M200,84 L196,98 Q200,102 205,99" stroke="rgba(120,72,40,0.6)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M186,112 Q200,106 214,112 Q200,122 186,112 Z" fill="#b45a5e" />
          {female ? (
            <g>
              <ellipse cx="168" cy="210" rx="27" ry="25" fill="rgba(238,195,158,0.9)" stroke={skinLine} />
              <ellipse cx="232" cy="210" rx="27" ry="25" fill="rgba(238,195,158,0.9)" stroke={skinLine} />
              <circle cx="168" cy="214" r="6" fill="#a96a5e" /><circle cx="232" cy="214" r="6" fill="#a96a5e" />
              <circle cx="168" cy="214" r="2.4" fill="#7d463c" /><circle cx="232" cy="214" r="2.4" fill="#7d463c" />
            </g>
          ) : (
            <g>
              <path d="M146,196 Q172,186 196,196 M204,196 Q228,186 254,196" stroke={skinLine} strokeWidth="2.5" fill="none" />
              <circle cx="168" cy="208" r="4" fill="#a96a5e" /><circle cx="232" cy="208" r="4" fill="#a96a5e" />
              <path d="M200,250 L200,340 M172,286 L228,286 M174,316 L226,316" stroke="rgba(120,72,40,0.28)" strokeWidth="2.5" />
            </g>
          )}
          <ellipse cx="200" cy="352" rx="4" ry="6" fill="rgba(120,72,40,0.55)" />
          <ellipse cx="166" cy="588" rx="15" ry="11" fill="rgba(120,72,40,0.18)" />
          <ellipse cx="234" cy="588" rx="15" ry="11" fill="rgba(120,72,40,0.18)" />
          {female ? (
            <g>
              <path d="M178,424 Q200,414 222,424 L216,462 Q200,472 184,462 Z" fill="rgba(217,158,115,0.85)" />
              <ellipse cx="200" cy="448" rx="12" ry="19" fill="#c98a72" />
              <path d="M200,432 L200,464 M191,438 Q187,448 191,460 M209,438 Q213,448 209,460" stroke="#9c5f4c" strokeWidth="2" fill="none" />
              <circle cx="200" cy="436" r="3.2" fill="#9c5f4c" />
            </g>
          ) : (
            <g>
              <ellipse cx="200" cy="474" rx="19" ry="17" fill="#cf9470" />
              <path d="M200,458 L200,472" stroke="#9c5f4c" strokeWidth="2" />
              <rect x="190" y="430" width="20" height="40" rx="10" fill="#dba27b" stroke="rgba(120,72,40,0.4)" />
              <ellipse cx="200" cy="468" rx="10" ry="8" fill="#c98a72" />
            </g>
          )}
        </g>
      )}

      {layer === 'surface' && side === 'back' && (
        <g>
          <ellipse cx="200" cy="70" rx="44" ry="56" fill="#3a2a20" />
          {female && <path d="M158,60 L152,190 Q200,210 248,190 L242,60 Q200,34 158,60 Z" fill="#3a2a20" />}
          <ellipse cx="164" cy="216" rx="26" ry="40" fill="rgba(120,72,40,0.16)" transform="rotate(14 164 216)" />
          <ellipse cx="236" cy="216" rx="26" ry="40" fill="rgba(120,72,40,0.16)" transform="rotate(-14 236 216)" />
          <path d="M200,150 L200,420" stroke="rgba(120,72,40,0.4)" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
          <ellipse cx="170" cy="440" rx="30" ry="34" fill="rgba(238,195,158,0.85)" stroke={skinLine} />
          <ellipse cx="230" cy="440" rx="30" ry="34" fill="rgba(238,195,158,0.85)" stroke={skinLine} />
          <path d="M200,408 L200,470" stroke="rgba(120,72,40,0.5)" strokeWidth="2.5" />
          <ellipse cx="166" cy="648" rx="17" ry="34" fill="rgba(120,72,40,0.16)" />
          <ellipse cx="234" cy="648" rx="17" ry="34" fill="rgba(120,72,40,0.16)" />
        </g>
      )}

      {layer === 'muscles' && (
        <g fill="rgba(255,150,140,0.5)" stroke="rgba(90,16,22,0.55)" strokeWidth="1.5">
          <ellipse cx="168" cy="204" rx="30" ry="22" /><ellipse cx="232" cy="204" rx="30" ry="22" />
          {[262, 292, 322].map((y) => (<g key={y}><rect x="172" y={y} width="24" height="24" rx="7" /><rect x="204" y={y} width="24" height="24" rx="7" /></g>))}
          <circle cx="128" cy="182" r="24" /><circle cx="272" cy="182" r="24" />
          <ellipse cx="110" cy="244" rx="17" ry="38" transform="rotate(10 110 244)" />
          <ellipse cx="290" cy="244" rx="17" ry="38" transform="rotate(-10 290 244)" />
          <ellipse cx="92" cy="356" rx="14" ry="40" transform="rotate(6 92 356)" />
          <ellipse cx="308" cy="356" rx="14" ry="40" transform="rotate(-6 308 356)" />
          <ellipse cx="166" cy="510" rx="24" ry="58" /><ellipse cx="234" cy="510" rx="24" ry="58" />
          <ellipse cx="166" cy="648" rx="17" ry="40" /><ellipse cx="234" cy="648" rx="17" ry="40" />
          {side === 'back' && (<g><ellipse cx="200" cy="210" rx="46" ry="58" /><ellipse cx="170" cy="440" rx="30" ry="34" /><ellipse cx="230" cy="440" rx="30" ry="34" /></g>)}
          {side === 'front' && (<g fill="#fff" stroke="none"><ellipse cx="181" cy="78" rx="8" ry="5" /><ellipse cx="219" cy="78" rx="8" ry="5" /></g>)}
        </g>
      )}

      {layer === 'organs' && (
        <g stroke="rgba(90,30,40,0.45)" strokeWidth="1.5">
          <g fill="#e8a7b8">
            <ellipse cx="182" cy="52" rx="24" ry="27" /><ellipse cx="218" cy="52" rx="24" ry="27" />
            <path d="M166,44 Q182,32 196,44 M204,44 Q218,32 234,44 M168,62 Q184,52 196,62 M204,62 Q216,52 232,62" fill="none" stroke="#b96a82" strokeWidth="2.5" />
          </g>
          <rect x="193" y="118" width="14" height="62" rx="6" fill="#d9b8a6" />
          <path d="M200,180 L168,206 M200,180 L232,206" stroke="#d9b8a6" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M186,196 Q146,196 140,244 Q138,282 168,284 Q190,284 190,244 Z" fill="#e58b93" />
          <path d="M214,196 Q254,196 260,244 Q262,282 232,284 Q210,284 210,244 Z" fill="#e58b93" />
          <path d="M200,206 Q226,200 230,226 Q232,254 208,268 Q190,258 188,234 Q188,212 200,206 Z" fill={`url(#organ-${uid})`} />
          <path d="M196,214 Q210,206 220,218" stroke="#8e2f35" strokeWidth="3" fill="none" />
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
              <ellipse cx="168" cy="210" rx="26" ry="24" fill="rgba(238,195,158,0.55)" />
              <ellipse cx="232" cy="210" rx="26" ry="24" fill="rgba(238,195,158,0.55)" />
            </g>
          ) : (
            <g>
              <circle cx="200" cy="430" r="13" fill="#b0703f" />
              <path d="M188,424 Q168,420 172,448 M212,424 Q232,420 228,448" stroke="#d9b8a6" strokeWidth="5" fill="none" />
              <ellipse cx="186" cy="474" rx="12" ry="16" fill="#e3d3c2" /><ellipse cx="214" cy="474" rx="12" ry="16" fill="#e3d3c2" />
              {side === 'front' && (<g><rect x="191" y="434" width="18" height="36" rx="9" fill="#dba27b" /><ellipse cx="200" cy="468" rx="10" ry="8" fill="#c98a72" /></g>)}
            </g>
          )}
        </g>
      )}

      {xray && (
        <g>
          <ellipse cx="200" cy="72" rx="40" ry="50" {...bone} strokeWidth="6" />
          <circle cx="182" cy="78" r="10" {...boneThin} /><circle cx="218" cy="78" r="10" {...boneThin} />
          <path d="M200,86 L194,102 L206,102 Z" {...boneThin} />
          <path d="M176,112 Q200,126 224,112" {...bone} />
          <path d="M182,108 L182,118 M192,112 L192,122 M202,112 L202,122 M212,110 L212,120" {...boneThin} />
          {Array.from({ length: 17 }, (_, i) => 140 + i * 16).map((y) => (
            <rect key={y} x="188" y={y} width="24" height="10" rx="3" fill="#dfe6f2" opacity="0.92" />
          ))}
          <path d="M196,158 Q160,150 132,168 M204,158 Q240,150 268,168" {...bone} />
          {[190, 214, 238, 262].map((y) => (
            <g key={y}>
              <path d={`M196,${y} Q148,${y - 4} 140,${y + 26}`} {...boneThin} />
              <path d={`M204,${y} Q252,${y - 4} 260,${y + 26}`} {...boneThin} />
            </g>
          ))}
          <path d="M200,176 L200,272" {...bone} />
          <path d="M148,392 Q200,372 252,392 Q258,432 226,448 Q200,438 174,448 Q142,432 148,392 Z" {...bone} />
          <path d="M130,178 L106,296 M104,304 L90,412 M116,306 L102,410" {...bone} />
          <path d="M270,178 L294,296 M296,304 L310,412 M284,306 L298,410" {...bone} />
          <circle cx="104" cy="300" r="9" fill="#dfe6f2" /><circle cx="296" cy="300" r="9" fill="#dfe6f2" />
          <path d="M84,424 L78,486 M92,424 L92,490 M100,420 L106,478" {...boneThin} />
          <path d="M316,424 L322,486 M308,424 L308,490 M300,420 L294,478" {...boneThin} />
          <path d="M170,446 L167,578 M230,446 L233,578" {...bone} strokeWidth="10" />
          <circle cx="166" cy="588" r="12" fill="#dfe6f2" /><circle cx="234" cy="588" r="12" fill="#dfe6f2" />
          <path d="M162,600 L164,716 M178,602 L178,710 M238,600 L236,716 M222,602 L222,710" {...bone} />
          <path d="M164,724 L150,772 M172,726 L168,778 M236,724 L250,772 M228,726 L232,778" {...boneThin} />
        </g>
      )}

      {hotspots.map((part) => {
        const active = part.id === selectedId;
        return (
          <g key={part.id} className="anatomy-hotspot" onClick={() => onPick?.(part)}>
            <title>{part.name}</title>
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
  const dragRef = useRef<{ startX: number; startAngle: number } | null>(null);
  useEffect(() => {
    if (!spinning || mode !== '3d') return;
    const timer = window.setInterval(() => setAngle((a) => (a + 2) % 360), 40);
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
              <BodyFigure sex={sex} side={displaySide} layer={layer} uid="main" hotspots={figureParts} selectedId={quiz ? undefined : selected.id} onPick={pickOnFigure} />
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
              <h3>{selected.name}</h3>
              <p className="anatomy-latin">{selected.latin}</p>
            </div>
            <div className="anatomy-zoom">
              <BodyFigure sex={sex} side={selected.side === 'both' ? side : selected.side} layer={zoomLayer} uid="zoom"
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
                  {part.name}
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
    </div>
  );
}
