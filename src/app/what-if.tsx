import React from 'react';
import { Platform } from 'react-native';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { WhatIfLab } from '../components/WhatIf/Lab';
import { code, defaults, parseCode, validClip } from '../components/WhatIf/model';

export default function WhatIfScreen() {
  const params = useLocalSearchParams<{ run?: string; ref?: string; clip?: string }>();
  const router = useRouter();
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  const run = parseCode(typeof params.run === 'string' ? params.run : undefined) ?? defaults('impact');
  const reference = parseCode(typeof params.ref === 'string' ? params.ref : undefined);
  const clip = typeof params.clip === 'string' && validClip(params.clip) ? params.clip : undefined;
  return (
    <>
      <Stack.Screen options={{ headerShown: false, title: 'What if? · Datariot' }} />
      <WhatIfLab
        key={[code(run), reference && code(reference), clip].join(':')}
        initial={run}
        reference={reference}
        sourceId={clip}
        onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </>
  );
}
