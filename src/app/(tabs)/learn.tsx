import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, Chip, EmptyState, IconBadge, Row, SearchField, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import {
  articleCategories,
  articles,
  languageTips,
  localLanguages,
  type ArticleCategory,
  type LocalLanguage,
} from '@/data/learn';

type Language = 'English' | LocalLanguage;

const firstAidIds = ['first-aid-bleeding', 'first-aid-choking', 'first-aid-burns'];

export default function LearnScreen() {
  const [language, setLanguage] = useState<Language>('Twi');
  const [category, setCategory] = useState<'All' | ArticleCategory>('All');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      articles.filter((article) => {
        const matchesCategory = category === 'All' || article.category === category;
        const matchesQuery = [article.title, article.summary, article.category]
          .join(' ')
          .toLowerCase()
          .includes(q);
        return matchesCategory && matchesQuery;
      }),
    [category, q],
  );

  const tip = languageTips[language];
  const firstAid = articles.filter((article) => firstAidIds.includes(article.id));

  return (
    <Screen contentStyle={{ gap: 18 }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Learn</Text>
          <Text style={styles.title}>Know what to do</Text>
        </View>
        <View style={styles.langIcon}>
          <Ionicons name="language" size={20} color={colors.primary} />
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Row gap={6}>
          <Ionicons name="chatbubbles-outline" size={14} color={colors.inkFaint} />
          <Text style={styles.sectionLabel}>Health tip in your language</Text>
        </Row>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 7, paddingRight: 18 }}>
          {(['English', ...localLanguages.map((item) => item.key)] as Language[]).map((item) => (
            <Chip key={item} label={item} active={language === item} onPress={() => setLanguage(item)} />
          ))}
        </ScrollView>

        <LinearGradient
          colors={['#FBF1D6', '#F7E6BC']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tipCard}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Tag
              label={language === 'English' ? 'English' : `${language} • local language`}
              background="rgba(255,255,255,0.7)"
              color="#7A5714"
              icon="language"
            />
            <Ionicons name="volume-medium-outline" size={16} color="#8A6317" />
          </Row>
          <Text style={styles.tipText}>{tip.text}</Text>
          {language !== 'English' ? <Text style={styles.tipEnglish}>{tip.english}</Text> : null}
          <Text style={styles.tipNote}>Sample translation for this prototype — final copy to be checked by a licensed translator.</Text>
        </LinearGradient>
      </View>

      <Pressable onPress={() => router.push('/maternal')} style={({ pressed }) => pressed && { opacity: 0.9 }}>
        <LinearGradient
          colors={['#B96C25', '#D08A3C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.maternalCard}>
          <View style={styles.maternalGlow} />
          <IconBadge
            name="heart"
            color="#B96C25"
            background="rgba(255,255,255,0.9)"
            size={46}
          />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.maternalTitle}>Maternal & child hub</Text>
            <Text style={styles.maternalBody}>
              Pregnancy week tracker, ANC checklist and Ghana’s immunisation schedule.
            </Text>
          </View>
          <View style={styles.maternalArrow}>
            <Ionicons name="arrow-forward" size={16} color="#B96C25" />
          </View>
        </LinearGradient>
      </Pressable>

      <View style={{ gap: 10 }}>
        <SectionTitle
          title="First aid now"
          subtitle="Step-by-step until help arrives"
          actionLabel="See all"
          onAction={() => setCategory('First aid')}
        />
        <View style={styles.firstAidRow}>
          {firstAid.map((article) => (
            <Pressable
              key={article.id}
              onPress={() => router.push(`/article/${article.id}` as never)}
              style={({ pressed }) => [styles.firstAidTile, pressed && { opacity: 0.85 }]}>
              <View style={[styles.firstAidIcon, { backgroundColor: article.background }]}>
                <Ionicons name={article.icon} size={20} color={article.color} />
              </View>
              <Text style={styles.firstAidTitle} numberOfLines={2}>
                {article.title.replace('First aid: ', '').replace(/^./, (char) => char.toUpperCase())}
              </Text>
              <Text style={styles.firstAidMeta}>{article.minutes} min</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <SectionTitle title="Health library" subtitle={`${articles.length} guides • reviewed content`} />
        <SearchField value={query} onChangeText={setQuery} placeholder="Search health topics" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 7, paddingRight: 18 }}>
          {articleCategories.map((item) => (
            <Chip
              key={item}
              label={item}
              active={category === item}
              onPress={() => setCategory(item)}
            />
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <EmptyState icon="book-outline" title="Nothing here yet" body="Try another topic or clear your search." />
        ) : (
          <View style={{ gap: 10 }}>
            {filtered.map((article) => (
              <Card
                key={article.id}
                style={styles.articleCard}
                onPress={() => router.push(`/article/${article.id}` as never)}>
                <IconBadge
                  name={article.icon}
                  color={article.color}
                  background={article.background}
                  size={46}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.articleCategory}>{article.category}</Text>
                  <Text style={styles.articleTitle} numberOfLines={2}>
                    {article.title}
                  </Text>
                  <Text style={styles.articleSummary} numberOfLines={2}>
                    {article.summary}
                  </Text>
                  <Row gap={8} style={{ marginTop: 3 }}>
                    <Row gap={4}>
                      <Ionicons name="time-outline" size={11} color={colors.inkFaint} />
                      <Text style={styles.articleMeta}>{article.minutes} min read</Text>
                    </Row>
                    {Object.keys(article.local).length > 0 ? (
                      <Row gap={4}>
                        <Ionicons name="language" size={11} color={colors.primary} />
                        <Text style={[styles.articleMeta, { color: colors.primary }]}>
                          {Object.keys(article.local).length} local languages
                        </Text>
                      </Row>
                    ) : null}
                  </Row>
                </View>
              </Card>
            ))}
          </View>
        )}
      </View>

      <Text style={styles.footerNote}>
        Educational content only • not a substitute for clinical advice
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 8 },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  langIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  tipCard: {
    borderRadius: 20,
    padding: 16,
    gap: 9,
    borderWidth: 1,
    borderColor: '#F0DCA8',
  },
  tipText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4F3A0C',
    lineHeight: 23,
  },
  tipEnglish: {
    fontSize: 12,
    color: '#7A5714',
    lineHeight: 17,
    fontStyle: 'italic',
  },
  tipNote: {
    fontSize: 9.5,
    color: '#9A7A36',
    lineHeight: 13,
  },
  maternalCard: {
    borderRadius: 20,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
  },
  maternalGlow: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.16)',
    right: -30,
    top: -40,
  },
  maternalTitle: { fontSize: 14.5, fontWeight: '800', color: colors.white },
  maternalBody: { fontSize: 10.5, color: 'rgba(255,255,255,0.85)', lineHeight: 15 },
  maternalArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  firstAidRow: { flexDirection: 'row', gap: 9 },
  firstAidTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 11,
    gap: 6,
  },
  firstAidIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  firstAidTitle: { fontSize: 11.5, fontWeight: '700', color: colors.ink, lineHeight: 15 },
  firstAidMeta: { fontSize: 9.5, color: colors.inkFaint },
  articleCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  articleCategory: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  articleTitle: { fontSize: 13.5, fontWeight: '800', color: colors.ink, lineHeight: 18 },
  articleSummary: { fontSize: 11, color: colors.inkSoft, lineHeight: 15.5, marginTop: 1 },
  articleMeta: { fontSize: 9.5, color: colors.inkFaint, fontWeight: '500' },
  footerNote: { fontSize: 10, color: colors.inkFaint, textAlign: 'center' },
});
