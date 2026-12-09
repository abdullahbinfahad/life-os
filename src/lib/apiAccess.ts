// Personal API access for AI assistants / agents. Users mint tokens here; an
// agent then calls the `agent_api` Postgres function (via Supabase RPC) with a
// token to read a slice of the owner's Life OS. Tokens are stored only as
// SHA-256 hashes — the plaintext is shown once and never persisted.
import { supabase } from './supabase';

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '';
export const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';
export const AGENT_API_URL = `${SUPABASE_URL}/rest/v1/rpc/agent_api`;

export interface ApiToken {
  id: string;
  name: string;
  created_at: string;
  last_used_at: string | null;
  revoked: boolean;
}

export const API_SCOPES: Array<{ id: string; desc: string }> = [
  { id: 'today', desc: "Overdue, due-today and due-soon items, plus today's plan" },
  { id: 'reminders', desc: 'Same as today' },
  { id: 'goals', desc: 'All goals with status and target dates' },
  { id: 'habits', desc: 'All habits and their logs' },
  { id: 'projects', desc: 'All projects and their tasks' },
  { id: 'contacts', desc: 'All contacts' },
  { id: 'items', desc: 'Life Library items' },
  { id: 'planner', desc: 'Planner entries' },
  { id: 'summary', desc: 'Counts of everything' },
  { id: 'all', desc: 'Full snapshot (items, goals, projects, habits, contacts, planner)' },
];

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return 'lios_' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Create a token. Returns the plaintext once — it cannot be retrieved later. */
export async function createApiToken(name: string): Promise<{ token: string } | { error: string }> {
  if (!supabase) return { error: 'Cloud sync is not enabled.' };
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes.user?.id;
  if (!uid) return { error: 'Please sign in first.' };
  const token = randomToken();
  const token_hash = await sha256Hex(token);
  const { error } = await supabase.from('api_tokens').insert({ user_id: uid, name: name.trim() || 'AI access', token_hash });
  if (error) return { error: error.message };
  return { token };
}

export async function listApiTokens(): Promise<ApiToken[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('api_tokens')
    .select('id,name,created_at,last_used_at,revoked')
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data ?? []) as ApiToken[];
}

export async function revokeApiToken(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('api_tokens').delete().eq('id', id);
  return !error;
}

/** A curl example for the docs, with the token filled in (or a placeholder). */
export function curlExample(token = 'YOUR_TOKEN', scope = 'today'): string {
  return [
    `curl -X POST "${AGENT_API_URL}" \\`,
    `  -H "apikey: ${SUPABASE_ANON_KEY}" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '{"p_token":"${token}","p_scope":"${scope}"}'`,
  ].join('\n');
}

/** Plain-English instructions to paste into an AI assistant so it can use the API. */
export function agentInstructions(token = 'YOUR_TOKEN'): string {
  return [
    'You can read and change my Life OS tasks and reminders through a simple HTTP API.',
    '',
    `Endpoint (HTTP POST): ${AGENT_API_URL}`,
    'Headers:',
    `  apikey: ${SUPABASE_ANON_KEY}`,
    '  Content-Type: application/json',
    'JSON body: {"p_token":"' + token + '","p_scope":"<scope>"}',
    '',
    'Scopes: today (overdue/due-today/due-soon + today’s plan), goals, habits,',
    'projects, contacts, items, planner, summary, all.',
    '',
    'Writes: add "p_action":"add" with "p_collection" (items, goals, projects,',
    'habits, contacts, planner) and "p_item" (an object with a title) to add',
    'something; "remove" with "p_id" to delete it; "update" with "p_id" and',
    '"p_item" to change it; "complete" with "p_id" to mark it done. For a task',
    'inside a project, use "add_task" / "remove_task" with "p_id" as the project id.',
    '',
    'Example: to see what I need to do, POST with "p_scope":"today" and tell me my',
    'overdue and due-today items. Treat the token as a secret.',
  ].join('\n');
}
