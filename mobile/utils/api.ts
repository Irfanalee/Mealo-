// Set EXPO_PUBLIC_API_URL in your .env to point to your Go backend.
// For Android emulator use http://10.0.2.2:8080
// For iOS simulator or real device on same WiFi use your machine's LAN IP e.g. http://192.168.1.X:8080
const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

export interface FoodItem {
  name: string;
  portion_grams: number;
  portion_description: string;
}

export interface FoodAnalysis {
  food_name: string;
  cuisine_type: string;
  items: FoodItem[];
  nutrition_total: {
    calories: number;
    protein_g: number;
    carbohydrates_g: number;
    fat_g: number;
    fiber_g: number;
    sugar_g: number;
    sodium_mg: number;
  };
  confidence: 'high' | 'medium' | 'low';
  notes: string;
}

export interface LabelNutrition {
  calories: number;
  protein_g: number;
  carbohydrates_g: number;
  fat_g: number;
  saturated_fat_g: number | null;
  trans_fat_g: number | null;
  fiber_g: number | null;
  sugar_g: number | null;
  sodium_mg: number | null;
}

export interface LabelAnalysis {
  product_name: string;
  serving_size: string;
  servings_per_container: number | null;
  nutrition_per_serving: LabelNutrition;
  confidence: 'high' | 'medium' | 'low';
  notes: string;
}

async function post<T>(path: string, body: object): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const json = await res.json();

  if (!res.ok) {
    throw new Error(json.error ?? `Request failed with status ${res.status}`);
  }

  return json as T;
}

export function analyzeFood(imageBase64: string, mediaType = 'image/jpeg'): Promise<FoodAnalysis> {
  return post<FoodAnalysis>('/analyze/food', { image_base64: imageBase64, media_type: mediaType });
}

export function analyzeLabel(imageBase64: string, mediaType = 'image/jpeg'): Promise<LabelAnalysis> {
  return post<LabelAnalysis>('/analyze/label', { image_base64: imageBase64, media_type: mediaType });
}

export function toDateString(date = new Date()): string {
  return date.toISOString().split('T')[0];
}

export function formatCalories(val: number): string {
  return Math.round(val).toLocaleString();
}

export function roundMacro(val: number): number {
  return Math.round(val * 10) / 10;
}
