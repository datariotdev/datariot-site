/** The November editorial batch has 16:9 footage centred in a 9:16 export. */
export const EDITORIAL_FOOTAGE_INSET = (1 - (9 / 16) / (16 / 9)) / 2 * 100;

export interface EditorialFrameLayout {
    renderedWidth: number;
    renderedHeight: number;
    videoTop: number;
    videoLeft: number;
    footageTop: number;
    footageHeight: number;
    footageBottom: number;
}

/** Computes the exact 16:9 footage bounds inside a 9:16 editorial video fitted with contain. */
export function getEditorialFrameLayout(stageWidth: number, stageHeight: number): EditorialFrameLayout | null {
    if (!(stageWidth > 0 && stageHeight > 0)) return null;
    const videoRatio = 9 / 16;
    const containerRatio = stageWidth / stageHeight;
    const renderedWidth = containerRatio <= videoRatio ? stageWidth : stageHeight * videoRatio;
    const renderedHeight = containerRatio <= videoRatio ? stageWidth / videoRatio : stageHeight;
    const videoTop = (stageHeight - renderedHeight) / 2;
    const videoLeft = (stageWidth - renderedWidth) / 2;
    const insetRatio = EDITORIAL_FOOTAGE_INSET / 100;
    const footageTop = videoTop + renderedHeight * insetRatio;
    const footageHeight = renderedHeight * (1 - 2 * insetRatio);
    return {
        renderedWidth,
        renderedHeight,
        videoTop,
        videoLeft,
        footageTop,
        footageHeight,
        footageBottom: footageTop + footageHeight,
    };
}

export function editorialPresentation(videoUrl: string, description = '') {
    try {
        const url = new URL(videoUrl);
        const path = url.hostname === 'uycrtobdewnscwazshcu.supabase.co' ? url.pathname.replace(/^\/storage\/v1\/object\/(?:public|sign)(?=\/)/, '')
            : url.hostname === 'pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev' ? url.pathname : '';
        if (!/^\/videos\/editorial\/hd-2026-11\/\d{3}\.mp4$/.test(path)) return null;
    } catch {
        return null;
    }
    description = description.replace(/\\n/g, '\n');
    const credit = description.match(/(?:^|\n)Footage:\s*([^\n]+)/i);
    return {
        context: description.replace(/(?:^|\n)Footage:[^\n]*/gi, '').trim(),
        credit: credit?.[1]?.trim() || '',
    };
}
