import { useEffect, useState } from 'react';
import './SexEducation.css';

/**
 * Intimacy and Personal Health
 * English education for adults with published medical plates.
 * Plates: Dickinson cross-section drawing and Gray's Anatomy plate 1139,
 * both via Wikimedia Commons (public domain / free licence, credited below).
 */

const STEPS = [
  {
    title: '1. Consent and communication',
    body: 'Both adults freely agree, and either can stop at any point. Decide first: condom or not, contraception, boundaries, likes and dislikes. If alcohol or pressure removes real choice, there is no consent and nothing should start.',
  },
  {
    title: '2. Arousal',
    body: 'Kissing, touching and stimulation raise blood flow to the genitals. The penis becomes erect. The clitoris and vulva swell. Heart rate and breathing rise. Rushing this stage is the main cause of pain later.',
  },
  {
    title: '3. Lubrication',
    body: 'The vagina produces lubrication and its inner part expands; the uterus lifts slightly. This makes intercourse comfortable. If lubrication is not enough, add water-based lubricant. Never use oil-based lubricant with latex condoms, it can break them.',
  },
  {
    title: '4. Penetration: what goes where',
    body: 'The erect penis enters the vagina slowly, only as far as feels good. The vagina is elastic and stretches around it. The penis does not enter the uterus, because the cervix blocks that opening. The urethra is a separate opening and is never penetrated. Pain means stop, add lubricant, change angle, or stop completely.',
  },
  {
    title: '5. Movement and stimulation',
    body: 'Rhythmic movement creates friction and pressure, and that is where pleasure comes from. Most women need direct clitoral stimulation to orgasm, by hand, body contact or a vibrator, during or instead of penetration. Adjust speed, depth and angle by feedback, never by force.',
  },
  {
    title: '6. Orgasm',
    body: 'At orgasm the pelvic floor muscles contract rhythmically, about every 0.8 seconds, and oxytocin is released. In men it usually happens with ejaculation. In women it can happen once or several times. Female orgasm is not required for pregnancy.',
  },
  {
    title: '7. Ejaculation and the sperm journey',
    body: 'Semen is released inside the vagina near the cervix. Millions of sperm swim through the cervical mucus, the uterus and into the fallopian tubes. If an egg was released within the last day, one sperm can fertilize it in the tube. Sperm survive up to 5 days, so pregnancy is possible from sex before ovulation.',
  },
  {
    title: '8. Aftercare and safety check',
    body: 'Hold the condom base while withdrawing, tie it and bin it. Wash hands and genitals with water and urinate, which lowers urinary infection risk. Rest and talk. If a condom broke or contraception was missed, emergency contraception works best as soon as possible, and STI testing is advised.',
  },
];

const LEGEND: Array<[number, string]> = [
  [1, 'Glans of clitoris'],
  [2, 'Body of clitoris'],
  [3, 'Paraurethral glands'],
  [4, 'Uterus'],
  [5, 'Uterine (fallopian) tubes'],
  [6, 'Ovary'],
  [7, 'Vagina'],
  [8, 'Labia'],
  [9, 'Seminal vesicles'],
  [10, 'Ampulla of ductus deferens'],
  [11, 'Ejaculatory duct'],
  [12, 'Prostate'],
  [13, 'Bulb of penis'],
  [14, 'Urethra'],
  [15, 'Epididymis'],
  [16, 'Testicle'],
  [17, 'Scrotum'],
  [18, 'Body of penis'],
  [19, 'Glans of penis'],
];

function AnimatedProcess({ step, playing }: { step: number; playing: boolean }) {
  const aroused = step >= 1 && step <= 6;
  const penetrating = step >= 3 && step <= 6;
  const thrusting = (step === 4 || step === 5) && playing;
  const orgasm = step === 5;
  const ejaculating = step === 6;
  return (
    <svg className={`sexed-svg ${playing ? 'is-playing' : ''}`} viewBox="0 0 640 470" role="img"
      aria-label="Animated realistic cross-section of the full process, side view">
      <defs>
        <linearGradient id="ap-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6d3ae" /><stop offset="0.55" stopColor="#e8b48c" /><stop offset="1" stopColor="#cf9268" />
        </linearGradient>
        <linearGradient id="ap-skin-m" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eec39e" /><stop offset="0.55" stopColor="#dda273" /><stop offset="1" stopColor="#bd7f52" />
        </linearGradient>
        <radialGradient id="ap-uterus" cx="0.38" cy="0.3" r="0.95">
          <stop offset="0" stopColor="#eda0ae" /><stop offset="0.6" stopColor="#cd6a7e" /><stop offset="1" stopColor="#9c4256" />
        </radialGradient>
        <radialGradient id="ap-bladder" cx="0.4" cy="0.35" r="0.9">
          <stop offset="0" stopColor="#f2dd9a" /><stop offset="1" stopColor="#d3ac4e" />
        </radialGradient>
        <linearGradient id="ap-vagina" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e79aab" /><stop offset="1" stopColor="#b95f74" />
        </linearGradient>
        <linearGradient id="ap-muscle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c96a5e" /><stop offset="1" stopColor="#9c453c" />
        </linearGradient>
        <filter id="ap-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <rect width="640" height="470" rx="18" fill="#10182b" />
      <ellipse cx="330" cy="448" rx="270" ry="16" fill="#000" opacity="0.35" filter="url(#ap-soft)" />
      <text x="28" y="40" fontSize="15" fill="#aebadb">Side cross-section · front of body to the right</text>

      {/* Female body: waist, belly, buttock, thigh */}
      <path d="M232,58 C312,44 398,66 432,118 C458,158 450,214 464,268 C474,308 492,344 482,382 C476,410 448,428 420,424 L458,458 L292,458 C314,420 304,388 278,360 C232,312 192,296 174,240 C156,184 178,72 232,58 Z"
        fill="url(#ap-skin)" stroke="rgba(120,72,40,.45)" strokeWidth="2" />
      {/* fat and muscle layers under skin */}
      <path d="M240,78 C306,66 378,84 408,128 C430,162 424,212 436,260" fill="none" stroke="#f2dd9a" strokeWidth="9" opacity="0.55" />
      <path d="M252,96 C310,86 366,102 392,140 C410,170 406,214 416,256" fill="none" stroke="url(#ap-muscle)" strokeWidth="8" opacity="0.6" />
      {/* sacrum and spine */}
      <g fill="#e9edf5" stroke="rgba(90,100,130,.5)">
        <ellipse cx="240" cy="122" rx="19" ry="13" transform="rotate(-24 238 120)" />
        <ellipse cx="232" cy="152" rx="20" ry="14" transform="rotate(-18 228 156)" />
        <path d="M214,182 C246,196 262,228 258,264 C254,296 232,318 206,322 C222,292 226,252 214,182 Z" />
      </g>
      {/* rectum */}
      <path d="M258,196 C244,258 260,328 314,390" stroke="#a85a4c" strokeWidth="21" fill="none" strokeLinecap="round" />
      <path d="M258,196 C244,258 260,328 314,390" stroke="#c47a68" strokeWidth="9" fill="none" strokeLinecap="round" opacity="0.8" />
      {/* bladder */}
      <ellipse cx="408" cy="244" rx="35" ry="28" fill="url(#ap-bladder)" stroke="rgba(90,30,40,.4)" />
      <path d="M424,268 C438,292 450,312 462,328" stroke="#d3ac4e" strokeWidth="7" fill="none" strokeLinecap="round" />
      {/* uterus, lifts slightly when aroused */}
      <g className={aroused ? 'ap-uterus-lift' : ''}>
        <path d="M296,126 C336,114 370,144 364,188 C359,228 336,256 310,250 C284,244 274,140 296,126 Z"
          fill="url(#ap-uterus)" stroke="rgba(90,30,40,.45)" strokeWidth="1.6" />
        <path d="M310,156 C328,147 348,161 347,185 C346,207 330,222 315,215 C301,207 299,167 310,156 Z" fill="#f0bcc6" />
        <ellipse cx="322" cy="254" rx="16" ry="12" fill="#a84a5e" stroke="rgba(90,30,40,.45)" />
        <path d="M358,148 C392,130 422,140 432,164" stroke="#cd6a7e" strokeWidth="9" fill="none" strokeLinecap="round" />
        <ellipse cx="440" cy="174" rx="17" ry="13" fill="#efe0e8" stroke="rgba(90,30,40,.4)" />
        <circle cx="436" cy="170" r="3.4" fill="#d9a7b8" /><circle cx="446" cy="178" r="2.8" fill="#d9a7b8" />
      </g>
      {/* blood vessels */}
      {/* vagina canal with folded walls */}
      <path d="M326,258 C364,296 406,326 448,350" stroke="#7e3f4e" strokeWidth="42" fill="none" strokeLinecap="round" />
      <path d="M326,258 C364,296 406,326 448,350" stroke="url(#ap-vagina)" strokeWidth="30" fill="none" strokeLinecap="round" />
      <path d="M340,272 C372,302 406,328 440,348" stroke="rgba(255,220,228,.75)" strokeWidth="3" fill="none" strokeDasharray="5 7" />
      {/* pubic bone, labia, clitoris */}
      <ellipse cx="442" cy="300" rx="11" ry="17" fill="#e9edf5" transform="rotate(22 442 300)" />
      <path d="M452,330 C470,340 476,358 468,374 C458,362 452,348 452,330 Z" fill="#d99e73" stroke="rgba(120,72,40,.4)" />
      <circle cx="468" cy="336" r={aroused ? 11 : 7} fill="#b96a5e" className={aroused && playing ? 'sexed-glow' : ''} />
      {/* lubrication */}
      {step >= 2 && step <= 6 && (
        <g fill="#cfe8ff" opacity="0.9">
          <circle cx="438" cy="356" r="4" className="ap-drop" />
          <circle cx="452" cy="366" r="3" className="ap-drop ap-drop-2" />
          <circle cx="426" cy="346" r="2.6" className="ap-drop ap-drop-3" />
        </g>
      )}
      {/* orgasm contraction rings */}
      {orgasm && playing && (
        <g fill="none" stroke="#f59e0b" strokeWidth="3">
          <circle cx="392" cy="312" r="26" className="ap-ring" />
          <circle cx="392" cy="312" r="26" className="ap-ring ap-ring-2" />
        </g>
      )}
      {/* male: hip, thigh, penis, scrotum */}
      
      <g className={thrusting ? 'ap-thrust' : ''} opacity={step >= 1 ? 1 : 0.4}>
        {penetrating ? (
          <g>
            <path d="M396,306 L592,448" stroke="url(#ap-skin-m)" strokeWidth="37" strokeLinecap="round" fill="none" />
            <path d="M420,322 L574,436" stroke="rgba(140,80,50,.45)" strokeWidth="3" fill="none" />
            <path d="M452,318 C478,344 506,372 534,398" stroke="rgba(120,90,160,.5)" strokeWidth="2.4" fill="none" />
            <ellipse cx="392" cy="303" rx="21" ry="15" fill="#c98a72" transform="rotate(36 392 303)" />
            <ellipse cx="386" cy="298" rx="9" ry="6" fill="#dda28a" transform="rotate(36 386 298)" />
          </g>
        ) : (
          <g>
            <path d="M516,412 L612,394" stroke="url(#ap-skin-m)" strokeWidth="33" strokeLinecap="round" fill="none" />
            <ellipse cx="512" cy="413" rx="19" ry="14" fill="#c98a72" transform="rotate(-10 512 413)" />
          </g>
        )}
        <ellipse cx="584" cy="452" rx="21" ry="15" fill="#cf9470" />
        <ellipse cx="614" cy="438" rx="18" ry="13" fill="#cf9470" />
        <path d="M572,446 C582,440 594,442 602,450" stroke="rgba(120,72,40,.4)" strokeWidth="2" fill="none" />
      </g>
      {/* sperm journey */}
      {ejaculating && (
        <g fill="#ffffff">
          {[0, 0.45, 0.9, 1.35, 1.8, 2.25].map((delay) => (
            <g key={delay}>
              <circle r="4.6">
                <animateMotion dur="3.6s" begin={`${delay}s`} repeatCount="indefinite"
                  path="M402,308 C374,284 346,268 324,256 C316,232 318,204 334,184 C362,158 404,154 436,172" />
              </circle>
            </g>
          ))}
        </g>
      )}
      {/* labels */}
      <g fontSize="16" fontWeight="600" fill="#eef3ff" fontFamily="inherit">
        <text x="24" y="92">Uterus</text><path d="M88,88 L282,146" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="24" y="140">Rectum</text><path d="M96,136 L244,238" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="24" y="302">Cervix</text><path d="M88,298 L306,260" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="470" y="96">Ovary and tube</text><path d="M520,104 L452,164" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="500" y="222">Bladder</text><path d="M498,228 L444,240" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="508" y="286">Vagina</text><path d="M506,292 L440,328" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="508" y="330">Clitoris</text><path d="M506,326 L480,334" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="552" y="398">Penis</text>
      </g>
      {/* step banner */}
      <rect x="24" y="416" width="330" height="38" rx="19" fill="rgba(20,28,48,.85)" stroke="#f59e0b" />
      <text x="44" y="441" fontSize="17" fontWeight="700" fill="#fbbf24">
        {['Step 1 · Consent', 'Step 2 · Arousal', 'Step 3 · Lubrication', 'Step 4 · Penetration',
          'Step 5 · Movement', 'Step 6 · Orgasm', 'Step 7 · Ejaculation', 'Step 8 · Aftercare'][step]}
      </text>
    </svg>
  );
}

export default function SexEducation() {
  const [step, setStep] = useState(3);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setStep((s) => (s + 1) % STEPS.length), 6000);
    return () => window.clearInterval(timer);
  }, [playing]);

  return (
    <div className="sexed">
      <div className="anatomy-intro">
        <div>
          <h2>Intimacy and Personal Health</h2>
          <p>For adults. What actually happens when two people have intercourse, what goes where, and how to do it safely, step by step in plain English. The images are published medical plates, not cartoons.</p>
        </div>
      </div>

      <div className="sexed-stage">
        <div className="sexed-animated">
          <AnimatedProcess step={step} playing={playing} />
          <p className="sexed-animated-note">Animated full process, synced with the steps. Published medical plates are below for reference.</p>
        </div>

        <div className="sexed-panel" aria-live="polite">
          <h3>{STEPS[step].title}</h3>
          <p>{STEPS[step].body}</p>
          <div className="sexed-controls">
            <button onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Play'}</button>
            <button onClick={() => { setPlaying(false); setStep((s) => (s + STEPS.length - 1) % STEPS.length); }}>Previous step</button>
            <button onClick={() => { setPlaying(false); setStep((s) => (s + 1) % STEPS.length); }}>Next step</button>
          </div>
          <div className="sexed-dots" role="tablist" aria-label="Steps">
            {STEPS.map((s, i) => (
              <button key={s.title} className={i === step ? 'active' : ''} aria-label={s.title}
                onClick={() => { setPlaying(false); setStep(i); }} />
            ))}
          </div>
        </div>
      </div>

      <figure className="sexed-plate">
        <img
          src="https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Human_sexual_intercourse_%28drawing%29.png/960px-Human_sexual_intercourse_%28drawing%29.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail&_=20211007124119"
          alt="Medical cross-section drawing of intercourse with numbered parts"
          loading="lazy"
        />
        <figcaption>
          Reference plate: cross-section during intercourse, numbered 1 to 19.
          <span className="sexed-en"> Drawing by Robert L. Dickinson, via Wikimedia Commons.</span>
        </figcaption>
      </figure>

      <section className="sexed-card">
        <h3>What the numbers in the plate mean</h3>
        <div className="sexed-legend">
          {LEGEND.map(([n, name]) => (
            <div key={n} className="sexed-legend-item">
              <span className="sexed-num">{n}</span>
              <span><b>{name}</b></span>
            </div>
          ))}
        </div>
      </section>

      <div className="sexed-stage">
        <figure className="sexed-plate">
          <img
            src="https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Gray1139.png/573px-Gray1139.png"
            alt="Median sagittal section of the female pelvis, Gray's Anatomy plate 1139"
            loading="lazy"
          />
          <figcaption>
            Section of the female pelvis: bladder at the front, uterus and vagina in the middle, rectum at the back.
            <span className="sexed-en"> Gray's Anatomy plate 1139, public domain, via Wikimedia Commons.</span>
          </figcaption>
        </figure>
        <section className="sexed-card">
          <h3>What goes where</h3>
          <ul>
            <li><b>Penis into vagina:</b> vaginal intercourse. Pregnancy is possible. Condoms prevent pregnancy and STIs.</li>
            <li><b>Mouth on penis or vulva:</b> oral sex. No pregnancy risk, but herpes, gonorrhoea, syphilis and HPV can pass.</li>
            <li><b>Penis into anus:</b> anal sex. The anus does not lubricate itself, so lots of lubricant, a condom and a slow, gentle start are essential. Never go from anus to vagina without changing the condom.</li>
            <li><b>Hands and fingers:</b> on the clitoris, vulva or penis, or fingers in the vagina. Clean hands, short nails, lubricant helps. Lowest risk.</li>
            <li><b>Never:</b> anything into the urethra, and never continue through pain, bleeding or a partner saying stop.</li>
          </ul>
        </section>
      </div>

      <section className="sexed-card">
        <h3>How to do it, practically</h3>
        <ol>
          <li>Agree clearly and decide contraception first. Put a condom on the erect penis before any genital contact: pinch the tip, roll it fully down, add water-based lubricant outside.</li>
          <li>Give arousal and lubrication time. Penetration too early is the main cause of pain.</li>
          <li>Start shallow and slow. The receiving partner controlling depth, for example on top, is often most comfortable for beginners.</li>
          <li>Common positions: face to face with the man on top, woman on top (she controls depth and clitoral contact), side by side (gentle and shallow), rear entry (deeper, so go slower). Comfort and communication matter more than position.</li>
          <li>Keep checking in. Sounds and movement are feedback; silence or tensing can mean discomfort. Ask.</li>
          <li>After ejaculation, withdraw while still erect holding the condom. Then water, urination, rest and talk.</li>
        </ol>
      </section>

      <section className="sexed-card">
        <h3>Pregnancy, contraception and STIs</h3>
        <ul>
          <li>Most effective: implant and IUDs, over 99%. Pill, patch and ring about 93% with typical use. Condoms about 87% for pregnancy, and the only method that also prevents STIs.</li>
          <li>Withdrawal and period-tracking apps are among the least effective methods. Pre-ejaculate can contain sperm.</li>
          <li>Emergency contraception works best immediately, and up to 3 to 5 days depending on type. A copper IUD is the most effective emergency option.</li>
          <li>Many STIs have no symptoms. Test with new partners, vaccinate against HPV and hepatitis B, and use condoms until you have both tested and agreed exclusivity.</li>
          <li>Pain, bleeding after sex, unusual discharge, sores or burning urination need a clinic visit, not embarrassment.</li>
        </ul>
      </section>

      <section className="sexed-card">
        <h3>Words made simple</h3>
        <ul>
          <li><b>Penis:</b> male organ; urine and semen pass through it.</li>
          <li><b>Vagina:</b> elastic canal where the penis enters and a baby is born.</li>
          <li><b>Clitoris:</b> small, very sensitive organ above the vagina; the main source of female pleasure.</li>
          <li><b>Uterus:</b> where a baby grows. Nothing enters it during sex.</li>
          <li><b>Cervix:</b> the closed door between vagina and uterus; sperm pass through its mucus.</li>
          <li><b>Ovary and egg:</b> an egg is released about once a month.</li>
          <li><b>Sperm:</b> male cells in semen that swim to the egg.</li>
          <li><b>Orgasm:</b> peak pleasure with rhythmic muscle contractions.</li>
          <li><b>Condom:</b> thin cover on the penis preventing pregnancy and infections.</li>
        </ul>
      </section>

      <p className="anatomy-disclaimer">
        Educational information for adults, not medical advice. Age-of-consent laws differ by country; this section assumes consenting adults.
        For personal contraception, pain, fertility or STI concerns, see a clinician or sexual health clinic.
      </p>
    </div>
  );
}
