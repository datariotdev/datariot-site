// The longest clip on Datariot runs under half an hour, so anything past two hours is not in seconds.
const LONGEST_SECONDS = 2 * 60 * 60;

/** Clip length in seconds. A few old records were saved in milliseconds and showed as "370:00". */
export function clipSeconds(value: unknown): number | undefined {
    const duration = Number(value);
    if (!Number.isFinite(duration) || duration <= 0) return undefined;
    return duration > LONGEST_SECONDS ? duration / 1000 : duration;
}
