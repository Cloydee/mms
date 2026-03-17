import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { UserProfile, NutritionGoals } from "../types";
import { ACTIVITY_MULTIPLIERS } from "../constants";

const ai = new GoogleGenAI({ apiKey: (import.meta as any).env?.VITE_GEMINI_API_KEY || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '') });

export function calculateBMI(weight: number, height: number) {
  const heightInMeters = height / 100;
  return weight / (heightInMeters * heightInMeters);
}

export function getBMIStatus(bmi: number) {
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

export function getNormalWeightRange(height: number) {
  const heightInMeters = height / 100;
  const minWeight = 18.5 * (heightInMeters * heightInMeters);
  const maxWeight = 24.9 * (heightInMeters * heightInMeters);
  return { min: Math.round(minWeight), max: Math.round(maxWeight) };
}

export function calculateNutritionGoals(profile: UserProfile): NutritionGoals {
  const { 
    weight, height, age, gender, activityLevel, 
    primaryGoal, weeklyRate, medicalConditions 
  } = profile;
  
  // Mifflin-St Jeor Equation
  let bmr = 10 * weight + 6.25 * height - 5 * age;
  bmr = gender === 'male' ? bmr + 5 : bmr - 161;
  
  const tdee = bmr * ACTIVITY_MULTIPLIERS[activityLevel];
  
  // Daily Calorie Adjustment based on goal and weekly rate
  let targetCalories = tdee;
  if (primaryGoal === 'lose') {
    targetCalories = tdee - (weeklyRate * 7700 / 7);
  } else if (primaryGoal === 'gain') {
    targetCalories = tdee + 300;
  }

  // Ensure calories don't go too low (Safety limits)
  const minCalories = gender === 'male' ? 1500 : 1200;
  targetCalories = Math.max(targetCalories, minCalories);
  
  const bmi = calculateBMI(weight, height);
  
  /**
   * RECOMMENDED & SAFE MACRO INTAKE BASED ON BMI & GOALS
   * 1. Protein: Based on body weight to preserve muscle mass.
   * 2. Fats: 25-30% of total calories for hormonal health.
   * 3. Carbs: Remainder of calories.
   */
  
  // Protein calculation (g per kg)
  let proteinPerKg = 1.6; // Base for weight loss/maintenance
  if (bmi > 30) proteinPerKg = 1.3; // Adjusted for higher body fat percentage
  if (primaryGoal === 'gain') proteinPerKg = 2.0;
  
  let targetProteinGrams = weight * proteinPerKg;
  let proteinCalories = targetProteinGrams * 4;

  // Fat calculation (25% of total calories is a safe standard)
  let fatPercentage = 0.25;
  if (medicalConditions.includes('Diabetes') || medicalConditions.includes('PCOS')) {
    fatPercentage = 0.35; // Higher fats, lower carbs for insulin sensitivity
  }
  let targetFatGrams = (targetCalories * fatPercentage) / 9;
  let fatCalories = targetFatGrams * 9;

  // Carb calculation (Remainder)
  let carbCalories = targetCalories - (proteinCalories + fatCalories);
  
  // Safety check: if carb calories are too low, adjust protein/fat
  if (carbCalories < (targetCalories * 0.15)) {
    carbCalories = targetCalories * 0.15;
    // Reduce protein/fat proportionally to fit
    const remaining = targetCalories - carbCalories;
    const pRatio = proteinCalories / (proteinCalories + fatCalories);
    proteinCalories = remaining * pRatio;
    fatCalories = remaining * (1 - pRatio);
  }

  const targetWeight = primaryGoal === 'lose' ? weight - profile.targetWeightLoss : weight;
  const targetBMI = calculateBMI(targetWeight, height);
  
  return {
    calories: Math.round(targetCalories),
    protein: Math.round(proteinCalories / 4),
    fats: Math.round(fatCalories / 9),
    carbs: Math.round(carbCalories / 4),
    bmi,
    bmiStatus: getBMIStatus(bmi),
    isTargetNormal: targetBMI >= 18.5 && targetBMI < 25,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee)
  };
}

export async function analyzeMeal(entree: string, riceCups: number, goals: NutritionGoals, primaryGoal: string, mealType: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze ${mealType}: Items: "${entree}"${mealType === 'lunch' ? `, Rice: ${riceCups} cups` : ''}. 
    Daily Goals: ${goals.calories}kcal, ${goals.protein}g P, ${goals.fats}g F, ${goals.carbs}g C. Goal: ${primaryGoal}.
    Use calorie and nutrition estimates sourced from USDA FoodData Central and the Food and Nutrition Research Institute (FNRI).
    Return JSON: {calories, protein, fats, carbs, summary (max 2 sentences on goal contribution)}.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          calories: { type: Type.NUMBER },
          protein: { type: Type.NUMBER },
          fats: { type: Type.NUMBER },
          carbs: { type: Type.NUMBER },
          summary: { type: Type.STRING }
        },
        required: ["calories", "protein", "fats", "carbs", "summary"]
      }
    }
  });

  return JSON.parse(response.text);
}

export async function analyzeActivity(description: string, profile: UserProfile) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze physical activity: "${description}".
    User Profile: ${profile.weight}kg, ${profile.age}yo, ${profile.gender}.
    Use the Mifflin-St Jeor Equation for BMR and activity-specific MET values to calculate calories burned.
    Return JSON: {caloriesBurned, durationMinutes, intensity, summary (max 1 sentence)}. 
    IMPORTANT: Use conservative standards (MET values). If duration or intensity isn't specified, infer reasonable values based on the description.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          caloriesBurned: { type: Type.NUMBER },
          durationMinutes: { type: Type.NUMBER },
          intensity: { type: Type.STRING },
          summary: { type: Type.STRING }
        },
        required: ["caloriesBurned", "durationMinutes", "intensity", "summary"]
      }
    }
  });

  return JSON.parse(response.text);
}
