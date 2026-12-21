import React, { type ReactNode } from 'react';

/**
 * Datariot is open: anyone can browse, and an account is only needed to post, react,
 * message or ask Orvelis. Those screens ask for sign-in themselves, so nothing is gated here.
 */
export function AccessGate({ children }: { children: ReactNode }) {
    return <>{children}</>;
}
