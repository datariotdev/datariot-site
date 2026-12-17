/** @jsxImportSource react */
import React from 'react';
import { CreateStudioDesktop } from './CreateStudioDesktop';

interface CreateStudioProps {
    onVideo: () => void;
    onVideoFile?: (uri: string) => void;
    onThesis: () => void;
    busy?: boolean;
    bottomInset?: number;
    signedIn?: boolean;
    /** Title of the Insights article the clip responds to, when the creator came from one. */
    respondingTo?: string;
}

/**
 * Unified Creator Studio — same editorial look, tips and capabilities
 * across desktop web and mobile.
 */
export function CreateStudio(props: CreateStudioProps) {
    return <CreateStudioDesktop {...props} />;
}
