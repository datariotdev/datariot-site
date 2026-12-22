// Titles left over from old upload forms and test files, not written by a person.
const PLACEHOLDER = /^(?:(?:new|my|untitled|test)\s+)*(?:short\s+)?video(?:\s*(?:title|name))?(?:\s*#?\d+)?$|название (?:вашего )?видео|^response to [0-9a-f-]{36}$/i;

/** The author's own title, or a neutral name when the record has none. */
export function videoTitle(title: unknown, category?: string | null): string {
    const text = typeof title === 'string' ? title.trim() : '';
    if (text.length > 1 && !PLACEHOLDER.test(text)) return text;
    return category === 'animated-shorts' ? 'Animated Short' : category ? `${category} clip` : 'Untitled clip';
}
