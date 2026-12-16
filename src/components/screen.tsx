import React from 'react';
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, MAX_WIDTH } from '@/constants/theme';

export function Screen({
  children,
  scroll = true,
  contentStyle,
  style,
  bottomPad = 28,
  keyboard = false,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  bottomPad?: number;
  keyboard?: boolean;
}) {
  const insets = useSafeAreaInsets();
  if (!scroll) {
    return (
      <SafeAreaView edges={['top']} style={[styles.safe, style]}>
        <View style={[styles.body, { paddingBottom: bottomPad + insets.bottom }, contentStyle]}>{children}</View>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView edges={['top']} style={[styles.safe, style]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: bottomPad + insets.bottom },
          contentStyle,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={keyboard}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 6,
  },
});
