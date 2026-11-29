import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

// Discover became Insights; keep old links and shared searches working.
export default function DiscoverRedirect() {
    const { q } = useLocalSearchParams<{ q?: string }>();
    return <Redirect href={typeof q === 'string' && q ? { pathname: '/insights', params: { q } } : '/insights'} />;
}
