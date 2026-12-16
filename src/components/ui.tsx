import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';

import { colors, radius, softShadow, spacing } from '@/constants/theme';

export type IconName = keyof typeof Ionicons.glyphMap;

export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.92 }]}>
      {children}
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  size = 'md',
  disabled = false,
  full = true,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'gold' | 'danger' | 'ghost' | 'soft';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = {
    primary: { bg: colors.primary, fg: colors.white, border: colors.primary },
    gold: { bg: colors.gold, fg: colors.primaryDark, border: colors.gold },
    danger: { bg: colors.emergency, fg: colors.white, border: colors.emergency },
    ghost: { bg: 'transparent', fg: colors.primary, border: colors.primary },
    soft: { bg: colors.primarySoft, fg: colors.primary, border: colors.primarySoft },
  }[variant];
  const height = size === 'sm' ? 36 : size === 'lg' ? 54 : 46;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          height,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
          alignSelf: full ? 'stretch' : 'flex-start',
          paddingHorizontal: size === 'sm' ? 12 : 18,
        },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={size === 'sm' ? 15 : 18} color={palette.fg} /> : null}
      <Text
        style={[
          styles.buttonText,
          { color: palette.fg, fontSize: size === 'sm' ? 12.5 : size === 'lg' ? 16 : 14.5 },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active = false,
  onPress,
  icon,
  tone = 'light',
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: IconName;
  tone?: 'light' | 'onDark';
}) {
  const fg = active ? colors.white : tone === 'onDark' ? colors.white : colors.inkSoft;
  const bg = active ? colors.primary : tone === 'onDark' ? 'rgba(255,255,255,0.14)' : colors.surface;
  const border = active ? colors.primary : tone === 'onDark' ? 'rgba(255,255,255,0.22)' : colors.line;
  const content = (
    <View style={[styles.chip, { backgroundColor: bg, borderColor: border }]}>
      {icon ? <Ionicons name={icon} size={13} color={fg} /> : null}
      <Text style={[styles.chipText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.8 }}>
      {content}
    </Pressable>
  );
}

export function Tag({
  label,
  background = colors.surfaceMuted,
  color = colors.inkSoft,
  icon,
}: {
  label: string;
  background?: string;
  color?: string;
  icon?: IconName;
}) {
  return (
    <View style={[styles.tag, { backgroundColor: background }]}>
      {icon ? <Ionicons name={icon} size={11} color={color} /> : null}
      <Text style={[styles.tagText, { color }]}>{label}</Text>
    </View>
  );
}

export function Avatar({
  name,
  color = colors.primary,
  size = 42,
  ring = false,
}: {
  name: string;
  color?: string;
  size?: number;
  ring?: boolean;
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: color,
        borderWidth: ring ? 2 : 0,
        borderColor: colors.white,
      }}>
      <Text
        style={{
          color: colors.white,
          fontSize: size * 0.36,
          fontWeight: '700',
          letterSpacing: 0.3,
        }}>
        {initials}
      </Text>
    </View>
  );
}

export function IconBadge({
  name,
  color = colors.primary,
  background = colors.primarySoft,
  size = 44,
  iconSize = 21,
}: {
  name: IconName;
  color?: string;
  background?: string;
  size?: number;
  iconSize?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: background,
      }}>
      <Ionicons name={name} size={iconSize} color={color} />
    </View>
  );
}

export function SectionTitle({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.sectionTitle, style]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitleText}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} style={({ pressed }) => pressed && { opacity: 0.7 }}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder = 'Search',
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.inkFaint} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.inkFaint}
        style={styles.searchInput}
        autoCorrect={false}
      />
      {value.length > 0 ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8}>
          <Ionicons name="close-circle" size={17} color={colors.inkFaint} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Row({
  children,
  style,
  gap = spacing.sm,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
}) {
  return <View style={[styles.row, { gap }, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function EmptyState({
  icon = 'file-tray-outline',
  title,
  body,
}: {
  icon?: IconName;
  title: string;
  body: string;
}) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={28} color={colors.inkFaint} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  tone = 'light',
}: {
  items: { key: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  tone?: 'light' | 'onDark';
}) {
  return (
    <View style={[styles.segmented, tone === 'onDark' && { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            style={[
              styles.segment,
              active && { backgroundColor: tone === 'onDark' ? colors.white : colors.primary },
            ]}>
            <Text
              style={[
                styles.segmentText,
                { color: active ? (tone === 'onDark' ? colors.primary : colors.white) : tone === 'onDark' ? colors.white : colors.inkSoft },
              ]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 100,
  suffix,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        onPress={() => onChange(Math.max(min, value - 1))}
        style={({ pressed }) => [styles.stepperButton, pressed && { opacity: 0.7 }]}>
        <Ionicons name="remove" size={20} color={colors.primary} />
      </Pressable>
      <Text style={styles.stepperValue}>
        {value}
        {suffix ? <Text style={styles.stepperSuffix}> {suffix}</Text> : null}
      </Text>
      <Pressable
        onPress={() => onChange(Math.min(max, value + 1))}
        style={({ pressed }) => [styles.stepperButton, pressed && { opacity: 0.7 }]}>
        <Ionicons name="add" size={20} color={colors.primary} />
      </Pressable>
    </View>
  );
}

export function InlineNote({
  children,
  icon = 'information-circle-outline',
  tone = 'neutral',
}: {
  children: React.ReactNode;
  icon?: IconName;
  tone?: 'neutral' | 'warn' | 'success';
}) {
  const palette = {
    neutral: { bg: colors.surfaceMuted, fg: colors.inkSoft },
    warn: { bg: colors.goldSoft, fg: '#8A6317' },
    success: { bg: colors.primarySoft, fg: colors.primary },
  }[tone];
  return (
    <View style={[styles.note, { backgroundColor: palette.bg }]}>
      <Ionicons name={icon} size={15} color={palette.fg} style={{ marginTop: 1 }} />
      <Text style={[styles.noteText, { color: palette.fg }]}>{children}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export function LabelValue({
  label,
  value,
  icon,
  color = colors.ink,
}: {
  label: string;
  value: string;
  icon?: IconName;
  color?: string;
}) {
  return (
    <View style={{ gap: 3 }}>
      <Text style={styles.labelValueLabel}>{label}</Text>
      <Row gap={6} style={{ alignItems: 'center' }}>
        {icon ? <Ionicons name={icon} size={14} color={color} /> : null}
        <Text style={[styles.labelValueText, { color }]}>{value}</Text>
      </Row>
    </View>
  );
}

export function HorizontalList({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.xl }}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
    ...softShadow,
  },
  button: {
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonText: {
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  chip: {
    height: 32,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  tag: {
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  sectionTitleText: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 12.5,
    color: colors.inkSoft,
    marginTop: 2,
  },
  sectionAction: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primary,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
    paddingVertical: 0,
    outlineStyle: 'none' as unknown as never,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 34,
    paddingHorizontal: 24,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 4,
  },
  emptyBody: {
    fontSize: 12.5,
    color: colors.inkSoft,
    textAlign: 'center',
    lineHeight: 18,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    padding: 4,
    gap: 2,
  },
  segment: {
    flex: 1,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 6,
  },
  stepperButton: {
    width: 42,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  stepperSuffix: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSoft,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    borderRadius: radius.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  noteText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16.5,
    fontWeight: '500',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  labelValueLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  labelValueText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
