import { useEffect, useState } from 'react';
import './SexEducation.css';

/**
 * Intimacy and personal health for adults: what happens during vaginal intercourse,
 * step by step, with an animated scientific cross-section diagram.
 */

const STEPS = [
  {
    title: '1. Consent and communication',
    bn: 'দুজন প্রাপ্তবয়স্ক মানুষের স্পষ্ট সম্মতি ছাড়া কিছুই শুরু হবে না। যেকোনো সময় থামা যাবে।',
    body: 'Both adults freely agree, can change their mind at any point, and talk about contraception, condoms, boundaries and what feels good. Without clear consent, stop. Alcohol or pressure that removes real choice means no consent.',
  },
  {
    title: '2. Arousal',
    bn: 'স্পর্শ ও উত্তেজনায় যৌনাঙ্গে রক্তপ্রবাহ বাড়ে। পুরুষাঙ্গ শক্ত হয়, যোনি ও ভগাঙ্কুর ফুলে ওঠে।',
    body: 'Kissing, touching and stimulation of erogenous zones send signals through the autonomic nervous system. Blood flow to the genitals increases: the penis becomes erect, the vulva and clitoris swell, heart rate and breathing rise.',
  },
  {
    title: '3. Lubrication and erection',
    bn: 'যোনি পিচ্ছিল হয় এবং ভেতরে প্রসারিত হয়, যাতে মিলন আরামদায়ক হয়।',
    body: 'The vagina produces lubrication and its inner part expands; the uterus lifts slightly. A firm erection is maintained by blood trapped in the erectile tissue. Extra water-based or silicone lubricant reduces friction and condom breakage. Never use oil-based lubricant with latex condoms.',
  },
  {
    title: '4. Penetration: what goes where',
    bn: 'শক্ত পুরুষাঙ্গ ধীরে ধীরে যোনির ভেতরে ঢোকে। এটি জরায়ুর ভেতরে যায় না, জরায়ুমুখ পথ বন্ধ রাখে।',
    body: 'The erect penis enters the vagina, slowly, at a comfortable angle, only as far as feels good. The vagina is elastic and stretches around it; it does not go into the uterus, the cervix blocks that opening. The urethra is a separate opening and is never penetrated. Pain means stop, add lubricant, change angle, or stop completely.',
  },
  {
    title: '5. Movement and stimulation',
    bn: 'ছন্দময় নড়াচড়া ও ভগাঙ্কুরে স্পর্শ থেকে আনন্দ আসে। ব্যথা হলে থামতে হবে।',
    body: 'Rhythmic movement creates friction and pressure. Most women need direct clitoral stimulation to orgasm, by hand, body contact or a vibrator, during or instead of penetration. Depth, speed and angle are adjusted by feedback, not by force.',
  },
  {
    title: '6. Orgasm',
    bn: 'চরম আনন্দের মুহূর্তে পেলভিক পেশি ছন্দে সংকুচিত হয়।',
    body: 'Orgasm is a reflex of rhythmic pelvic floor contractions, about every 0.8 seconds, with release of oxytocin and prolactin. In males it usually happens with ejaculation; in females it can happen once or several times. Orgasm is not required for pregnancy, and not required for good sex.',
  },
  {
    title: '7. Ejaculation and sperm journey',
    bn: 'বীর্য যোনিতে পড়ে, শুক্রাণু জরায়ু পেরিয়ে নালীতে ডিম্বাণুর দিকে সাঁতার কাটে।',
    body: 'Semen is expelled into the vagina near the cervix. Millions of sperm swim through cervical mucus, the uterus and into the fallopian tubes. If an egg was released within the last day, one sperm can fertilize it in the tube. Sperm can survive up to 5 days, so pregnancy is possible from sex before ovulation.',
  },
  {
    title: '8. Aftercare and safety check',
    bn: 'কনডম সাবধানে খুলুন, পানি দিয়ে ধুয়ে নিন, প্রস্রাব করুন এবং সঙ্গীর খোঁজ নিন।',
    body: 'Hold the condom base while withdrawing, tie and bin it, wash hands and genitals with water, urinate to reduce urinary infection risk. Talk, rest, check in emotionally. If a condom broke or contraception was missed, emergency contraception works best as soon as possible, and STI testing is advised.',
  },
];

function CrossSection({ step, playing }: { step: number; playing: boolean }) {
  const aroused = step >= 1;
  const penetrating = step >= 3;
  const ejaculating = step >= 6;
  return (
    <svg className={`sexed-svg ${playing ? 'is-playing' : ''}`} viewBox="0 0 640 460" role="img"
      aria-label="Animated scientific cross-section diagram of vaginal intercourse, side view of the female pelvis">
      <defs>
        <linearGradient id="sexed-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2c9a4" /><stop offset="1" stopColor="#d99e73" />
        </linearGradient>
        <linearGradient id="sexed-skin2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e5b088" /><stop offset="1" stopColor="#c98a5f" />
        </linearGradient>
        <radialGradient id="sexed-uterus" cx="0.4" cy="0.35" r="0.9">
          <stop offset="0" stopColor="#e58b9b" /><stop offset="1" stopColor="#a84a5e" />
        </radialGradient>
        <marker id="sexed-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#f59e0b" />
        </marker>
      </defs>
      <rect x="0" y="0" width="640" height="460" rx="18" fill="#141c30" />
      {/* Female pelvis outline, side view, front of body to the right */}
      <path d="M225,28 C300,18 385,34 420,84 C448,124 440,178 452,232 C462,278 478,318 470,356 C464,386 440,404 414,402 L452,446 L300,446 C318,408 306,378 282,352 C238,306 196,292 178,238 C160,184 176,58 225,28 Z"
        fill="url(#sexed-skin)" opacity="0.5" stroke="rgba(238,195,158,.7)" strokeWidth="2" />
      <text x="330" y="52" fontSize="14" fill="#dbe4f5">front of body →</text>
      {/* rectum (back side) */}
      <path d="M252,190 C238,252 252,322 306,384" stroke="#a85a4c" strokeWidth="20" fill="none" strokeLinecap="round" opacity="0.85" />
      {/* bladder (front side, below uterus) */}
      <ellipse cx="405" cy="242" rx="33" ry="27" fill="#e6c46a" stroke="rgba(90,30,40,.45)" />
      {/* uterus */}
      <path d="M292,128 C330,118 362,146 356,188 C351,226 330,252 306,246 C282,240 272,140 292,128 Z"
        fill="url(#sexed-uterus)" stroke="rgba(90,30,40,.45)" />
      <path d="M306,158 C322,150 340,162 339,184 C338,204 324,218 311,212 C298,205 296,168 306,158 Z" fill="#e8a7b8" />
      {/* cervix */}
      <ellipse cx="318" cy="252" rx="15" ry="11" fill="#b45a6e" stroke="rgba(90,30,40,.45)" />
      {/* fallopian tube and ovary */}
      <path d="M352,150 C384,134 412,142 422,164" stroke="#c96a7d" strokeWidth="8" fill="none" strokeLinecap="round" />
      <ellipse cx="430" cy="174" rx="16" ry="12" fill="#e8d8e2" stroke="rgba(90,30,40,.45)" />
      {/* vagina canal: cervix to opening */}
      <path d="M322,256 C360,292 402,322 445,348" stroke="#8a4f3e" strokeWidth="38" fill="none" strokeLinecap="round" />
      <path d="M322,256 C360,292 402,322 445,348" stroke="#d98a9b" strokeWidth="26" fill="none" strokeLinecap="round" />
      {/* pubic bone */}
      <ellipse cx="438" cy="298" rx="15" ry="22" fill="#e8edf5" opacity="0.9" transform="rotate(22 428 306)" />
      {/* clitoris, above the vaginal opening */}
      <circle cx="464" cy="336" r={aroused ? 10 : 7} fill="#9c5f4c" className={aroused ? 'sexed-glow' : ''} />
      {/* penis: glans inside the vagina when penetrating */}
      <g className={penetrating ? 'sexed-penis' : ''} opacity={step >= 1 ? 1 : 0.35}>
        {penetrating ? (
          <g>
            <path d="M392,304 L584,444" stroke="url(#sexed-skin2)" strokeWidth="34" strokeLinecap="round" fill="none" />
            <path d="M392,304 L584,444" stroke="rgba(120,72,40,.35)" strokeWidth="34" strokeLinecap="round" fill="none" opacity="0.25" />
            <ellipse cx="388" cy="301" rx="19" ry="14" fill="#c98a72" transform="rotate(36 388 301)" />
          </g>
        ) : (
          <g>
            <path d="M512,408 L606,392" stroke="url(#sexed-skin2)" strokeWidth="30" strokeLinecap="round" fill="none" />
            <ellipse cx="508" cy="409" rx="17" ry="13" fill="#c98a72" transform="rotate(-10 508 409)" />
          </g>
        )}
        <ellipse cx="578" cy="448" rx="19" ry="13" fill="#cf9470" />
        <ellipse cx="606" cy="434" rx="16" ry="12" fill="#cf9470" />
      </g>
      {/* sperm journey: vagina, cervix, uterus, tube, egg */}
      {ejaculating && (
        <g fill="#ffffff">
          {[0, 0.5, 1, 1.5, 2].map((delay) => (
            <circle key={delay} r="4.5">
              <animateMotion dur="3.4s" begin={`${delay}s`} repeatCount="indefinite"
                path="M398,306 C372,284 344,268 322,254 C314,232 316,204 330,184 C356,160 398,156 428,172" />
            </circle>
          ))}
        </g>
      )}
      {/* labels, kept apart */}
      <g fontSize="17" fontWeight="600" fill="#eef3ff" fontFamily="inherit">
        <text x="28" y="92">Uterus (womb)</text><path d="M168,88 L282,150" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="28" y="140">Rectum</text><path d="M104,136 L238,236" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="28" y="300">Cervix: closed door</text><path d="M196,296 L304,258" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="452" y="96">Ovary and tube</text><path d="M508,104 L440,164" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="492" y="228">Bladder</text><path d="M490,234 L440,242" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="500" y="292">Vagina</text><path d="M498,298 L432,330" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="500" y="336">Clitoris</text><path d="M498,332 L474,336" stroke="#7c83ff" strokeWidth="1.5" />
        <text x="548" y="404">Penis</text>
        <g>
          <circle cx="445" cy="348" r="13" fill="#f59e0b" /><text x="445" y="354" textAnchor="middle" fontSize="15" fill="#141c30">4</text>
          <circle cx="464" cy="312" r="13" fill="#f59e0b" /><text x="464" y="318" textAnchor="middle" fontSize="15" fill="#141c30">5</text>
          <circle cx="430" cy="174" r="13" fill="#f59e0b" /><text x="430" y="180" textAnchor="middle" fontSize="15" fill="#141c30">7</text>
        </g>
        <path d="M574,372 L522,408" stroke="#f59e0b" strokeWidth="4" markerEnd="url(#sexed-arrow)" className="sexed-arrow-anim" />
        <text x="528" y="364" fill="#fbbf24">movement</text>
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
          <p className="sexed-bn">{STEPS[step].bn}</p>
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

      <section className="sexed-card">
        <h3>Words made simple · শব্দগুলো সহজ করে</h3>
        <ul>
          <li><b>Penis</b> পুরুষাঙ্গ: male organ, urine and semen pass through it.</li>
          <li><b>Vagina</b> যোনি: elastic canal where the penis enters and a baby is born.</li>
          <li><b>Clitoris</b> ভগাঙ্কুর: small, very sensitive organ above the vagina, main source of female pleasure.</li>
          <li><b>Uterus</b> জরায়ু: where a baby grows. Nothing enters it during sex.</li>
          <li><b>Cervix</b> জরায়ুমুখ: closed door between vagina and uterus, sperm pass through its mucus.</li>
          <li><b>Ovary and egg</b> ডিম্বাশয় ও ডিম্বাণু: egg released about once a month.</li>
          <li><b>Sperm</b> শুক্রাণু: male cells in semen that swim to the egg.</li>
          <li><b>Orgasm</b> চরম আনন্দ: peak pleasure with rhythmic muscle contractions.</li>
          <li><b>Condom</b> কনডম: thin cover on the penis preventing pregnancy and infections.</li>
        </ul>
      </section>

      <p className="anatomy-disclaimer">
        Educational information for adults, not medical advice. Laws on age of consent differ by country; this section assumes consenting adults.
        For personal contraception, pain, fertility or STI concerns, see a clinician or sexual health clinic.
      </p>
    </div>
  );
}
