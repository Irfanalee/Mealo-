import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Alert, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';

import NutritionModal from '../../components/NutritionModal';
import { theme, MealType } from '../../constants/theme';
import { analyzeFood, analyzeLabel, FoodAnalysis, LabelAnalysis } from '../../utils/api';
import { addFoodEntry } from '../../store/database';
import { toDateString } from '../../utils/api';

type ScanMode = 'food' | 'label';
type AnalysisResult = FoodAnalysis | LabelAnalysis;

function isFoodAnalysis(r: AnalysisResult): r is FoodAnalysis {
  return 'food_name' in r;
}

export default function ScanScreen() {
  const router = useRouter();

  const [mode, setMode] = useState<ScanMode>('food');
  const [modalVisible, setModalVisible] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCamera = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Camera access is needed to scan food.');
      return;
    }

    const picked = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.75,
      base64: true,
      exif: false,
    });

    if (picked.canceled || !picked.assets[0].base64) return;

    await runAnalysis(picked.assets[0].uri, picked.assets[0].base64);
  }, [mode]);

  const openGallery = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Photo library access is needed.');
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
      base64: true,
      exif: false,
    });

    if (picked.canceled || !picked.assets[0].base64) return;

    await runAnalysis(picked.assets[0].uri, picked.assets[0].base64);
  }, [mode]);

  const runAnalysis = async (uri: string, base64: string) => {
    setImageUri(uri);
    setResult(null);
    setError(null);
    setLoading(true);
    setModalVisible(true);

    try {
      const data = mode === 'food'
        ? await analyzeFood(base64)
        : await analyzeLabel(base64);
      setResult(data);
    } catch (err: any) {
      setError(err.message ?? 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = (mealType: MealType) => {
    if (!result) return;

    const today = toDateString();
    const nutrition = isFoodAnalysis(result)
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
        })();

    addFoodEntry({
      date: today,
      meal_type: mealType,
      food_name: isFoodAnalysis(result) ? result.food_name : result.product_name,
      cuisine_type: isFoodAnalysis(result) ? result.cuisine_type : 'Packaged',
      calories: nutrition.calories,
      protein_g: nutrition.protein_g,
      carbs_g: nutrition.carbohydrates_g,
      fat_g: nutrition.fat_g,
      fiber_g: nutrition.fiber_g,
      sugar_g: nutrition.sugar_g,
      sodium_mg: nutrition.sodium_mg,
      image_uri: imageUri,
      notes: result.notes || null,
    });

    setModalVisible(false);
    router.replace('/');
  };

  const handleRetake = () => {
    setModalVisible(false);
    setResult(null);
    setError(null);
    setImageUri(null);
  };

  const handleClose = () => {
    setModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Scan</Text>
        <Text style={styles.subtitle}>Photograph your food or a nutrition label</Text>
      </View>

      {/* Mode toggle */}
      <View style={styles.modeToggle}>
        <ModeButton
          icon="restaurant-outline"
          label="Food Photo"
          description="Identify dish & estimate nutrition"
          active={mode === 'food'}
          onPress={() => setMode('food')}
          activeColor={theme.colors.primary}
        />
        <ModeButton
          icon="barcode-outline"
          label="Nutrition Label"
          description="Scan packaged food label"
          active={mode === 'label'}
          onPress={() => setMode('label')}
          activeColor={theme.colors.carbs}
        />
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        {/* Camera button */}
        <TouchableOpacity onPress={openCamera} activeOpacity={0.85}>
          <LinearGradient
            colors={
              mode === 'food'
                ? [theme.colors.primary, theme.colors.primaryDark]
                : [theme.colors.carbs, '#35a89e']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cameraBtn}
          >
            <Ionicons name="camera" size={36} color="#fff" />
            <Text style={styles.cameraBtnText}>Take Photo</Text>
            <Text style={styles.cameraBtnSub}>
              {mode === 'food' ? 'Point camera at your food' : 'Point at the nutrition facts panel'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Gallery button */}
        <TouchableOpacity style={styles.galleryBtn} onPress={openGallery}>
          <Ionicons name="images-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.galleryBtnText}>Choose from Gallery</Text>
        </TouchableOpacity>
      </View>

      {/* Tips */}
      <View style={styles.tips}>
        <Text style={styles.tipsTitle}>Tips for best results</Text>
        <TipRow icon="sunny-outline"  text="Good lighting helps AI identify food accurately" />
        <TipRow icon="expand-outline" text="Include the whole plate / entire label in frame" />
        <TipRow icon="eye-outline"    text="Keep image in focus and avoid blurry shots" />
        {mode === 'food' && (
          <TipRow icon="globe-outline" text="Works with Indian, Pakistani, Chinese, Italian & more" />
        )}
      </View>

      {/* Results Modal */}
      <NutritionModal
        visible={modalVisible}
        mode={mode}
        result={result}
        imageUri={imageUri}
        loading={loading}
        error={error}
        onConfirm={handleConfirm}
        onRetake={handleRetake}
        onClose={handleClose}
      />
    </SafeAreaView>
  );
}

function ModeButton({
  icon, label, description, active, onPress, activeColor,
}: {
  icon: string; label: string; description: string;
  active: boolean; onPress: () => void; activeColor: string;
}) {
  return (
    <TouchableOpacity
      style={[styles.modeBtn, active && { borderColor: activeColor, backgroundColor: activeColor + '10' }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons
        name={icon as any}
        size={22}
        color={active ? activeColor : theme.colors.textSecondary}
      />
      <Text style={[styles.modeBtnLabel, active && { color: activeColor }]}>{label}</Text>
      <Text style={styles.modeBtnDesc}>{description}</Text>
    </TouchableOpacity>
  );
}

function TipRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.tipRow}>
      <Ionicons name={icon as any} size={14} color={theme.colors.textSecondary} />
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  title: {
    fontSize: theme.font.sizes.xxl,
    fontWeight: '700',
    color: theme.colors.text,
  },
  subtitle: {
    fontSize: theme.font.sizes.sm,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },

  modeToggle: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  modeBtn: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    ...theme.shadow.sm,
  },
  modeBtnLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  modeBtnDesc: {
    fontSize: 11,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },

  actions: {
    paddingHorizontal: theme.spacing.md,
    gap: 12,
    marginBottom: theme.spacing.lg,
  },
  cameraBtn: {
    borderRadius: theme.radius.xl,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    ...theme.shadow.lg,
  },
  cameraBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  cameraBtnSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
  },
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    ...theme.shadow.sm,
  },
  galleryBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.primary,
  },

  tips: {
    marginHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: 16,
    ...theme.shadow.sm,
  },
  tipsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
});
