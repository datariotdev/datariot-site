/** @jsxImportSource react */
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform } from 'react-native';
import { chatWithAI, orvelisErrorMessage } from '../../lib/ai/client';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { useComments } from '../../lib/supabase/hooks/useComments';
import { useTheme } from '../Theme/ThemeProvider';
import {
  code,
  defaults,
  describe,
  format,
  ids,
  inputText,
  modelFor,
  quantity,
  replyText,
  result,
  shareURL,
  type LabId,
  type Run,
} from './model';
import { Scene } from './Scene';
import { css } from './styles';

type Clip = { id: string; title: string };
type Props = { initial: Run; reference?: Run; clip?: Clip; sourceId?: string; onClose: () => void };
const paths = {
  flask: 'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
  close: 'M6 6l12 12M18 6L6 18',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  reply: 'M20 17a2 2 0 0 1-2 2H8l-5 3V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z',
  arrow: 'M6 18L18 6M6 6h12v12',
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function Reply({
  clip,
  run,
  base,
  onCancel,
  onPosted,
}: {
  clip: Clip;
  run: Run;
  base: Run;
  onCancel: () => void;
  onPosted: () => void;
}) {
  const { user, loading } = useAuth();
  const { postComment, posting } = useComments(clip.id);
  const [failed, setFailed] = useState(false);
  async function publish() {
    if (!user || user.is_anonymous || posting) return;
    setFailed(false);
    if (await postComment(replyText(run, clip.id, base))) onPosted();
    else setFailed(true);
  }
  return (
    <div className="wi-confirm">
      <strong>Reply to “{clip.title}”</strong>
      <p>{describe(run)}</p>
      <p>
        {loading
          ? 'Checking account…'
          : !user || user.is_anonymous
            ? 'Sign in to post a reply.'
            : 'This result and a link to replay it will be public in the clip’s comments.'}
      </p>
      {failed && <p role="alert">Couldn’t post. Your experiment is still here.</p>}
      <div className="wi-actions">
        <button disabled={posting} onClick={onCancel}>
          Cancel
        </button>
        <button className="wi-primary" disabled={!user || user.is_anonymous || posting} onClick={publish}>
          {posting ? 'Posting…' : 'Post reply'}
        </button>
      </div>
    </div>
  );
}

function Explain({ run, base }: { run: Run; base: Run }) {
  const m = modelFor(run.id);
  const [answer, setAnswer] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  async function explain() {
    setBusy(true);
    setProblem('');
    try {
      const line = (x: Run) => describe(x) + ' → ' + quantity(result(x), m.unit);
      const text = await chatWithAI(
        [
          'Explain this Datariot What If simulation in three short plain-English sentences. Use the supplied results as calculated. Explain which inputs changed the result and the main limitation. If identical, suggest one slider to try. Do not give practical safety or financial advice.',
          m.name,
          m.metric,
          m.formula,
          m.note,
          'Reference: ' + line(base),
          'Experiment: ' + line(run),
        ].join('\n'),
        [],
      );
      setAnswer(text);
    } catch (e) {
      setProblem(orvelisErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="wi-explain">
      <button onClick={explain} disabled={busy || !!answer}>
        <span className="wi-mark" />
        {busy ? 'Thinking…' : answer ? 'Orvelis' : problem ? 'Try Orvelis again' : 'Explain with Orvelis'}
        {!answer && !busy && <Icon name="arrow" />}
      </button>
      {(answer || problem) && <p role="status">{answer || problem}</p>}
    </div>
  );
}

export function WhatIfLab({ initial, reference, clip, sourceId, onClose }: Props) {
  const { mode } = useTheme();
  const [run, setRun] = useState(initial);
  const [base, setBase] = useState(() => (reference?.id === initial.id ? reference : defaults(initial.id)));
  const [confirm, setConfirm] = useState(false);
  const [link, setLink] = useState('');
  const [posted, setPosted] = useState<string[]>([]);
  const [copied, setCopied] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const art = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const m = modelFor(run.id);
  const n = result(run),
    original = result(base);
  const delta = (n / original - 1) * 100;
  const current = code(run);
  const url = shareURL(run, clip?.id || sourceId, base);
  const unchanged = current === code(base);
  const atDefault = current === code(defaults(run.id));
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const svg = art.current?.querySelector('svg');
    if (media.matches) svg?.pauseAnimations?.();
  }, [current]);
  function change(next: Run) {
    setConfirm(false);
    setLink('');
    setCopied('');
    setRun(next);
  }
  function switchModel(id: LabId) {
    const next = defaults(id);
    change(next);
    setBase(next);
    root.current?.scrollTo(0, 0);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(''), 2200);
    } catch {
      setLink(url);
    }
  }
  return (
    <div className="wi" data-dark={mode === 'dark'} ref={root}>
      <style>{css}</style>
      <div className="wi-inner">
        <header>
          <span className="wi-brand">
            <Icon name="flask" />
            What if?
          </span>
          <label className="wi-picker">
            <select
              aria-label="Experiment"
              value={run.id}
              disabled={confirm}
              onChange={(e) => switchModel(e.target.value as LabId)}
            >
              {ids.map((id) => (
                <option key={id} value={id}>
                  {modelFor(id).name}
                </option>
              ))}
            </select>
          </label>
          <button className="wi-close" aria-label="Close experiment" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="wi-body">
          {clip && (
            <div className="wi-source" title={clip.title}>
              From · {clip.title}
            </div>
          )}
          {sourceId && (
            <a className="wi-source" href={'/video-player?videoId=' + encodeURIComponent(sourceId)}>
              ▶ Watch the original clip
            </a>
          )}
          <h1>{m.question}</h1>
          <div className="wi-stage" ref={art}>
            <Scene run={run} />
            <div className="wi-output" aria-live="polite">
              <span>{m.metric}</span>
              <strong className={format(n).length > 8 ? 'wi-long' : ''}>{quantity(n, m.unit)}</strong>
              <span className="wi-delta">
                {unchanged
                  ? 'Reference'
                  : Math.abs(delta) < 0.005
                    ? 'Same result'
                    : (delta > 0 ? '+' : '−') + format(Math.abs(delta)) + '% vs. reference'}
              </span>
            </div>
          </div>
          {confirm && clip ? (
            <Reply
              clip={clip}
              run={run}
              base={base}
              onCancel={() => setConfirm(false)}
              onPosted={() => {
                setPosted((old) => [...old, url]);
                setConfirm(false);
              }}
            />
          ) : (
            <>
              <div className="wi-compare">
                <span title={describe(base)}>Ref. {quantity(original, m.unit)}</span>
                <button disabled={unchanged} onClick={() => setBase(run)}>
                  Set reference
                </button>
                <button disabled={atDefault && code(base) === current} onClick={() => switchModel(run.id)}>
                  <Icon name="reset" />
                  Reset
                </button>
              </div>
              <div className="wi-controls">
                {m.inputs.map((p, i) => {
                  const v = run.values[i];
                  const update = (next: number) =>
                    change({ id: run.id, values: run.values.map((x, j) => (j === i ? next : x)) });
                  return p.options ? (
                    <div className="wi-world" role="group" aria-label={p.label} key={p.label}>
                      <span>{p.label}</span>
                      {p.options.map((label, j) => (
                        <button key={label} aria-pressed={j === v} onClick={() => update(j)}>
                          {label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <label key={p.label}>
                      <span>
                        {p.label}
                        <b>{inputText(p, v)}</b>
                      </span>
                      <input
                        type="range"
                        aria-label={p.label}
                        aria-valuetext={inputText(p, v)}
                        min={p.min}
                        max={p.max}
                        step={p.step}
                        value={v}
                        style={{ '--fill': (100 * (v - p.min)) / (p.max - p.min) + '%' } as React.CSSProperties}
                        onChange={(e) => update(Number(e.target.value))}
                      />
                    </label>
                  );
                })}
              </div>
              <div className="wi-actions">
                <button className={clip ? '' : 'wi-primary'} onClick={copy}>
                  <Icon name="link" />
                  {copied === url ? 'Copied' : 'Copy link'}
                </button>
                {clip && (
                  <button className="wi-primary" disabled={posted.includes(url)} onClick={() => setConfirm(true)}>
                    <Icon name="reply" />
                    {posted.includes(url) ? 'Reply posted' : 'Reply with this'}
                  </button>
                )}
              </div>
              {link === url && (
                <input
                  className="wi-link"
                  readOnly
                  aria-label="Copy this link"
                  value={url}
                  onFocus={(e) => e.target.select()}
                />
              )}
              <Explain key={current + ':' + code(base)} run={run} base={base} />
              <details key={run.id}>
                <summary>How this works</summary>
                <p>{m.note}</p>
                <code>{m.formula}</code>
                <p>Illustration only. Distances and timing are scaled for display.</p>
              </details>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function LabModal({ initial, clip, onClose }: Props) {
  if (Platform.OS !== 'web') return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <div
        className="wi-overlay"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="wi-dialog" role="dialog" aria-modal="true" aria-label="What if?">
          <WhatIfLab initial={initial} clip={clip} onClose={onClose} />
        </div>
      </div>
    </Modal>
  );
}
