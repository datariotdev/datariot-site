import { needsMainService } from '../components/Access/BackupAccountNotice';
import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { VideoPublisher } from '../components/Publish/VideoPublisher';
import { ThesisPublisher } from '../components/Publish/ThesisPublisher';

function PublishScreen() {
    const params = useLocalSearchParams<{ videoUri?: string; thesis?: string }>();
    if (typeof params.videoUri === 'string' && params.videoUri) return <VideoPublisher reviewRequired={false} />;
    // A thesis can arrive prefilled, e.g. from Orvelis.
    return <ThesisPublisher initialText={typeof params.thesis === 'string' ? params.thesis : ''} />;
}

export default needsMainService(PublishScreen);
