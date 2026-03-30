import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import Svg, { Rect, Line, Text as SvgText, G } from 'react-native-svg';

import { getWeeklyTotals, DailyTotals } from '../../store/database';
import { theme, DAILY_GOALS } from '../../constants/theme';
import { toDateString } from '../../utils/api';

const { width: SCREEN_W } = Dimensions.get('window');
const CHART_W = SCREEN_W - 32 - 32; // screen - horizontal padding - card padding
const CHART_H = 140;
const BAR_COUNT = 7;
const BAR_AREA_W = CHART_W / BAR_COUNT;
const BAR_W = BAR_AREA_W * 0.5;

function getLast7Days(): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return toDateString(d);
  });
}

function dayLabel(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
}

function formatDateHeader(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long', month: 'short', day: 'numeric',
  });
}

function MacroDonut({
  protein, carbs, fat, size = 80,
}: { protein: number; carbs: number; fat: number; size?: number }) {
  const total = protein + carbs + fat || 1;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.38;
  const strokeW = size * 0.14;
  const circ = 2 * Math.PI * r;

  const segments = [
    { value: protein, color: theme.colors.protein },
    { value: carbs,   color: theme.colors.carbs },
    { value: fat,     color: theme.colors.fat },
  ];

  let offset = 0;
  const arcs = segments.map(seg => {
    const dash = (seg.value / total) * circ;
    const gap = circ - dash;
    const arc = { dash, gap, offset, color: seg.color };
    offset += dash;
    return arc;
  });

  return (
    <Svg width={size} height={size}>
      {arcs.map((arc, i) => (
        <React.Fragment key={i}>
          {arc.dash > 0 && (
            <Svg.Circle
              cx={cx} cy={cy} r={r}
              fill="none"
              stroke={arc.color}
              strokeWidth={strokeW}
              strokeDasharray={`${arc.dash} ${arc.gap}`}
              strokeDashoffset={-arc.offset + circ / 4}
            />
          )}
        </React.Fragment>
      ))}
    </Svg>
  );
}

interface BarChartProps {
  data: Array<{ date: string; calories: number }>;
  goal: number;
  today: string;
}

function CalorieBarChart({ data, goal, today }: BarChartProps) {
  const maxVal = Math.max(...data.map(d => d.calories), goal, 100);
  const goalY = CHART_H - (goal / maxVal) * CHART_H;

  return (
    <Svg width={CHART_W} height={CHART_H + 24}>
      {/* Goal line */}
      <Line
        x1={0} y1={goalY}
        x2={CHART_W} y2={goalY}
        stroke={theme.colors.primary + '40'}
        strokeWidth={1}
        strokeDasharray="4 3"
      />

      {/* Bars */}
      {data.map((d, i) => {
        const barH = Math.max((d.calories / maxVal) * CHART_H, d.calories > 0 ? 4 : 0);
        const x = i * BAR_AREA_W + (BAR_AREA_W - BAR_W) / 2;
        const y = CHART_H - barH;
        const isToday = d.date === today;
        const isOver = d.calories > goal;
        const color = d.calories === 0
          ? theme.colors.border
          : isOver
          ? theme.colors.warning
          : isToday
          ? theme.colors.primary
          : theme.colors.primary + '60';

        return (
          <G key={d.date}>
            <Rect
              x={x} y={y}
              width={BAR_W} height={barH}
              rx={4}
              fill={color}
            />
            <SvgText
              x={x + BAR_W / 2} y={CHART_H + 16}
              fontSize="10"
              fill={isToday ? theme.colors.primary : theme.colors.textSecondary}
              fontWeight={isToday ? '700' : '400'}
              textAnchor="middle"
            >
              {dayLabel(d.date)}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

export default function HistoryScreen() {
  const today = toDateString();
  const [selectedRange, setSelectedRange] = useState<'week' | 'month'>('week');
  const [weekData, setWeekData] = useState<DailyTotals[]>([]);
  const days = getLast7Days();

  useFocusEffect(useCallback(() => {
    const start = days[0];
    const end = days[days.length - 1];
    const data = getWeeklyTotals(start, end);
    setWeekData(data);
  }, []));

  // Fill in missing days with zeros
  const filledData = days.map(d => {
    const found = weekData.find(w => w.date === d);
    return found ?? {
      date: d, calories: 0, protein_g: 0, carbs_g: 0,
      fat_g: 0, fiber_g: 0, sugar_g: 0, sodium_mg: 0, entry_count: 0,
    };
  });

  const totalDaysLogged = filledData.filter(d => d.calories > 0).length;
  const avgCalories = totalDaysLogged > 0
    ? filledData.reduce((s, d) => s + d.calories, 0) / totalDaysLogged
    : 0;
  const totalProtein = filledData.reduce((s, d) => s + d.protein_g, 0);
  const totalCarbs = filledData.reduce((s, d) => s + d.carbs_g, 0);
  const totalFat = filledData.reduce((s, d) => s + d.fat_g, 0);

  const streak = (() => {
    let s = 0;
    for (let i = filledData.length - 1; i >= 0; i--) {
      if (filledData[i].calories > 0) s++;
      else break;
    }
    return s;
  })();

  const todayData = filledData.find(d => d.date === today);
  const chartData = filledData.map(d => ({ date: d.date, calories: d.calories }));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <Text style={styles.title}>History</Text>
          <Text style={styles.subtitle}>Last 7 days</Text>
        </View>

        {/* ── Quick stats ── */}
        <View style={styles.statsRow}>
          <StatCard
            icon="flame-outline"
            iconColor={theme.colors.protein}
            value={Math.round(avgCalories).toLocaleString()}
            unit="kcal"
            label="Daily avg"
          />
          <StatCard
            icon="checkmark-circle-outline"
            iconColor={theme.colors.success}
            value={`${totalDaysLogged}/7`}
            unit=""
            label="Days logged"
          />
          <StatCard
            icon="trending-up-outline"
            iconColor={theme.colors.primary}
            value={`${streak}`}
            unit="day"
            label="Streak"
          />
        </View>

        {/* ── Calorie bar chart ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Calories this week</Text>
            <View style={styles.goalTag}>
              <Text style={styles.goalTagText}>Goal {DAILY_GOALS.calories.toLocaleString()} kcal</Text>
            </View>
          </View>
          <CalorieBarChart data={chartData} goal={DAILY_GOALS.calories} today={today} />

          {/* Legend */}
          <View style={styles.legendRow}>
            <LegendDot color={theme.colors.primary} label="On track" />
            <LegendDot color={theme.colors.warning} label="Over goal" />
            <LegendDot color={theme.colors.border}  label="No data" />
          </View>
        </View>

        {/* ── Weekly macro summary ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>7-day macro split</Text>
          <View style={styles.macroSummaryRow}>
            <MacroDonut protein={totalProtein} carbs={totalCarbs} fat={totalFat} size={90} />
            <View style={styles.macroLegend}>
              <MacroLegendRow color={theme.colors.protein} label="Protein" value={totalProtein} />
              <MacroLegendRow color={theme.colors.carbs}   label="Carbs"   value={totalCarbs} />
              <MacroLegendRow color={theme.colors.fat}     label="Fat"     value={totalFat} />
            </View>
          </View>
        </View>

        {/* ── Day-by-day breakdown ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Daily breakdown</Text>
          {[...filledData].reverse().map(day => (
            <DayRow key={day.date} day={day} isToday={day.date === today} />
          ))}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  icon, iconColor, value, unit, label,
}: { icon: string; iconColor: string; value: string; unit: string; label: string }) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon as any} size={20} color={iconColor} />
      <Text style={styles.statValue}>
        {value}
        {unit ? <Text style={styles.statUnit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

function MacroLegendRow({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <View style={styles.macroLegendRow}>
      <View style={[styles.macroLegendDot, { backgroundColor: color }]} />
      <Text style={styles.macroLegendLabel}>{label}</Text>
      <Text style={[styles.macroLegendValue, { color }]}>{Math.round(value)}g</Text>
    </View>
  );
}

function DayRow({ day, isToday }: { day: DailyTotals; isToday: boolean }) {
  const hasData = day.calories > 0;
  const pct = Math.min((day.calories / DAILY_GOALS.calories) * 100, 100);

  return (
    <View style={[styles.dayRow, isToday && styles.dayRowToday]}>
      <View style={styles.dayLeft}>
        <Text style={[styles.dayName, isToday && { color: theme.colors.primary }]}>
          {isToday ? 'Today' : dayLabel(day.date)}
        </Text>
        <Text style={styles.dayDate}>
          {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </Text>
      </View>

      {hasData ? (
        <View style={styles.dayRight}>
          <View style={styles.dayBar}>
            <View
              style={[
                styles.dayBarFill,
                {
                  width: `${pct}%`,
                  backgroundColor: day.calories > DAILY_GOALS.calories
                    ? theme.colors.warning
                    : theme.colors.primary,
                },
              ]}
            />
          </View>
          <Text style={styles.dayKcal}>{Math.round(day.calories).toLocaleString()} kcal</Text>
        </View>
      ) : (
        <Text style={styles.dayEmpty}>Not logged</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12 },

  header: { marginBottom: 4 },
  title: { fontSize: 24, fontWeight: '700', color: theme.colors.text },
  subtitle: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 },

  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    ...theme.shadow.sm,
  },
  statValue: { fontSize: 18, fontWeight: '700', color: theme.colors.text },
  statUnit: { fontSize: 12, fontWeight: '400', color: theme.colors.textSecondary },
  statLabel: { fontSize: 11, color: theme.colors.textSecondary },

  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: 16,
    ...theme.shadow.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 12,
  },
  goalTag: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.full,
  },
  goalTagText: { fontSize: 11, color: theme.colors.primary, fontWeight: '500' },

  legendRow: { flexDirection: 'row', gap: 16, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, color: theme.colors.textSecondary },

  macroSummaryRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  macroLegend: { flex: 1, gap: 8 },
  macroLegendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  macroLegendDot: { width: 8, height: 8, borderRadius: 4 },
  macroLegendLabel: { flex: 1, fontSize: 13, color: theme.colors.textSecondary },
  macroLegendValue: { fontSize: 14, fontWeight: '700' },

  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
    gap: 12,
  },
  dayRowToday: {
    backgroundColor: theme.colors.primaryLight,
    marginHorizontal: -16,
    paddingHorizontal: 16,
    borderRadius: theme.radius.md,
  },
  dayLeft: { width: 52 },
  dayName: { fontSize: 13, fontWeight: '600', color: theme.colors.text },
  dayDate: { fontSize: 11, color: theme.colors.textSecondary },
  dayRight: { flex: 1, gap: 4 },
  dayBar: {
    height: 5,
    backgroundColor: theme.colors.border,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
  },
  dayBarFill: { height: '100%', borderRadius: theme.radius.full },
  dayKcal: { fontSize: 12, fontWeight: '600', color: theme.colors.text, textAlign: 'right' },
  dayEmpty: { flex: 1, fontSize: 12, color: theme.colors.textMuted, textAlign: 'right' },
});
