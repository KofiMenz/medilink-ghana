import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/theme';

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <View style={styles.row}>
      <View style={styles.mark}>
        <Ionicons name="pulse" size={19} color={colors.primary} />
      </View>
      <View>
        <Text style={[styles.name, { color: light ? colors.white : colors.ink }]}>MEDILINK</Text>
        <Text style={[styles.country, { color: light ? 'rgba(255,255,255,0.72)' : colors.inkFaint }]}>GHANA</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  mark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 1.4,
    lineHeight: 15,
  },
  country: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 3,
    lineHeight: 10,
  },
});
