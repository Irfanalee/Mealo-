import React, { useState } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView,
  StyleSheet, ActivityIndicator, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { theme, MEAL_CONFIG, MealType } from '../constants/theme';
import type { FoodAnalysis, LabelAnalysis } from '../utils/api';

type AnalysisResult = FoodAnalysis | LabelAnalysis;

interface Props {
  visible: boolean;
  mode: 'food' | 'label';
  result: AnalysisResult | null;
  imageUri: string | null;
  loading: boolean;
  error: string | null;
  onConfirm: (mealType: MealType) => void;
  onRetake: () => void;
  onClose: () => void;
}

function isFoodAnalysis(r: AnalysisResult): r is FoodAnalysis {
  return 'food_name' in r;
}

const CONFIDENCE_COLOR = {
  high:   theme.colors.success,
  medium: theme.colors.warning,
  low:    theme.colors.error,
};

export default function NutritionModal({
  visible, mode, result, imageUri, loading, error, onConfirm, onRetake, onClose,
}: Props) {
  const [selectedMeal, setSelectedMeal] = useState<MealType>('lunch');

  const nutrition = result
    ? isFoodAnalysis(result)
      ? result.nutrition_total
      : (() => {
          const n = result.nutrition_per_serving;
          return {
            calories: n.calories,
            protein_g: n.protein_g,
            carbohydrates_g: n.carbohydrates_g,
            fat_g: n.fat_g,
            fiber_g: n.fiber_g ?? 0,
            sugar_g: n.sugar_g ?? 0,
            sodium_mg: n.sodium_mg ?? 0,
          };
        })()
    : null;

  const title = result
    ? isFoodAnalysis(result) ? result.food_name : result.product_name
    : '';

  const subtitle = result
    ? isFoodAnalysis(result) ? result.cuisine_type : result.serving_size
    : '';

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        {/* Handle bar */}
        <View style={styles.handle} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close" size={22} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {mode === 'food' ? 'Food Analysis' : 'Nutrition Label'}
          </Text>
          <View style={{ width: 22 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          {/* Loading */}
          {loading && (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Analysing with Claude AI...</Text>
            </View>
          )}

          {/* Error */}
          {!loading && error && (
            <View style={styles.center}>
              <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retakeBtn} onPress={onRetake}>
                <Text style={styles.retakeBtnText}>Try again</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Results */}
          {!loading && !error && result && nutrition && (
            <>
              {/* Food image */}
              {imageUri && (
                <Image source={{ uri: imageUri }} style={styles.foodImage} resizeMode="cover" />
              )}

              {/* Name + confidence */}
              <View style={styles.titleSection}>
                <Text style={styles.foodName}>{title}</Text>
                {subtitle ? <Text style={styles.cuisine}>{subtitle}</Text> : null}
                <View style={[styles.confidenceBadge, { backgroundColor: CONFIDENCE_COLOR[result.confidence] + '20' }]}>
                  <View style={[styles.confidenceDot, { backgroundColor: CONFIDENCE_COLOR[result.confidence] }]} />
                  <Text style={[styles.confidenceText, { color: CONFIDENCE_COLOR[result.confidence] }]}>
                    {result.confidence} confidence
                  </Text>
                </View>
              </View>

              {/* Calorie hero */}
              <LinearGradient
                colors={[theme.colors.primary, theme.colors.primaryDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.calorieBanner}
              >
                <Text style={styles.calorieNumber}>{Math.round(nutrition.calories)}</Text>
                <Text style={styles.calorieLabel}>Calories (kcal)</Text>
              </LinearGradient>

              {/* Macro grid */}
              <View style={styles.macroGrid}>
                <MacroTile label="Protein"  value={nutrition.protein_g}       unit="g" color={theme.colors.protein} />
                <MacroTile label="Carbs"    value={nutrition.carbohydrates_g} unit="g" color={theme.colors.carbs} />
                <MacroTile label="Fat"      value={nutrition.fat_g}           unit="g" color={theme.colors.fat} />
                <MacroTile label="Fiber"    value={nutrition.fiber_g}         unit="g" color={theme.colors.fiber} />
                <MacroTile label="Sugar"    value={nutrition.sugar_g}         unit="g" color={theme.colors.sugar} />
                <MacroTile label="Sodium"   value={nutrition.sodium_mg}       unit="mg" color={theme.colors.textSecondary} />
              </View>

              {/* Items breakdown (food only) */}
              {isFoodAnalysis(result) && result.items.length > 0 && (
                <View style={styles.itemsSection}>
                  <Text style={styles.sectionTitle}>Items identified</Text>
                  {result.items.map((item, i) => (
                    <View key={i} style={styles.itemRow}>
                      <View style={styles.itemDot} />
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemPortion}>{item.portion_description}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Notes */}
              {result.notes ? (
                <View style={styles.notesBox}>
                  <Ionicons name="information-circle-outline" size={14} color={theme.colors.textSecondary} />
                  <Text style={styles.notesText}>{result.notes}</Text>
                </View>
              ) : null}

              {/* Meal type selector */}
              <Text style={styles.sectionTitle}>Add to meal</Text>
              <View style={styles.mealRow}>
                {(Object.keys(MEAL_CONFIG) as MealType[]).map(mt => {
                  const cfg = MEAL_CONFIG[mt];
                  const active = selectedMeal === mt;
                  return (
                    <TouchableOpacity
                      key={mt}
                      onPress={() => setSelectedMeal(mt)}
                      style={[styles.mealChip, active && { backgroundColor: cfg.color + '20', borderColor: cfg.color }]}
                    >
                      <Ionicons
                        name={cfg.icon as any}
                        size={16}
                        color={active ? cfg.color : theme.colors.textSecondary}
                      />
                      <Text style={[styles.mealChipText, active && { color: cfg.color, fontWeight: '600' }]}>
                        {cfg.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}
        </ScrollView>

        {/* Bottom actions */}
        {!loading && !error && result && (
          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.retakeOutline} onPress={onRetake}>
              <Ionicons name="camera-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.retakeOutlineText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmBtn} onPress={() => onConfirm(selectedMeal)}>
              <Text style={styles.confirmText}>Add to Journal</Text>
              <Ionicons name="checkmark" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
}

function MacroTile({ label, value, unit, color }: { label: string; value: number; unit: string; color: string }) {
  return (
    <View style={[styles.macroTile, { borderLeftColor: color }]}>
      <Text style={[styles.macroValue, { color }]}>
        {unit === 'mg' ? Math.round(value) : (Math.round(value * 10) / 10)}{unit}
      </Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
  },
  scroll: {
    padding: 20,
    paddingBottom: 120,
  },
  center: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 16,
  },
  loadingText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 280,
  },
  retakeBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: theme.colors.primaryLight,
    borderRadius: theme.radius.full,
  },
  retakeBtnText: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  foodImage: {
    width: '100%',
    height: 200,
    borderRadius: theme.radius.lg,
    marginBottom: 16,
    backgroundColor: theme.colors.border,
  },
  titleSection: {
    marginBottom: 16,
  },
  foodName: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 4,
  },
  cuisine: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: 8,
  },
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
  },
  confidenceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '500',
  },
  calorieBanner: {
    borderRadius: theme.radius.lg,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  calorieNumber: {
    fontSize: 40,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -1,
  },
  calorieLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  macroTile: {
    flex: 1,
    minWidth: '28%',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    padding: 12,
    borderLeftWidth: 3,
    ...theme.shadow.sm,
  },
  macroValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  macroLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  itemsSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
    gap: 8,
  },
  itemDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  itemName: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.text,
  },
  itemPortion: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  notesBox: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: theme.colors.cardAlt,
    borderRadius: theme.radius.sm,
    padding: 10,
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  notesText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  mealRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  mealChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  mealChipText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingBottom: 36,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  retakeOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
  },
  retakeOutlineText: {
    fontSize: 15,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
