import * as SQLite from 'expo-sqlite';
import type { MealType } from '../constants/theme';

export type { MealType };

export interface FoodEntry {
  id: number;
  date: string;           // YYYY-MM-DD
  meal_type: MealType;
  food_name: string;
  cuisine_type: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  sugar_g: number;
  sodium_mg: number;
  image_uri: string | null;
  notes: string | null;
  created_at: string;
}

export interface DailyTotals {
  date: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  sugar_g: number;
  sodium_mg: number;
  entry_count: number;
}

let _db: SQLite.SQLiteDatabase | null = null;

function db(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync('mealo.db');
    _db.execSync(`
      CREATE TABLE IF NOT EXISTS food_entries (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        date        TEXT    NOT NULL,
        meal_type   TEXT    NOT NULL,
        food_name   TEXT    NOT NULL,
        cuisine_type TEXT   NOT NULL DEFAULT '',
        calories    REAL    NOT NULL DEFAULT 0,
        protein_g   REAL    NOT NULL DEFAULT 0,
        carbs_g     REAL    NOT NULL DEFAULT 0,
        fat_g       REAL    NOT NULL DEFAULT 0,
        fiber_g     REAL    NOT NULL DEFAULT 0,
        sugar_g     REAL    NOT NULL DEFAULT 0,
        sodium_mg   REAL    NOT NULL DEFAULT 0,
        image_uri   TEXT,
        notes       TEXT,
        created_at  TEXT    NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_food_entries_date ON food_entries(date);
    `);
  }
  return _db;
}

export function addFoodEntry(entry: Omit<FoodEntry, 'id' | 'created_at'>): number {
  const result = db().runSync(
    `INSERT INTO food_entries
       (date, meal_type, food_name, cuisine_type,
        calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg,
        image_uri, notes, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      entry.date, entry.meal_type, entry.food_name, entry.cuisine_type,
      entry.calories, entry.protein_g, entry.carbs_g, entry.fat_g,
      entry.fiber_g, entry.sugar_g, entry.sodium_mg,
      entry.image_uri ?? null, entry.notes ?? null,
      new Date().toISOString(),
    ],
  );
  return result.lastInsertRowId;
}

export function getFoodEntriesByDate(date: string): FoodEntry[] {
  return db().getAllSync<FoodEntry>(
    'SELECT * FROM food_entries WHERE date = ? ORDER BY created_at ASC',
    [date],
  );
}

export function deleteFoodEntry(id: number): void {
  db().runSync('DELETE FROM food_entries WHERE id = ?', [id]);
}

export function getDailyTotals(date: string): DailyTotals {
  const row = db().getFirstSync<DailyTotals>(
    `SELECT
       date,
       COALESCE(SUM(calories), 0)  AS calories,
       COALESCE(SUM(protein_g), 0) AS protein_g,
       COALESCE(SUM(carbs_g),  0)  AS carbs_g,
       COALESCE(SUM(fat_g),    0)  AS fat_g,
       COALESCE(SUM(fiber_g),  0)  AS fiber_g,
       COALESCE(SUM(sugar_g),  0)  AS sugar_g,
       COALESCE(SUM(sodium_mg),0)  AS sodium_mg,
       COUNT(*)                    AS entry_count
     FROM food_entries WHERE date = ?`,
    [date],
  );
  return row ?? {
    date,
    calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0,
    fiber_g: 0, sugar_g: 0, sodium_mg: 0, entry_count: 0,
  };
}

export function getWeeklyTotals(startDate: string, endDate: string): DailyTotals[] {
  return db().getAllSync<DailyTotals>(
    `SELECT
       date,
       COALESCE(SUM(calories), 0)  AS calories,
       COALESCE(SUM(protein_g), 0) AS protein_g,
       COALESCE(SUM(carbs_g),  0)  AS carbs_g,
       COALESCE(SUM(fat_g),    0)  AS fat_g,
       COALESCE(SUM(fiber_g),  0)  AS fiber_g,
       COALESCE(SUM(sugar_g),  0)  AS sugar_g,
       COALESCE(SUM(sodium_mg),0)  AS sodium_mg,
       COUNT(*)                    AS entry_count
     FROM food_entries
     WHERE date >= ? AND date <= ?
     GROUP BY date
     ORDER BY date ASC`,
    [startDate, endDate],
  );
}

export function getRecentEntries(limit: number = 10): FoodEntry[] {
  return db().getAllSync<FoodEntry>(
    'SELECT * FROM food_entries ORDER BY created_at DESC LIMIT ?',
    [limit],
  );
}
