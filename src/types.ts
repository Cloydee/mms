export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'paused';

export interface User {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  status?: UserStatus;
  profile?: UserProfile;
  meals?: Meal[];
  activities?: Activity[];
}

export interface UserProfile {
  height: number; // cm
  weight: number; // kg
  age: number;
  gender: 'male' | 'female';
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very-active';
  primaryGoal: 'lose' | 'maintain' | 'gain';
  weeklyRate: number; // kg per week
  medicalConditions: string[]; // e.g., ['PCOS', 'Diabetes', 'Thyroid']
  targetWeightLoss: number; // kg (total target)
}

export interface NutritionGoals {
  calories: number;
  protein: number;
  fats: number;
  carbs: number;
  bmi: number;
  bmiStatus: string;
  isTargetNormal: boolean;
  bmr: number;
  tdee: number;
}

export interface Meal {
  id: string;
  date: string; // ISO string
  type: 'lunch' | 'morning-snack' | 'afternoon-snack' | 'dinner'; // Support snacks and dinner
  riceIntake: number; // cups or grams? Let's assume cups for simplicity or grams. Let's go with "servings/cups"
  entree: string;
  nutrition: {
    calories: number;
    protein: number;
    fats: number;
    carbs: number;
  };
  summary?: string;
}

export interface Activity {
  id: string;
  date: string; // ISO string
  description: string;
  durationMinutes: number;
  caloriesBurned: number;
  intensity: 'low' | 'moderate' | 'high';
}

export interface DailyStats {
  date: string;
  meals: Meal[];
  activities: Activity[];
  totalCalories: number;
  totalBurned: number;
  totalProtein: number;
  totalFats: number;
  totalCarbs: number;
}
