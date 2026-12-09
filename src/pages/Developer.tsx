import { useEffect, useState } from 'react';
import { Bot, Check, Copy, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { cloudEnabled } from '../lib/supabase';
import {
  AGENT_API_URL, API_SCOPES, SUPABASE_ANON_KEY,
  agentInstructions, createApiToken, curlExample, listApiTokens, revokeApiToken, type ApiToken,
} from '../lib/apiAccess';

function Copyable({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* clipboard blocked */ } }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
    >
      {done ? <Check size={13} /> : <Copy size={13} />}{done ? 'Copied' : label}
    </button>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-2 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-[12.5px] leading-relaxed text-slate-800 dark:border-white/10 dark:bg-black/40 dark:text-slate-200">
      <code>{children}</code>
    </pre>
  );
}

export default function Developer() {
  const [tokens, setTokens] = useState<ApiToken[]>([]);
  const [name, setName] = useState('My AI assistant');
  const [fresh, setFresh] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const refresh = () => { void listApiTokens().then(setTokens); };
  useEffect(() => { refresh(); }, []);

  const create = async () => {
    setBusy(true); setErr(null);
    const result = await createApiToken(name);
    setBusy(false);
    if ('error' in result) { setErr(result.error); return; }
    setFresh(result.token);
    refresh();
  };

  const revoke = async (id: string) => { await revokeApiToken(id); refresh(); };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <header className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg">
          <Bot size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">AI &amp; API access</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Give your personal AI assistant or agent secure access to your Life OS — it can read your reminders, goals and habits, and add, remove, or update things for you.
          </p>
        </div>
      </header>

      {!cloudEnabled && (
        <div className="mt-6 rounded-2xl border border-amber-300/50 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
          Cloud sync is not enabled on this build, so API access is unavailable here.
        </div>
      )}

      {cloudEnabled && (
        <>
          {/* Create token */}
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[.03]">
            <h2 className="flex items-center gap-2 text-sm font-bold"><KeyRound size={16} /> Create an access token</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">A token is a secret key your AI uses to read your data. You'll see it once — copy it right away.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name (e.g. Claude, ChatGPT, my agent)"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-white/5"
              />
              <button type="button" onClick={create} disabled={busy} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60">
                {busy ? 'Creating…' : 'Create token'}
              </button>
            </div>
            {err && <p className="mt-2 text-xs font-medium text-rose-500">{err}</p>}

            {fresh && (
              <div className="mt-3 rounded-xl border border-emerald-300/50 bg-emerald-50 p-3 dark:border-emerald-400/20 dark:bg-emerald-400/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Your new token (copy it now — it won't be shown again):</span>
                  <Copyable text={fresh} />
                </div>
                <code className="mt-2 block break-all rounded-lg bg-white px-2.5 py-2 text-[12.5px] text-slate-800 dark:bg-black/40 dark:text-emerald-200">{fresh}</code>
              </div>
            )}
          </section>

          {/* Existing tokens */}
          <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[.03]">
            <h2 className="text-sm font-bold">Your tokens</h2>
            {tokens.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">No tokens yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100 dark:divide-white/5">
                {tokens.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{t.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Created {new Date(t.created_at).toLocaleDateString()} · {t.last_used_at ? `last used ${new Date(t.last_used_at).toLocaleDateString()}` : 'never used'}
                      </p>
                    </div>
                    <button type="button" onClick={() => revoke(t.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300/60 px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:border-rose-400/20 dark:text-rose-300 dark:hover:bg-rose-400/10">
                      <Trash2 size={13} /> Revoke
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Give to your AI */}
          <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[.03]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold"><Bot size={16} /> Paste this into your AI</h2>
              <Copyable text={agentInstructions(fresh ?? 'YOUR_TOKEN')} label="Copy instructions" />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Give these instructions (with your token) to Claude, ChatGPT, or any agent that can make HTTP requests.</p>
            <Code>{agentInstructions(fresh ?? 'YOUR_TOKEN')}</Code>
          </section>

          {/* API reference */}
          <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/[.03]">
            <h2 className="text-sm font-bold">API reference</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">HTTP <b>POST</b> to the endpoint with your anon key and a token.</p>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Endpoint</span>
              <Copyable text={AGENT_API_URL} />
            </div>
            <code className="mt-1 block break-all rounded-lg bg-slate-50 px-2.5 py-2 text-[12px] dark:bg-black/40">{AGENT_API_URL}</code>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Example (curl)</span>
              <Copyable text={curlExample(fresh ?? 'YOUR_TOKEN', 'today')} />
            </div>
            <Code>{curlExample(fresh ?? 'YOUR_TOKEN', 'today')}</Code>

            <h3 className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Scopes (the <code>p_scope</code> value)</h3>
            <ul className="mt-2 space-y-1.5">
              {API_SCOPES.map((s) => (
                <li key={s.id} className="flex gap-2 text-[13px]">
                  <code className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-indigo-600 dark:bg-white/10 dark:text-indigo-300">{s.id}</code>
                  <span className="text-slate-600 dark:text-slate-300">{s.desc}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-4 flex items-start gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500 dark:border-white/10 dark:bg-white/[.03] dark:text-slate-400">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-500" />
            <p>
              Tokens are stored only as hashes. An agent with a token can view your data and also add, remove, update, or complete things — only share a token with an agent you trust.
              Revoke a token any time above. If a token leaks, revoke it and create a new one.
              <br />
              <span className="font-semibold">Setup:</span> this requires the <code>agent_api</code> migration to be run once in your Supabase project.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
