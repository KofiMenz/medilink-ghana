import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Card, Chip, IconBadge, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { articleById, articles, type LocalLanguage } from '@/data/learn';

type Language = 'English' | LocalLanguage;

export default function ArticleScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const article = articleById(params.id);
  const [language, setLanguage] = useState<Language>('English');

  if (!article) {
    return (
      <Screen>
        <ScreenHeader title="Health guide" />
        <Text style={{ color: colors.inkSoft }}>This guide could not be found.</Text>
      </Screen>
    );
  }

  const available = Object.keys(article.local) as LocalLanguage[];
  const translation = language === 'English' ? article.keyMessage : article.local[language] ?? article.keyMessage;
  const related = articles
    .filter((item) => item.id !== article.id && item.category === article.category)
    .slice(0, 2);
  const callEmergency = () => Linking.openURL('tel:112').catch(() => {});

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title="Health guide" subtitle={article.category} />

      <View style={[styles.hero, { backgroundColor: article.background }]}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={[styles.heroIcon, { backgroundColor: article.color }]}>
            <Ionicons name={article.icon} size={26} color={colors.white} />
          </View>
          <Tag label={`${article.minutes} min read`} background="rgba(255,255,255,0.75)" color={colors.inkSoft} icon="time-outline" />
        </Row>
        <Text style={styles.heroTitle}>{article.title}</Text>
        <Text style={styles.heroSummary}>{article.summary}</Text>
      </View>

      <View style={{ gap: 8 }}>
        <SectionTitle title="Key message" subtitle="Read in a Ghanaian language" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 7, paddingRight: 18 }}>
          {(['English', ...available] as Language[]).map((item) => (
            <Chip key={item} label={item} active={language === item} onPress={() => setLanguage(item)} />
          ))}
        </ScrollView>
        <View style={[styles.keyCard, { borderLeftColor: article.color }]}>
          <Row gap={6}>
            <Ionicons name="chatbox-ellipses" size={13} color={article.color} />
            <Text style={[styles.keyLang, { color: article.color }]}>
              {language === 'English' ? 'English key message' : `${language} translation`}
            </Text>
          </Row>
          <Text style={styles.keyText}>{translation}</Text>
          {language !== 'English' ? (
            <Text style={styles.keyEnglish}>{article.keyMessage}</Text>
          ) : null}
          {language !== 'English' ? (
            <Text style={styles.keyNote}>
              Sample community translation for this prototype — to be verified by a licensed translator.
            </Text>
          ) : null}
        </View>
        {available.length === 0 ? (
          <Text style={styles.helper}>Translations for this guide are in community review. English is shown.</Text>
        ) : null}
      </View>

      {article.emergency ? (
        <Pressable
          onPress={callEmergency}
          style={({ pressed }) => [styles.emergencyBar, pressed && { opacity: 0.88 }]}>
          <View style={styles.emergencyIcon}>
            <Ionicons name="call" size={17} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.emergencyTitle}>Life-threatening emergency?</Text>
            <Text style={styles.emergencyBody}>Call 112 now, then follow the steps below.</Text>
          </View>
          <Text style={styles.emergencyCall}>Call</Text>
        </Pressable>
      ) : null}

      {article.steps ? (
        <View style={{ gap: 9 }}>
          <SectionTitle title="Do this now" subtitle="In order" />
          {article.steps.map((step, index) => (
            <View key={step} style={styles.stepRow}>
              <View style={[styles.stepNumber, { backgroundColor: article.background }]}>
                <Text style={[styles.stepNumberText, { color: article.color }]}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 13 }}>
        {article.sections.map((section) => (
          <View key={section.heading} style={{ gap: 5 }}>
            <Text style={styles.sectionHeading}>{section.heading}</Text>
            <Text style={styles.sectionBody}>{section.body}</Text>
          </View>
        ))}
      </View>

      {article.emergency ? (
        <Pressable
          onPress={() => router.push('/emergency')}
          style={({ pressed }) => [styles.hubButton, pressed && { opacity: 0.85 }]}>
          <Ionicons name="medical" size={16} color={colors.emergencyDark} />
          <Text style={styles.hubText}>Open the emergency hub</Text>
          <Ionicons name="arrow-forward" size={14} color={colors.emergencyDark} />
        </Pressable>
      ) : null}

      {related.length > 0 ? (
        <View style={{ gap: 9 }}>
          <SectionTitle title="Keep learning" />
          {related.map((item) => (
            <Card
              key={item.id}
              style={styles.relatedCard}
              onPress={() => router.push(`/article/${item.id}` as never)}>
              <IconBadge name={item.icon} color={item.color} background={item.background} size={38} iconSize={17} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.relatedTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.relatedMeta}>{item.minutes} min read</Text>
              </View>
              <Ionicons name="chevron-forward" size={15} color={colors.inkFaint} />
            </Card>
          ))}
        </View>
      ) : null}

      <Card style={{ backgroundColor: colors.surfaceMuted, borderColor: colors.surfaceMuted, gap: 4 }}>
        <Text style={styles.disclaimer}>
          Educational information for the MEDILINK GHANA prototype. It does not replace assessment by a qualified
          clinician. For emergencies call 112 or 193.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.lg, padding: 16, gap: 7 },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontSize: 21, fontWeight: '800', color: colors.ink, letterSpacing: -0.4, marginTop: 3 },
  heroSummary: { fontSize: 12, color: colors.inkSoft, lineHeight: 18 },
  keyCard: {
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 13,
    gap: 6,
  },
  keyLang: { fontSize: 9, fontWeight: '800', letterSpacing: 0.7, textTransform: 'uppercase' },
  keyText: { fontSize: 14, fontWeight: '700', color: colors.ink, lineHeight: 21 },
  keyEnglish: { fontSize: 11, color: colors.inkSoft, fontStyle: 'italic', lineHeight: 16 },
  keyNote: { fontSize: 9, color: colors.inkFaint, lineHeight: 13 },
  helper: { fontSize: 10.5, color: colors.inkFaint },
  emergencyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.emergencySoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#F0CDC7',
    padding: 12,
  },
  emergencyIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.emergency,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyTitle: { fontSize: 12, fontWeight: '800', color: colors.emergencyDark },
  emergencyBody: { fontSize: 10, color: '#9A5A50' },
  emergencyCall: { fontSize: 11.5, fontWeight: '800', color: colors.emergency },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { fontSize: 13, fontWeight: '800' },
  stepText: { flex: 1, fontSize: 12, color: colors.ink, lineHeight: 18, paddingTop: 5 },
  sectionHeading: { fontSize: 15, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  sectionBody: { fontSize: 12.5, color: colors.inkSoft, lineHeight: 19.5 },
  hubButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#EDC8C2',
    borderRadius: radius.md,
    height: 44,
  },
  hubText: { fontSize: 12, fontWeight: '700', color: colors.emergencyDark },
  relatedCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11 },
  relatedTitle: { fontSize: 12, fontWeight: '700', color: colors.ink, lineHeight: 16 },
  relatedMeta: { fontSize: 9.5, color: colors.inkFaint },
  disclaimer: { fontSize: 9.5, color: colors.inkSoft, lineHeight: 14.5 },
});
