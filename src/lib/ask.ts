import { supabase } from './supabase';
import { uid } from './utils';

export type AskType = 'list' | 'text' | 'short' | 'scale' | 'choice' | 'multi';
export type AskQuestion = {
  id: string;
  type: AskType;
  title: string;
  emoji?: string;
  /** list: how many lines (e.g. 5 good things). */
  count?: number;
  /** choice / multi */
  options?: string[];
  /** scale: labels for the two ends (1 and 10). */
  low?: string;
  high?: string;
  required?: boolean;
};
export type NameMode = 'optional' | 'required' | 'anonymous';
export type AskForm = { id: string; owner_id?: string; title: string; intro: string; owner_name: string; questions: AskQuestion[]; name_mode: NameMode; is_open: boolean; created_at?: string; updated_at?: string };
export type PublicAskForm = Pick<AskForm, 'id' | 'title' | 'intro' | 'owner_name' | 'questions' | 'name_mode'>;
/** list → string[], text/short → string, scale → number, choice → string, multi → string[] */
export type AskAnswer = string | number | string[];
export type AskResponse = { id: string; form_id: string; responder_name: string; relation: string; answers: Record<string, AskAnswer>; created_at: string };

export const TYPE_LABELS: Record<AskType, string> = {
  list: 'Numbered list', text: 'Free writing', short: 'Short answer', scale: 'Scale 1–10', choice: 'One choice', multi: 'Pick several',
};

/** Long answers are welcome: free writing up to 20,000 characters, list lines up to 1,000. */
export const LIMITS = { text: 20000, short: 1000, line: 1000 };

export const STORY_CAPTIONS: { text: string; emoji: string }[] = [
  { text: 'What do you think about me?', emoji: '\uD83D\uDCAC' },
  { text: 'Tell me 5 good things about me', emoji: '\uD83C\uDF1F' },
  { text: 'What are my worst habits?', emoji: '\uD83D\uDE05' },
  { text: 'Describe me in 3 words', emoji: '\u270D\uFE0F' },
  { text: 'Be brutally honest about me', emoji: '\uD83D\uDD25' },
  { text: 'How do you really see me?', emoji: '\uD83E\uDE9E' },
  { text: 'Say anything \u2014 anonymously', emoji: '\uD83E\uDD2B' },
  { text: 'What should I change about myself?', emoji: '\uD83D\uDD04' },
];

export const RELATIONS = ['Friend', 'Close friend', 'Family', 'Partner', 'Classmate', 'Colleague', 'Teacher', 'Just met'];

type Bank = { group: string; items: Omit<AskQuestion, 'id'>[] };
/** Ready-made questions. Several are classic self-awareness prompts (Johari window, 360° feedback). */
export const QUESTION_BANK: Bank[] = [
  { group: 'About me', items: [
    { type: 'list', count: 5, emoji: '🌟', title: '5 good things about me', required: true },
    { type: 'list', count: 5, emoji: '🛠️', title: '5 things I could improve' },
    { type: 'list', count: 3, emoji: '🔤', title: 'Describe me in 3 words' },
    { type: 'text', emoji: '👀', title: 'What was your first impression of me?' },
    { type: 'text', emoji: '💛', title: 'What do you appreciate most about me?' },
    { type: 'short', emoji: '💪', title: 'My biggest strength is…' },
    { type: 'text', emoji: '🪞', title: 'Something about me that I might not see in myself' },
    { type: 'text', emoji: '🔁', title: 'What should I do more of — and less of?' },
  ] },
  { group: 'Personality', items: [
    { type: 'scale', emoji: '🔋', title: 'Am I more introverted or extroverted?', low: 'Introvert', high: 'Extrovert' },
    { type: 'scale', emoji: '🧘', title: 'How calm am I under pressure?', low: 'Very tense', high: 'Very calm' },
    { type: 'scale', emoji: '👂', title: 'How good a listener am I?', low: 'Poor', high: 'Excellent' },
    { type: 'scale', emoji: '🤝', title: 'How reliable am I?', low: 'Not at all', high: 'Completely' },
    { type: 'scale', emoji: '😂', title: 'How funny am I?', low: 'Serious', high: 'Hilarious' },
    { type: 'scale', emoji: '🧭', title: 'Do I plan things or go with the flow?', low: 'Spontaneous', high: 'Planner' },
    { type: 'choice', emoji: '🌩️', title: 'When I am stressed, I usually…', options: ['Go quiet and withdraw', 'Get extra busy', 'Talk it out', 'Get irritable', 'Stay calm and focused', 'Joke about it'] },
    { type: 'choice', emoji: '👥', title: 'What role do I play in a group?', options: ['Leader', 'Planner', 'Motivator', 'Peacemaker', 'Idea person', 'Quiet supporter', 'Entertainer'] },
    { type: 'multi', emoji: '✨', title: 'How do I make people feel?', options: ['Heard', 'Inspired', 'Comfortable', 'Safe', 'Energized', 'Challenged', 'Calm', 'Stressed', 'Confused'] },
    { type: 'choice', emoji: '💌', title: 'How do I show I care?', options: ['Kind words', 'Spending time', 'Helping out', 'Gifts', 'Hugs & closeness'] },
    { type: 'choice', emoji: '🐾', title: 'If I were an animal, I would be…', options: ['🦁 Lion', '🦉 Owl', '🐬 Dolphin', '🐢 Turtle', '🦊 Fox', '🐶 Dog', '🐱 Cat', '🦅 Eagle'] },
    { type: 'choice', emoji: '🙂', title: 'Which emoji fits me best?', options: ['😊', '😎', '🤓', '🔥', '🌸', '🧠', '😴', '🤪', '🦋', '⚡'] },
  ] },
  { group: 'Honest & deep', items: [
    { type: 'text', emoji: '🗝️', title: 'Something you have never told me' },
    { type: 'text', emoji: '🧩', title: 'A habit of mine that bothers people' },
    { type: 'text', emoji: '🎯', title: 'What do you think I should focus on this year?' },
    { type: 'text', emoji: '🧭', title: 'One piece of advice for me' },
    { type: 'text', emoji: '📖', title: 'A memory with me you still remember' },
    { type: 'scale', emoji: '🫂', title: 'How close do you feel to me?', low: 'Not close', high: 'Very close' },
    { type: 'choice', emoji: '⏳', title: 'How long have you known me?', options: ['Less than a year', '1–3 years', '3–10 years', 'More than 10 years'] },
  ] },
];

export type AskTemplate = { id: string; name: string; emoji: string; blurb: string; title: string; intro: string; picks: string[] };
export const TEMPLATES: AskTemplate[] = [
  { id: 'honest', name: 'Honest feedback', emoji: '🪞', blurb: 'Good things, things to improve, 3 words, advice', title: 'What do you think about me?', intro: 'Be honest. Skip anything you like.', picks: ['5 good things about me', '5 things I could improve', 'Describe me in 3 words', 'One piece of advice for me'] },
  { id: 'personality', name: 'Personality mirror', emoji: '🧠', blurb: 'How I come across: scales and choices', title: 'What do you think about me?', intro: 'Quick taps. No long writing needed.', picks: ['Am I more introverted or extroverted?', 'How calm am I under pressure?', 'How good a listener am I?', 'How reliable am I?', 'When I am stressed, I usually…', 'What role do I play in a group?', 'How do I make people feel?', 'If I were an animal, I would be…', 'Which emoji fits me best?'] },
  { id: 'full', name: 'Full 360°', emoji: '🌐', blurb: 'Everything: strengths, blind spots, personality', title: 'What do you think about me?', intro: 'Be honest. Skip anything you like.', picks: ['5 good things about me', '5 things I could improve', 'Describe me in 3 words', 'What was your first impression of me?', 'Something about me that I might not see in myself', 'Am I more introverted or extroverted?', 'How calm am I under pressure?', 'What role do I play in a group?', 'How do I make people feel?', 'What should I do more of — and less of?', 'One piece of advice for me'] },
  { id: 'blank', name: 'Start blank', emoji: '✏️', blurb: 'Pick your own questions', title: 'What do you think about me?', intro: '', picks: [] },
];

export const allBankQuestions = () => QUESTION_BANK.flatMap((group) => group.items);
export const fromBank = (title: string): AskQuestion | null => { const found = allBankQuestions().find((item) => item.title === title); return found ? { ...found, id: uid() } : null; };
export const templateQuestions = (template: AskTemplate) => template.picks.map(fromBank).filter(Boolean) as AskQuestion[];

export function shareLink(formId: string) {
  const base = `${window.location.origin}${window.location.pathname.replace(/index\.html$/, '')}`;
  return `${base}#/ask/${formId}`;
}

/** Strip empty answers and trim text before sending. */
export function cleanAnswers(questions: AskQuestion[], raw: Record<string, AskAnswer | undefined>) {
  const out: Record<string, AskAnswer> = {};
  for (const question of questions) {
    const value = raw[question.id];
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) { const list = value.map((item) => String(item).trim().slice(0, 1000)).filter(Boolean); if (list.length) out[question.id] = list; }
    else if (typeof value === 'number') out[question.id] = Math.max(1, Math.min(10, Math.round(value)));
    else { const text = String(value).trim().slice(0, question.type === 'short' ? 1000 : 20000); if (text) out[question.id] = text; }
  }
  return out;
}

const need = () => { if (!supabase) throw new Error('Cloud sync is not set up, so sharing links is not available.'); return supabase; };
const friendly = (error: { message?: string; code?: string } | null) => {
  const message = error?.message ?? 'Something went wrong.';
  if (/ask_forms|ask_get_form|ask_submit_response|ask_response_counts/.test(message) && /does not exist|not find|schema cache/i.test(message)) return 'This feature needs a one-time database update (supabase/migrations/2026120301_ask_about_me.sql).';
  return message;
};

export async function listForms(): Promise<AskForm[]> {
  const { data, error } = await need().from('ask_forms').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(friendly(error));
  return (data ?? []) as AskForm[];
}
export async function responseCounts(): Promise<Record<string, { total: number; latest: string | null }>> {
  const { data, error } = await need().rpc('ask_response_counts');
  if (error) throw new Error(friendly(error));
  const out: Record<string, { total: number; latest: string | null }> = {};
  for (const row of (data ?? []) as { form_id: string; total: number; latest: string | null }[]) out[row.form_id] = { total: Number(row.total), latest: row.latest };
  return out;
}
export async function saveForm(form: Omit<AskForm, 'id'> & { id?: string }): Promise<AskForm> {
  const payload = { title: form.title.trim().slice(0, 120) || 'What do you think about me?', intro: form.intro.slice(0, 1000), owner_name: form.owner_name.slice(0, 80), questions: form.questions, name_mode: form.name_mode, is_open: form.is_open, updated_at: new Date().toISOString() };
  const query = form.id ? need().from('ask_forms').update(payload).eq('id', form.id) : need().from('ask_forms').insert(payload);
  const { data, error } = await query.select('*').single();
  if (error) throw new Error(friendly(error));
  return data as AskForm;
}
export async function deleteForm(id: string) { const { error } = await need().from('ask_forms').delete().eq('id', id); if (error) throw new Error(friendly(error)); }
export async function listResponses(formId: string): Promise<AskResponse[]> {
  const { data, error } = await need().from('ask_responses').select('*').eq('form_id', formId).order('created_at', { ascending: false }).limit(500);
  if (error) throw new Error(friendly(error));
  return (data ?? []) as AskResponse[];
}
export async function deleteResponse(id: string) { const { error } = await need().from('ask_responses').delete().eq('id', id); if (error) throw new Error(friendly(error)); }
export async function getPublicForm(id: string): Promise<PublicAskForm | null> {
  const { data, error } = await need().rpc('ask_get_form', { p_id: id });
  if (error) throw new Error(friendly(error));
  const row = (Array.isArray(data) ? data[0] : data) as PublicAskForm | undefined;
  return row ?? null;
}
export async function submitResponse(formId: string, name: string, relation: string, answers: Record<string, AskAnswer>) {
  const { error } = await need().rpc('ask_submit_response', { p_form: formId, p_name: name, p_relation: relation, p_answers: answers });
  if (error) throw new Error(friendly(error));
}
