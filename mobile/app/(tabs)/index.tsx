import React, { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';

import CalorieRing from '../../components/CalorieRing';
import MacroBar from '../../components/MacroBar';
import FoodCard from '../../components/FoodCard';

import {
  getFoodEntriesByDate, getDailyTotals, deleteFoodEntry,
  FoodEntry, DailyTotals,
} from '../../store/database';
import { theme, DAILY_GOALS, MEAL_CONFIG, MealType } from '../../constants/theme';
import { toDateString } from '../../utils/api';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

const ZERO_TOTALS: DailyTotals = {
  date: '', calories: 0, protein_g: 0, carbs_g: 0,
  fat_g: 0, fiber_g: 0, sugar_g: 0, sodium_mg: 0, entry_count: 0,
};

export default function TodayScreen() {
  const today = toDateString();
  const router = useRouter();

  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [totals, setTotals] = useState<DailyTotals>(ZERO_TOTALS);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    setEntries(getFoodEntriesByDate(today));
    setTotals(getDailyTotals(today));
  }, [today]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
    setRefreshing(false);
  }, [load]);

  const handleDelete = (id: number) => {
    deleteFoodEntry(id);
    load();
  };

  const mealEntries = (mt: MealType) => entries.filter(e => e.meal_type === mt);
  const mealCalories = (mt: MealType) =>
    mealEntries(mt).reduce((s, e) => s + e.calories, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
      >
        {/* ── Header ─────────────────────────────────── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{greeting()}</Text>
            <Text style={styles.date}>{formatDate(new Date())}</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/scan')}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* ── Calorie summary card ────────────────────── */}
        <View style={styles.summaryCard}>
          <CalorieRing consumed={totals.calories} goal={DAILY_GOALS.calories} size={160} />

          <View style={styles.goalRow}>
            <GoalChip label="Goal" value={`${DAILY_GOALS.calories.toLocaleString()} kcal`} />
            <GoalChip label="Meals" value={`${entries.length}`} />
            <GoalChip label="Sodium" value={`${Math.round(totals.sodium_mg)} mg`} />
          </View>
        </View>

        {/* ── Macro bars ─────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Macros</Text>
          <MacroBar label="Protein" value={totals.protein_g} goal={DAILY_GOALS.protein_g} color={theme.colors.protein} />
          <MacroBar label="Carbs"   value={totals.carbs_g}   goal={DAILY_GOALS.carbs_g}   color={theme.colors.carbs} />
          <MacroBar label="Fat"     value={totals.fat_g}     goal={DAILY_GOALS.fat_g}     color={theme.colors.fat} />
          <MacroBar label="Fiber"   value={totals.fiber_g}   goal={DAILY_GOALS.fiber_g}   color={theme.colors.fiber} />
        </View>

        {/* ── Meal sections ──────────────────────────── */}
        {(Object.keys(MEAL_CONFIG) as MealType[]).map(mt => {
          const cfg = MEAL_CONFIG[mt];
          const items = mealEntries(mt);
          const kcal = mealCalories(mt);
          return (
            <View key={mt} style={styles.mealSection}>
              {/* Meal header */}
              <View style={styles.mealHeader}>
                <View style={[styles.mealIconBox, { backgroundColor: cfg.color + '22' }]}>
                  <Ionicons name={cfg.icon as any} size={16} color={cfg.color} />
                </View>
                <View style={styles.mealLabelWrap}>
                  <Text style={styles.mealLabel}>{cfg.label}</Text>
                  <Text style={styles.mealTime}>{cfg.time}</Text>
                </View>
                {kcal > 0 && (
                  <Text style={[styles.mealKcal, { color: cfg.color }]}>
                    {Math.round(kcal)} kcal
                  </Text>
                )}
                <TouchableOpacity
                  style={styles.mealAddBtn}
                  onPress={() => router.push('/scan')}
                >
                  <Ionicons name="add" size={18} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>

              {/* Entries */}
              {items.length === 0 ? (
                <TouchableOpacity style={styles.emptyMeal} onPress={() => router.push('/scan')}>
                  <Ionicons name="camera-outline" size={16} color={theme.colors.textMuted} />
                  <Text style={styles.emptyText}>Tap to log {cfg.label.toLowerCase()}</Text>
                </TouchableOpacity>
              ) : (
                items.map(entry => (
                  <FoodCard key={entry.id} entry={entry} onDelete={() => handleDelete(entry.id)} />
                ))
              )}
            </View>
          );
        })}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function GoalChip({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.goalChip}>
      <Text style={styles.goalChipValue}>{value}</Text>
      <Text style={styles.goalChipLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { flex: 1 },
  content: { padding: theme.spacing.md, gap: 12 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  greeting: {
    fontSize: theme.font.sizes.xl,
    fontWeight: '700',
    color: theme.colors.text,
  },
  date: {
    fontSize: theme.font.sizes.sm,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadow.md,
  },

  summaryCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.xl,
    padding: 24,
    alignItems: 'center',
    gap: 20,
    ...theme.shadow.md,
  },
  goalRow: {
    flexDirection: 'row',
    gap: 12,
  },
  goalChip: {
    flex: 1,
    backgroundColor: theme.colors.cardAlt,
    borderRadius: theme.radius.md,
    padding: 10,
    alignItems: 'center',
  },
  goalChipValue: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  goalChipLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },

  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: 16,
    ...theme.shadow.sm,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 14,
  },

  mealSection: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    ...theme.shadow.sm,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  mealIconBox: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mealLabelWrap: { flex: 1 },
  mealLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  mealTime: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginTop: 1,
  },
  mealKcal: {
    fontSize: 13,
    fontWeight: '600',
  },
  mealAddBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyMeal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textMuted,
  },
});
