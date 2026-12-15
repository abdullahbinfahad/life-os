import { useEffect, useState } from 'react';
import './SexEducation.css';

/**
 * Intimacy and personal health for adults: what happens during vaginal intercourse,
 * step by step, with an animated scientific cross-section diagram.
 */

const STEPS = [
  {
    title: '1. Consent and communication',
    body: 'Both adults freely agree, can change their mind at any point, and talk about contraception, condoms, boundaries and what feels good. Without clear consent, stop. Alcohol or pressure that removes real choice means no consent.',
  },
  {
    title: '2. Arousal',
    body: 'Kissing, touching and stimulation of erogenous zones send signals through the autonomic nervous system. Blood flow to the genitals increases: the penis becomes erect, the vulva and clitoris swell, heart rate and breathing rise.',
  },
  {
    title: '3. Lubrication and erection',
    body: 'The vagina produces lubrication and its inner part expands; the uterus lifts slightly. A firm erection is maintained by blood trapped in the erectile tissue. Extra water-based or silicone lubricant reduces friction and condom breakage. Never use oil-based lubricant with latex condoms.',
  },
  {
    title: '4. Penetration: what goes where',
    body: 'The erect penis enters the vagina, slowly, at a comfortable angle, only as far as feels good. The vagina is elastic and stretches around it; it does not go into the uterus, the cervix blocks that opening. The urethra is a separate opening and is never penetrated. Pain means stop, add lubricant, change angle, or stop completely.',
  },
  {
    title: '5. Movement and stimulation',
    body: 'Rhythmic movement creates friction and pressure. Most women need direct clitoral stimulation to orgasm, by hand, body contact or a vibrator, during or instead of penetration. Depth, speed and angle are adjusted by feedback, not by force.',
  },
  {
    title: '6. Orgasm',
    body: 'Orgasm is a reflex of rhythmic pelvic floor contractions, about every 0.8 seconds, with release of oxytocin and prolactin. In males it usually happens with ejaculation; in females it can happen once or several times. Orgasm is not required for pregnancy, and not required for good sex.',
  },
  {
    title: '7. Ejaculation and sperm journey',
    body: 'Semen is expelled into the vagina near the cervix. Millions of sperm swim through cervical mucus, the uterus and into the fallopian tubes. If an egg was released within the last day, one sperm can fertilize it in the tube. Sperm can survive up to 5 days, so pregnancy is possible from sex before ovulation.',
  },
  {
    title: '8. Aftercare and safety check',
    body: 'Hold the condom base while withdrawing, tie and bin it, wash hands and genitals with water, urinate to reduce urinary infection risk. Talk, rest, check in emotionally. If a condom broke or contraception was missed, emergency contraception works best as soon as possible, and STI testing is advised.',
  },
];

function CrossSection({ step, playing }: { step: number; playing: boolean }) {
  const aroused = step >= 1;
  const penetrating = step >= 3;
  const ejaculating = step >= 6;
  return (
    <svg className={`sexed-svg ${playing ? 'is-playing' : ''}`} viewBox="0 0 640 430" role="img"
      aria-label="Animated scientific cross-section diagram of vaginal intercourse">
      <defs>
        <linearGradient id="sexed-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2c9a4" /><stop offset="1" stopColor="#d99e73" />
        </linearGradient>
        <linearGradient id="sexed-skin2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e5b088" /><stop offset="1" stopColor="#c98a5f" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="640" height="430" rx="18" fill="#141c30" />
      {/* Female pelvis, side cross-section (schematic) */}
      <path d="M150,40 C210,30 280,55 310,110 C335,155 330,205 355,250 C385,305 380,370 340,405 L210,405 C250,360 255,320 235,285 C205,235 150,220 128,170 C108,125 112,60 150,40 Z"
        fill="url(#sexed-skin)" opacity="0.92" />
      {/* bladder */}
      <ellipse cx="262" cy="238" rx="34" ry="27" fill="#e6c46a" stroke="rgba(90,30,40,.4)" />
      {/* uterus */}
      <path d="M238,168 C272,160 300,182 296,214 C292,244 268,262 246,254 C224,246 216,182 238,168 Z" fill="#c96a7d" stroke="rgba(90,30,40,.4)" />
      <path d="M252,196 C266,190 282,198 282,216 C282,232 268,242 256,238 C244,232 242,204 252,196 Z" fill="#e8a7b8" />
      {/* fallopian tube and ovary */}
      <path d="M292,182 C322,168 348,176 356,196" stroke="#c96a7d" strokeWidth="8" fill="none" strokeLinecap="round" />
      <ellipse cx="362" cy="204" rx="15" ry="11" fill="#e8d8e2" stroke="rgba(90,30,40,.4)" />
      {/* rectum */}
      <path d="M196,210 C182,260 186,320 214,368" stroke="#a85a4c" strokeWidth="17" fill="none" strokeLinecap="round" opacity="0.8" />
      {/* vagina canal */}
      <path d="M258,258 C282,300 306,338 338,366" stroke="#8a4f3e" strokeWidth="26" fill="none" strokeLinecap="round" />
      <path d="M258,258 C282,300 306,338 338,366" stroke="#d98a9b" strokeWidth="15" fill="none" strokeLinecap="round" />
      {/* clitoris */}
      <circle cx="352" cy="352" r={aroused ? 9 : 6} fill="#9c5f4c" className={aroused ? 'sexed-glow' : ''} />
      {/* pubic bone */}
      <ellipse cx="318" cy="300" rx="17" ry="24" fill="#e8edf5" opacity="0.85" transform="rotate(24 318 300)" />
      {/* Penis (schematic), animated thrust when penetrating */}
      <g className={penetrating ? 'sexed-penis' : ''} opacity={step >= 1 ? 1 : 0.35}>
        <path d={penetrating
          ? 'M470,392 C430,368 392,344 362,320 C348,309 330,318 334,334 C338,350 368,374 404,398 C438,420 470,428 492,420 C512,412 500,402 470,392 Z'
          : 'M520,360 C488,352 458,356 440,370 C428,380 436,396 454,398 C486,402 522,392 538,378 C548,368 540,363 520,360 Z'}
          fill="url(#sexed-skin2)" stroke="rgba(120,72,40,.4)" />
        <ellipse cx={penetrating ? 344 : 448} cy={penetrating ? 328 : 384} rx="15" ry="12" fill="#c98a72"
          transform={`rotate(-38 ${penetrating ? 344 : 448} ${penetrating ? 328 : 384})`} />
        {/* testicles */}
        <ellipse cx="512" cy="424" rx="17" ry="13" fill="#cf9470" />
        <ellipse cx="540" cy="414" rx="15" ry="12" fill="#cf9470" />
      </g>
      {/* sperm journey */}
      {ejaculating && (
        <g fill="#fff">
          {[0, 0.5, 1, 1.5, 2].map((delay) => (
            <circle key={delay} r="4">
              <animateMotion dur="3.2s" begin={`${delay}s`} repeatCount="indefinite"
                path="M344,332 C320,306 292,282 262,260 C252,244 256,224 270,208 C292,192 326,186 356,200" />
            </circle>
          ))}
        </g>
      )}
      {/* labels */}
      <g fontSize="14" fill="#dbe4f5" fontFamily="inherit">
        <text x="36" y="80">Uterus</text><path d="M96,76 L226,180" stroke="#7c83ff" strokeWidth="1.4" />
        <text x="36" y="120">Bladder</text><path d="M104,116 L232,232" stroke="#7c83ff" strokeWidth="1.4" />
        <text x="36" y="160">Rectum</text><path d="M102,156 L190,250" stroke="#7c83ff" strokeWidth="1.4" />
        <text x="430" y="70">Ovary and tube</text><path d="M500,78 L372,196" stroke="#7c83ff" strokeWidth="1.4" />
        <text x="452" y="300">Vagina</text><path d="M448,306 L340,352" stroke="#7c83ff" strokeWidth="1.4" />
        <text x="452" y="336">Clitoris</text><path d="M452,330 L362,350" stroke="#7c83ff" strokeWidth="1.4" />
        <text x="500" y="392">Penis</text>
        <text x="36" y="404">Cervix blocks the uterus opening</text>
      </g>
    </svg>
  );
}

export default function SexEducation() {
  const [step, setStep] = useState(3);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setStep((s) => (s + 1) % STEPS.length), 4200);
    return () => window.clearInterval(timer);
  }, [playing]);

  return (
    <div className="sexed">
      <div className="anatomy-intro">
        <div>
          <h2>Intimacy and Personal Health</h2>
          <p>For adults. What actually happens when two people have vaginal intercourse, what goes where, how to do it safely, and what happens inside the body. Scientific diagrams only.</p>
        </div>
      </div>

      <div className="sexed-stage">
        <CrossSection step={step} playing={playing} />
        <div className="sexed-panel" aria-live="polite">
          <h3>{STEPS[step].title}</h3>
          <p>{STEPS[step].body}</p>
          <div className="sexed-controls">
            <button onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause animation' : 'Play animation'}</button>
            <button onClick={() => { setPlaying(false); setStep((s) => (s + STEPS.length - 1) % STEPS.length); }}>Previous</button>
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

      <section className="sexed-card">
        <h3>What goes where</h3>
        <ul>
          <li><b>Penis into vagina:</b> vaginal intercourse. Can cause pregnancy. Condoms prevent pregnancy and STIs.</li>
          <li><b>Mouth on penis or vulva:</b> oral sex. No pregnancy risk, but STIs including herpes, gonorrhoea, syphilis and HPV can pass. Condoms or dental dams reduce risk.</li>
          <li><b>Penis into anus:</b> anal sex. The anus does not lubricate itself, so lots of lubricant and slow, gentle entry are essential, with a condom. Never go from anus to vagina without changing the condom, because of infection risk.</li>
          <li><b>Hands and fingers:</b> on the vulva, clitoris or penis, or fingers in the vagina. Clean hands, short nails, lubricant helps. Lowest risk activity.</li>
          <li><b>Never:</b> anything into the urethra, and never continue through pain, bleeding or a partner saying stop.</li>
        </ul>
      </section>

      <section className="sexed-card">
        <h3>How to do it, practically</h3>
        <ol>
          <li>Agree clearly, decide contraception first. Put a condom on the erect penis before any genital contact: pinch the tip, roll it fully down, use water-based lubricant outside.</li>
          <li>Spend time on arousal. Penetration before lubrication and relaxation is the main cause of pain.</li>
          <li>Start shallow and slow. The receiving partner controlling depth and speed, for example on top, is often most comfortable for beginners.</li>
          <li>Common positions: face to face with the man on top (missionary), woman on top (she controls depth and clitoral contact), side by side (gentle, shallow), rear entry (deeper, so go slower). Comfort and communication matter more than position.</li>
          <li>Keep checking in. Sounds and movement are feedback, silence or tensing can mean discomfort. Ask.</li>
          <li>After ejaculation, withdraw while still erect holding the condom, then aftercare: water, urination, rest, talk.</li>
        </ol>
      </section>

      <section className="sexed-card">
        <h3>Pregnancy, contraception and STIs</h3>
        <ul>
          <li>Most effective: implant and IUDs, over 99%. Pill, patch and ring about 93% with typical use. Condoms about 87% typical use for pregnancy, and the only method that also prevents STIs.</li>
          <li>Withdrawal and period-tracking apps are among the least effective methods. Pre-ejaculate can contain sperm.</li>
          <li>Emergency contraception works best immediately and up to 3 to 5 days depending on type. A copper IUD is the most effective emergency option.</li>
          <li>Many STIs have no symptoms. Test with new partners, vaccinate against HPV and hepatitis B, and use condoms until you have both tested and agreed exclusivity.</li>
          <li>Pain, bleeding after sex, unusual discharge, sores or burning urination need a clinic visit, not embarrassment.</li>
        </ul>
      </section>

      <p className="anatomy-disclaimer">
        Educational information for adults, not medical advice. Laws on age of consent differ by country; this section assumes consenting adults.
        For personal contraception, pain, fertility or STI concerns, see a clinician or sexual health clinic.
      </p>
    </div>
  );
}
