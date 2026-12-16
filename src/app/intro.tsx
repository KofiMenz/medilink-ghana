import { router } from 'expo-router';
import React from 'react';

import { IntroScreen } from '@/components/intro-screen';

export default function IntroRoute() {
  return <IntroScreen onDone={() => router.replace('/')} />;
}
