import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { chatWithAI } from '@lib/ai/client';

export interface WireItem {
    id: string;
    title: string;
    summary: string;
    url: string;
    source: string;
    publishedAt: string;
    image?: string;
}

const ENDPOINT = Platform.OS === 'web' ? '/api/news' : 'https://datariot.xyz/api/news';
const REFRESH_MS = 5 * 60_000;
const BRIEF_KEY = 'datariot.insights.brief.v1';
const BRIEF_TTL_MS = 30 * 60_000;

/** The live science wire: real headlines from the newsrooms, refreshed every few minutes. */
export function useNewsWire() {
    const [items, setItems] = useState<WireItem[]>([]);
    const [updatedAt, setUpdatedAt] = useState<number | null>(null);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

    const load = useCallback(async () => {
        try {
            const response = await fetch(ENDPOINT);
            const data = await response.json();
            if (!response.ok || !Array.isArray(data.items) || !data.items.length) throw new Error('empty');
            setItems(data.items);
            setUpdatedAt(Date.parse(data.updatedAt) || Date.now());
            setStatus('ready');
        } catch {
            setStatus(current => (current === 'ready' ? 'ready' : 'error'));
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the first fetch has to start on mount
        void load();
        const timer = setInterval(load, REFRESH_MS);
        return () => clearInterval(timer);
    }, [load]);

    return { items, updatedAt, status, reload: load };
}

function readBrief(ids: string): string | null {
    try {
        if (typeof localStorage === 'undefined') return null;
        const saved = JSON.parse(localStorage.getItem(BRIEF_KEY) ?? 'null');
        return saved?.ids === ids && Date.now() - saved.at < BRIEF_TTL_MS ? saved.text : null;
    } catch {
        return null;
    }
}

function saveBrief(ids: string, text: string) {
    try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(BRIEF_KEY, JSON.stringify({ ids, text, at: Date.now() }));
    } catch {
        // Storage can be unavailable (private mode); the brief simply regenerates next time.
    }
}

/**
 * Orvelis's brief on the wire. It is written only from the headlines and summaries passed in,
 * so it can't invent news; it is cached per set of stories so a reader costs one call per half hour.
 */
export function useWireBrief(items: WireItem[], enabled: boolean) {
    const top = items.slice(0, 6);
    const ids = top.map(item => item.id).join('|');
    const [brief, setBrief] = useState<{ ids: string; text: string } | null>(null);
    const [failed, setFailed] = useState<string | null>(null);

    useEffect(() => {
        if (!enabled || !ids || brief?.ids === ids || failed === ids) return;
        const cached = readBrief(ids);
        if (cached) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring a cached brief for this set of stories
            setBrief({ ids, text: cached });
            return;
        }
        let cancelled = false;
        const material = top.map((item, index) => `${index + 1}. [${item.source}] ${item.title}${item.summary ? ` — ${item.summary}` : ''}`).join('\n');
        chatWithAI([
            'Source material: the latest headlines from science newsrooms.',
            material,
            '',
            'Write a brief for a curious reader: three short sentences on what is happening in science right now, linking stories where they connect.',
            'Use only what the headlines and summaries say. No outside facts, no numbers that are not in the material, no greeting, no markdown, no list.',
        ].join('\n'), [])
            .then(text => {
                if (cancelled) return;
                const clean = text.replace(/[*_#`]/g, '').trim();
                saveBrief(ids, clean);
                setBrief({ ids, text: clean });
            })
            .catch(() => { if (!cancelled) setFailed(ids); });
        return () => { cancelled = true; };
        // `top` is derived from `ids`; listing it would refetch on every render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, ids, brief?.ids, failed]);

    return {
        text: brief?.ids === ids ? brief.text : null,
        loading: enabled && !!ids && brief?.ids !== ids && failed !== ids,
        failed: failed === ids,
    };
}

export function timeAgo(iso: string, now = Date.now()): string {
    const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
    if (minutes < 2) return 'now';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} h`;
    return `${Math.round(hours / 24)} d`;
}
