export const theme = {
  colors: {
    background: '#F7F8FC',
    card: '#FFFFFF',
    cardAlt: '#F0F2FA',

    primary: '#5B67CA',
    primaryLight: '#EEF0FB',
    primaryDark: '#4351B8',

    protein: '#FF6B6B',
    carbs: '#4ECDC4',
    fat: '#FFD93D',
    fiber: '#6BCB77',
    sugar: '#FFA07A',

    text: '#1A1D2E',
    textSecondary: '#8B8FA8',
    textMuted: '#B0B4C8',

    border: '#ECEEF5',
    divider: '#F2F4FA',

    success: '#6BCB77',
    warning: '#FFB347',
    error: '#FF6B6B',

    breakfast: '#FFD93D',
    lunch: '#4ECDC4',
    dinner: '#5B67CA',
    snack: '#FF6B6B',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 999,
  },
  font: {
    regular: 'System',
    sizes: {
      xs: 11,
      sm: 13,
      md: 15,
      lg: 17,
      xl: 20,
      xxl: 24,
      xxxl: 32,
    },
  },
  shadow: {
    sm: {
      shadowColor: '#1A1D2E',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    },
    md: {
      shadowColor: '#1A1D2E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 4,
    },
    lg: {
      shadowColor: '#5B67CA',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 20,
      elevation: 8,
    },
  },
};

export const DAILY_GOALS = {
  calories: 2000,
  protein_g: 150,
  carbs_g: 250,
  fat_g: 65,
  fiber_g: 25,
  sugar_g: 50,
  sodium_mg: 2300,
};

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const MEAL_CONFIG: Record<MealType, { label: string; icon: string; color: string; time: string }> = {
  breakfast: { label: 'Breakfast', icon: 'sunny-outline', color: theme.colors.breakfast, time: '6 – 11 AM' },
  lunch:     { label: 'Lunch',     icon: 'partly-sunny-outline', color: theme.colors.lunch, time: '11 AM – 3 PM' },
  dinner:    { label: 'Dinner',    icon: 'moon-outline', color: theme.colors.dinner, time: '6 – 10 PM' },
  snack:     { label: 'Snack',     icon: 'nutrition-outline', color: theme.colors.snack, time: 'Anytime' },
};
