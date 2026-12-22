/** "just now", "12m ago", "5h ago", "3d ago", "4mo ago", "2y ago". */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
    const time = iso ? new Date(iso).getTime() : NaN;
    if (Number.isNaN(time)) return '';
    const minutes = Math.max(0, Math.floor((now - time) / 60000));
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    if (days < 365) return `${Math.floor(days / 30)}mo ago`;
    return `${Math.floor(days / 365)}y ago`;
}
