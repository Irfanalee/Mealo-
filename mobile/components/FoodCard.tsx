import React, { useState } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, Alert, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme, MEAL_CONFIG } from '../constants/theme';
import type { FoodEntry } from '../store/database';

interface Props {
  entry: FoodEntry;
  onDelete?: () => void;
}

export default function FoodCard({ entry, onDelete }: Props) {
  const [expanded, setExpanded] = useState(false);
  const mealCfg = MEAL_CONFIG[entry.meal_type];

  const handleDelete = () => {
    Alert.alert('Remove Entry', `Remove "${entry.food_name}" from your journal?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onDelete },
    ]);
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setExpanded(v => !v)}
        style={styles.main}
      >
        {/* Left: image or icon */}
        <View style={[styles.iconBox, { backgroundColor: mealCfg.color + '22' }]}>
          {entry.image_uri ? (
            <Image source={{ uri: entry.image_uri }} style={styles.image} />
          ) : (
            <Ionicons name="restaurant-outline" size={20} color={mealCfg.color} />
          )}
        </View>

        {/* Center: name + cuisine */}
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{entry.food_name}</Text>
          <Text style={styles.meta}>
            {entry.cuisine_type ? `${entry.cuisine_type}  ·  ` : ''}
            {Math.round(entry.calories)} kcal
          </Text>
        </View>

        {/* Right: expand + delete */}
        <View style={styles.actions}>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={theme.colors.textSecondary}
          />
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={styles.expanded}>
          <View style={styles.macroRow}>
            <MacroChip label="Protein" value={entry.protein_g} color={theme.colors.protein} />
            <MacroChip label="Carbs"   value={entry.carbs_g}   color={theme.colors.carbs} />
            <MacroChip label="Fat"     value={entry.fat_g}     color={theme.colors.fat} />
            <MacroChip label="Fiber"   value={entry.fiber_g}   color={theme.colors.fiber} />
          </View>
          {entry.notes ? (
            <Text style={styles.notes}>{entry.notes}</Text>
          ) : null}
          {onDelete && (
            <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={14} color={theme.colors.error} />
              <Text style={styles.deleteText}>Remove</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

function MacroChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: color + '18' }]}>
      <Text style={[styles.chipValue, { color }]}>{Math.round(value * 10) / 10}g</Text>
      <Text style={styles.chipLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    marginBottom: 8,
    overflow: 'hidden',
    ...theme.shadow.sm,
  },
  main: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    width: 42,
    height: 42,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 2,
  },
  meta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  actions: {
    padding: 4,
  },
  expanded: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
    padding: 12,
    paddingTop: 10,
  },
  macroRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
    alignItems: 'center',
    minWidth: 60,
  },
  chipValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  chipLabel: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 1,
  },
  notes: {
    marginTop: 8,
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 4,
    alignSelf: 'flex-end',
  },
  deleteText: {
    fontSize: 12,
    color: theme.colors.error,
    fontWeight: '500',
  },
});
