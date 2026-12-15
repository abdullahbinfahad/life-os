import { useEffect, useState } from 'react';
import './SexEducation.css';

/**
 * ঘনিষ্ঠতা ও ব্যক্তিগত স্বাস্থ্য (Intimacy and Personal Health)
 * Bangla-first education for adults with published medical plates.
 * Plates: Dickinson cross-section drawing and Gray's Anatomy plate 1139,
 * both via Wikimedia Commons (public domain / free licence, credited below).
 */

const STEPS = [
  {
    bnTitle: '১. সম্মতি ও কথা বলা',
    enTitle: 'Consent and communication',
    bn: 'দুজন প্রাপ্তবয়স্ক মানুষ স্পষ্টভাবে রাজি হলেই শুরু হবে। যেকোনো সময় যেকেউ থামতে বললে থামতে হবে। আগে থেকে ঠিক করুন: কনডম ব্যবহার হবে কি না, গর্ভধারণ এড়াতে হবে কি না, কার কী পছন্দ বা অপছন্দ। মদ বা চাপের কারণে সত্যিকারের সম্মতি না থাকলে এগোনো যাবে না।',
    en: 'Both adults freely agree and can stop at any time. Decide contraception and boundaries first.',
  },
  {
    bnTitle: '২. উত্তেজনা',
    enTitle: 'Arousal',
    bn: 'চুমু, স্পর্শ আর আদরে শরীর উত্তেজিত হয়। যৌনাঙ্গে রক্তপ্রবাহ অনেক বেড়ে যায়। পুরুষাঙ্গ শক্ত ও খাড়া হয়। নারীর ভগাঙ্কুর (clitoris) ও যোনির মুখ ফুলে ওঠে। হৃদস্পন্দন ও শ্বাস দ্রুত হয়। এই ধাপে তাড়াহুড়া করলে পরের ধাপে ব্যথা হতে পারে।',
    en: 'Blood flow to the genitals rises: erection in the man, swelling of clitoris and vulva in the woman.',
  },
  {
    bnTitle: '৩. পিচ্ছিল হওয়া',
    enTitle: 'Lubrication',
    bn: 'উত্তেজিত হলে যোনি নিজে থেকে পিচ্ছিল তরল তৈরি করে এবং ভেতরের অংশ প্রসারিত হয়, জরায়ু একটু উপরে উঠে যায়। এতে মিলন আরামদায়ক হয়। পিচ্ছিল কম হলে পানি-ভিত্তিক লুব্রিকেন্ট ব্যবহার করুন। কনডমের সঙ্গে তেল-ভিত্তিক লুব্রিকেন্ট ব্যবহার করা যাবে না, কনডম ফেটে যেতে পারে।',
    en: 'The vagina lubricates and expands. Add water-based lubricant if needed; never oil with latex condoms.',
  },
  {
    bnTitle: '৪. প্রবেশ: কোনটা কোথায় যায়',
    enTitle: 'Penetration: what goes where',
    bn: 'শক্ত পুরুষাঙ্গ ধীরে ধীরে যোনির ভেতরে ঢোকে। যোনি স্থিতিস্থাপক, তাই এটি পুরুষাঙ্গের আকার অনুযায়ী প্রসারিত হয়। পুরুষাঙ্গ জরায়ুর ভেতরে যায় না, কারণ জরায়ুমুখ (cervix) সেই পথ বন্ধ রাখে। মূত্রনালী আলাদা ছিদ্র, সেখানে কিছু ঢোকানো হয় না। ব্যথা হলে থামুন, লুব্রিকেন্ট বাড়ান, কোণ বদলান, অথবা পুরোপুরি থামুন।',
    en: 'The erect penis enters the vagina slowly. It never enters the uterus; the cervix blocks that opening. Pain means stop.',
  },
  {
    bnTitle: '৫. নড়াচড়া ও আনন্দ',
    enTitle: 'Movement and stimulation',
    bn: 'ছন্দময় নড়াচড়ায় ঘর্ষণ ও চাপ তৈরি হয়, এখান থেকে আনন্দ আসে। বেশিরভাগ নারীর চরম আনন্দের জন্য ভগাঙ্কুরে সরাসরি স্পর্শ দরকার, হাত, শরীরের সংস্পর্শ বা ভাইব্রেটর দিয়ে। গতি, গভীরতা আর কোণ সঙ্গীর প্রতিক্রিয়া দেখে ঠিক করুন, জোর করে নয়।',
    en: 'Rhythmic movement creates friction. Most women also need direct clitoral stimulation to orgasm.',
  },
  {
    bnTitle: '৬. চরম আনন্দ',
    enTitle: 'Orgasm',
    bn: 'চরম আনন্দের মুহূর্তে পেলভিক পেশি প্রতি ০.৮ সেকেন্ডে ছন্দে সংকুচিত হয় এবং শরীরে অক্সিটোসিন হরমোন ছড়িয়ে পড়ে। পুরুষের ক্ষেত্রে এটি সাধারণত বীর্যপাতের সঙ্গে হয়। নারীর ক্ষেত্রে একবার বা কয়েকবার হতে পারে। গর্ভধারণের জন্য নারীর চরম আনন্দ জরুরি নয়।',
    en: 'Rhythmic pelvic contractions about every 0.8 seconds, with oxytocin release.',
  },
  {
    bnTitle: '৭. বীর্যপাত ও শুক্রাণুর যাত্রা',
    enTitle: 'Ejaculation and the sperm journey',
    bn: 'বীর্য যোনির ভেতরে জরায়ুমুখের কাছে পড়ে। কোটি কোটি শুক্রাণু জরায়ুমুখের শ্লেষ্মা পেরিয়ে জরায়ু হয়ে ফ্যালোপিয়ান নালীতে সাঁতার কাটে। ডিম্বাণু বের হওয়ার এক দিনের মধ্যে থাকলে একটি শুক্রাণু তাকে নিষিক্ত করতে পারে। শুক্রাণু ৫ দিন পর্যন্ত বাঁচতে পারে, তাই ডিম্বাণু বের হওয়ার আগের মিলনেও গর্ভধারণ হতে পারে।',
    en: 'Sperm swim through cervix and uterus to the tubes. They survive up to 5 days.',
  },
  {
    bnTitle: '৮. পরে যত্ন ও নিরাপত্তা',
    enTitle: 'Aftercare and safety',
    bn: 'কনডমের গোড়া ধরে পুরুষাঙ্গ বের করুন, কনডম বেঁধে ময়লার ঝুড়িতে ফেলুন। হাত ও যৌনাঙ্গ পানি দিয়ে ধুয়ে নিন, প্রস্রাব করুন, এতে মূত্রনালীর সংক্রমণের ঝুঁকি কমে। বিশ্রাম নিন, সঙ্গীর সঙ্গে কথা বলুন। কনডম ফেটে গেলে বা জন্মনিয়ন্ত্রণ বাদ পড়লে যত তাড়াতাড়ি সম্ভব জরুরি জন্মনিয়ন্ত্রণ ও পরীক্ষা দরকার।',
    en: 'Hold the condom while withdrawing, wash, urinate, rest and talk. Emergency contraception works best immediately.',
  },
];

const LEGEND: Array<[number, string, string]> = [
  [1, 'ভগাঙ্কুরের মাথা', 'glans of clitoris'],
  [2, 'ভগাঙ্কুরের দেহ', 'body of clitoris'],
  [3, 'প্যারা-ইউরেথ্রাল গ্রন্থি', 'paraurethral glands'],
  [4, 'জরায়ু', 'uterus'],
  [5, 'ফ্যালোপিয়ান নালী', 'uterine tubes'],
  [6, 'ডিম্বাশয়', 'ovary'],
  [7, 'যোনি', 'vagina'],
  [8, 'যোনির ঠোঁট', 'labia'],
  [9, 'সেমিনাল ভেসিকল', 'seminal vesicles'],
  [10, 'শুক্রনালীর প্রসারিত অংশ', 'ampulla of ductus deferens'],
  [11, 'বীর্যবাহী নালী', 'ejaculatory duct'],
  [12, 'প্রোস্টেট গ্রন্থি', 'prostate'],
  [13, 'পুরুষাঙ্গের গোড়া', 'bulb of penis'],
  [14, 'মূত্রনালী', 'urethra'],
  [15, 'এপিডিডাইমিস', 'epididymis'],
  [16, 'অণ্ডকোষের ভেতরের গ্রন্থি', 'testicle'],
  [17, 'অণ্ডথলি', 'scrotum'],
  [18, 'পুরুষাঙ্গের দেহ', 'body of penis'],
  [19, 'পুরুষাঙ্গের মাথা', 'glans of penis'],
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
          <h2>ঘনিষ্ঠতা ও ব্যক্তিগত স্বাস্থ্য</h2>
          <p>প্রাপ্তবয়স্কদের জন্য। দুজন মানুষের মিলনে আসলে কী হয়, কোনটা কোথায় যায়, কীভাবে নিরাপদে করতে হয়, ধাপে ধাপে সহজ বাংলায়। ছবিগুলো প্রকাশিত চিকিৎসা-চিত্র, কার্টুন নয়। <span className="sexed-en">Intimacy and Personal Health, explained step by step.</span></p>
        </div>
      </div>

      <div className="sexed-stage">
        <figure className="sexed-plate">
          <img
            src="https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Human_sexual_intercourse_%28drawing%29.png/960px-Human_sexual_intercourse_%28drawing%29.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail&_=20211007124119"
            alt="মিলনের পার্শ্ব-ছেদ চিকিৎসা-চিত্র, নম্বর দেওয়া অংশসহ"
            loading="lazy"
          />
          <figcaption>
            মিলনের পার্শ্ব-ছেদ: নারীর জরায়ু, যোনি ও ভগাঙ্কুর এবং পুরুষের পুরুষাঙ্গ, প্রোস্টেট ও অণ্ডকোষ একই ছবিতে। নম্বরগুলোর অর্থ নিচের তালিকায়।
            <span className="sexed-en"> Cross-section during intercourse. Drawing by Robert L. Dickinson, via Wikimedia Commons.</span>
          </figcaption>
        </figure>

        <div className="sexed-panel" aria-live="polite">
          <h3>{STEPS[step].bnTitle}</h3>
          <p className="sexed-en-title">{STEPS[step].enTitle}</p>
          <p>{STEPS[step].bn}</p>
          <p className="sexed-en">{STEPS[step].en}</p>
          <div className="sexed-controls">
            <button onClick={() => setPlaying((p) => !p)}>{playing ? 'থামান' : 'চালান'}</button>
            <button onClick={() => { setPlaying(false); setStep((s) => (s + STEPS.length - 1) % STEPS.length); }}>আগের ধাপ</button>
            <button onClick={() => { setPlaying(false); setStep((s) => (s + 1) % STEPS.length); }}>পরের ধাপ</button>
          </div>
          <div className="sexed-dots" role="tablist" aria-label="ধাপসমূহ">
            {STEPS.map((s, i) => (
              <button key={s.bnTitle} className={i === step ? 'active' : ''} aria-label={s.bnTitle}
                onClick={() => { setPlaying(false); setStep(i); }} />
            ))}
          </div>
        </div>
      </div>

      <section className="sexed-card">
        <h3>ছবির নম্বরগুলোর অর্থ</h3>
        <div className="sexed-legend">
          {LEGEND.map(([n, bn, en]) => (
            <div key={n} className="sexed-legend-item">
              <span className="sexed-num">{n}</span>
              <span><b>{bn}</b> <span className="sexed-en">{en}</span></span>
            </div>
          ))}
        </div>
      </section>

      <div className="sexed-stage">
        <figure className="sexed-plate">
          <img
            src="https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Gray1139.png/573px-Gray1139.png"
            alt="নারীর পেলভিসের মধ্য-পার্শ্ব ছেদ, Gray's Anatomy প্লেট ১১৩৯"
            loading="lazy"
          />
          <figcaption>
            নারীর পেলভিসের ছেদ: সামনে মূত্রথলি, মাঝখানে জরায়ু ও যোনি, পেছনে মলনালী।
            <span className="sexed-en"> Gray's Anatomy plate 1139, public domain, via Wikimedia Commons.</span>
          </figcaption>
        </figure>
        <section className="sexed-card">
          <h3>কোনটা কোথায় যায়</h3>
          <ul>
            <li><b>পুরুষাঙ্গ যোনিতে:</b> সাধারণ মিলন। গর্ভধারণ হতে পারে। কনডম গর্ভধারণ ও যৌনরোগ দুটোই আটকায়।</li>
            <li><b>মুখ দিয়ে:</b> গর্ভধারণের ঝুঁকি নেই, কিন্তু হারপিস, গনোরিয়া, সিফিলিস ও HPV ছড়াতে পারে।</li>
            <li><b>পুরুষাঙ্গ মলদ্বারে:</b> মলদ্বার নিজে পিচ্ছিল হয় না, তাই প্রচুর লুব্রিকেন্ট, কনডম এবং খুব ধীরে শুরু করা জরুরি। মলদ্বারের পর কনডম না বদলে যোনিতে যাওয়া যাবে না, সংক্রমণ হবে।</li>
            <li><b>হাত ও আঙুল:</b> ভগাঙ্কুর, যোনি বা পুরুষাঙ্গে স্পর্শ। পরিষ্কার হাত, ছোট নখ, লুব্রিকেন্ট সাহায্য করে। সবচেয়ে কম ঝুঁকির উপায়।</li>
            <li><b>কখনো নয়:</b> মূত্রনালীতে কিছু ঢোকানো, এবং ব্যথা, রক্তপাত বা সঙ্গী থামতে বললে চালিয়ে যাওয়া।</li>
          </ul>
        </section>
      </div>

      <section className="sexed-card">
        <h3>বাস্তবে কীভাবে করতে হয়</h3>
        <ol>
          <li>স্পষ্টভাবে রাজি হোন, জন্মনিয়ন্ত্রণ আগে ঠিক করুন। যৌনাঙ্গের সংস্পর্শের আগেই শক্ত পুরুষাঙ্গে কনডম পরুন: মাথা চেপে ধরে পুরোটা গড়িয়ে নামান, বাইরে পানি-ভিত্তিক লুব্রিকেন্ট দিন।</li>
          <li>উত্তেজনা ও পিচ্ছিল হওয়ার জন্য সময় দিন। তাড়াহুড়া করে প্রবেশই ব্যথার প্রধান কারণ।</li>
          <li>অল্প গভীরতা ও ধীর গতি দিয়ে শুরু করুন। যিনি গ্রহণ করছেন তিনি গভীরতা নিয়ন্ত্রণ করলে, যেমন উপরে থাকলে, নতুনদের জন্য আরামদায়ক হয়।</li>
          <li>সাধারণ ভঙ্গি: মুখোমুখি পুরুষ উপরে, নারী উপরে (গভীরতা ও ভগাঙ্কুরের সংস্পর্শ তার নিয়ন্ত্রণে), পাশাপাশি শুয়ে (কোমল ও অগভীর), পেছন থেকে (গভীরতর, তাই আরও ধীরে)। ভঙ্গির চেয়ে আরাম ও কথা বলা বেশি জরুরি।</li>
          <li>বারবার খোঁজ নিন। শব্দ ও নড়াচড়া প্রতিক্রিয়া; চুপ করে যাওয়া বা শরীর শক্ত হয়ে যাওয়া অস্বস্তির লক্ষণ হতে পারে। জিজ্ঞেস করুন।</li>
          <li>বীর্যপাতের পর শক্ত থাকা অবস্থায় কনডম ধরে বের করুন। তারপর পানি, প্রস্রাব, বিশ্রাম ও কথা।</li>
        </ol>
      </section>

      <section className="sexed-card">
        <h3>গর্ভধারণ, জন্মনিয়ন্ত্রণ ও যৌনরোগ</h3>
        <ul>
          <li>সবচেয়ে কার্যকর: ইমপ্লান্ট ও IUD, ৯৯%-এর বেশি। বড়ি, প্যাচ ও রিং সাধারণ ব্যবহারে প্রায় ৯৩%। কনডম প্রায় ৮৭%, এবং একমাত্র উপায় যা যৌনরোগও আটকায়।</li>
          <li>বীর্যপাতের আগে বের করে নেওয়া ও পিরিয়ড-ট্র্যাকিং অ্যাপ সবচেয়ে কম কার্যকর। বীর্যপাতের আগের তরলেও শুক্রাণু থাকতে পারে।</li>
          <li>জরুরি জন্মনিয়ন্ত্রণ যত তাড়াতাড়ি নেওয়া যায় তত ভালো, ধরন অনুযায়ী ৩ থেকে ৫ দিন পর্যন্ত। কপার IUD সবচেয়ে কার্যকর জরুরি উপায়।</li>
          <li>অনেক যৌনরোগের কোনো লক্ষণ থাকে না। নতুন সঙ্গীর সঙ্গে পরীক্ষা করুন, HPV ও হেপাটাইটিস B-এর টিকা নিন, দুজনের পরীক্ষা ও একনিষ্ঠতার সিদ্ধান্ত না হওয়া পর্যন্ত কনডম ব্যবহার করুন।</li>
          <li>ব্যথা, মিলনের পর রক্তপাত, অস্বাভাবিক স্রাব, ঘা বা প্রস্রাবে জ্বালা হলে লজ্জা না পেয়ে ক্লিনিকে যান।</li>
        </ul>
      </section>

      <section className="sexed-card">
        <h3>শব্দগুলো সহজ করে</h3>
        <ul>
          <li><b>পুরুষাঙ্গ</b> (penis): পুরুষের অঙ্গ, প্রস্রাব ও বীর্য এর ভেতর দিয়ে বের হয়।</li>
          <li><b>যোনি</b> (vagina): স্থিতিস্থাপক নালী, পুরুষাঙ্গ এখানে ঢোকে এবং সন্তান এখান দিয়ে জন্মায়।</li>
          <li><b>ভগাঙ্কুর</b> (clitoris): যোনির উপরে ছোট, অত্যন্ত সংবেদনশীল অঙ্গ, নারীর আনন্দের প্রধান উৎস।</li>
          <li><b>জরায়ু</b> (uterus): যেখানে সন্তান বড় হয়। মিলনের সময় এখানে কিছু ঢোকে না।</li>
          <li><b>জরায়ুমুখ</b> (cervix): যোনি ও জরায়ুর মাঝের বন্ধ দরজা, শুক্রাণু এর শ্লেষ্মা পেরিয়ে যায়।</li>
          <li><b>ডিম্বাশয় ও ডিম্বাণু</b> (ovary and egg): প্রায় মাসে একবার ডিম্বাণু বের হয়।</li>
          <li><b>শুক্রাণু</b> (sperm): বীর্যের ভেতরের পুরুষ কোষ, ডিম্বাণুর দিকে সাঁতার কাটে।</li>
          <li><b>চরম আনন্দ</b> (orgasm): ছন্দময় পেশি-সংকোচনসহ আনন্দের চূড়া।</li>
          <li><b>কনডম</b> (condom): পুরুষাঙ্গের পাতলা আবরণ, গর্ভধারণ ও সংক্রমণ আটকায়।</li>
        </ul>
      </section>

      <p className="anatomy-disclaimer">
        এটি প্রাপ্তবয়স্কদের জন্য শিক্ষামূলক তথ্য, চিকিৎসা পরামর্শ নয়। সম্মতির বয়সের আইন দেশভেদে আলাদা; এখানে সম্মত প্রাপ্তবয়স্কদের কথা ধরা হয়েছে।
        নিজের জন্মনিয়ন্ত্রণ, ব্যথা, সন্তান ধারণ বা যৌনরোগ নিয়ে প্রশ্ন থাকলে চিকিৎসক বা যৌনস্বাস্থ্য ক্লিনিকে যান।
      </p>
    </div>
  );
}
