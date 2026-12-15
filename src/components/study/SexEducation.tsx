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
        <figure className="sexed-plate">
          <img
            src="https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Human_sexual_intercourse_%28drawing%29.png/960px-Human_sexual_intercourse_%28drawing%29.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail&_=20211007124119"
            alt="Medical cross-section drawing of intercourse with numbered parts"
            loading="lazy"
          />
          <figcaption>
            Cross-section during intercourse: uterus, vagina and clitoris, and penis, prostate and testicles in one plate. The numbers are explained in the list below.
            <span className="sexed-en"> Drawing by Robert L. Dickinson, via Wikimedia Commons.</span>
          </figcaption>
        </figure>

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
