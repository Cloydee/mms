import React, { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import { UserProfile, NutritionGoals, Meal, Activity, DailyStats, User as UserType } from '../types';
import { Card, Button, Input, Select } from './UI';
import { analyzeMeal, analyzeActivity, getNormalWeightRange } from '../services/nutritionService';
import { ChevronLeft, ChevronRight, Utensils, Info, CheckCircle2, AlertCircle, Loader2, Plus, Trash2, LogOut, Activity as ActivityIcon } from 'lucide-react';
import { cn } from '../utils';

import { userService } from '../services/userService';

interface DashboardProps {
  user: UserType;
  profile: UserProfile;
  goals: NutritionGoals;
  onLogout: () => void;
}

export const Dashboard = ({ user, profile, goals, onLogout }: DashboardProps) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [meals, setMeals] = useState<Meal[]>(user.meals || []);
  const [activities, setActivities] = useState<Activity[]>(user.activities || []);

  useEffect(() => {
    if (user.meals) setMeals(user.meals);
  }, [user.meals]);

  useEffect(() => {
    if (user.activities) setActivities(user.activities);
  }, [user.activities]);
  const [mealType, setMealType] = useState<'lunch' | 'morning-snack' | 'afternoon-snack' | 'dinner'>('lunch');
  const [riceIntake, setRiceIntake] = useState<number>(1);
  const [entrees, setEntrees] = useState<string[]>(['']);
  const [activityDescriptions, setActivityDescriptions] = useState<string[]>(['']);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnalyzingActivity, setIsAnalyzingActivity] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const selectedDayMeals = meals.filter(m => isSameDay(new Date(m.date), selectedDate));
  const selectedDayActivities = activities.filter(a => isSameDay(new Date(a.date), selectedDate));
  
  const dailyStats: DailyStats = {
    date: selectedDate.toISOString(),
    meals: selectedDayMeals,
    activities: selectedDayActivities,
    totalCalories: selectedDayMeals.reduce((acc, m) => acc + m.nutrition.calories, 0),
    totalBurned: selectedDayActivities.reduce((acc, a) => acc + a.caloriesBurned, 0),
    totalProtein: selectedDayMeals.reduce((acc, m) => acc + m.nutrition.protein, 0),
    totalFats: selectedDayMeals.reduce((acc, m) => acc + m.nutrition.fats, 0),
    totalCarbs: selectedDayMeals.reduce((acc, m) => acc + m.nutrition.carbs, 0),
  };

  const handleDeleteMeal = async (mealId: string) => {
    if (!confirm('Delete this meal log?')) return;
    const updatedMeals = meals.filter(m => m.id !== mealId);
    setMeals(updatedMeals);
    await userService.updateUserMeals(user.id, updatedMeals);
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!confirm('Delete this activity log?')) return;
    const updatedActivities = activities.filter(a => a.id !== activityId);
    setActivities(updatedActivities);
    await userService.updateUserActivities(user.id, updatedActivities);
  };

  const handleAddMeal = async () => {
    const validEntrees = entrees.filter(e => e.trim() !== '');
    if (validEntrees.length === 0) return;
    
    setIsAnalyzing(true);
    try {
      const entreeDescription = validEntrees.join(', ');
      const analysis = await analyzeMeal(entreeDescription, riceIntake, goals, profile.primaryGoal, mealType);
      
      if (editingMealId) {
        const updatedMeals = meals.map(m => m.id === editingMealId ? {
          ...m,
          type: mealType,
          riceIntake: (mealType === 'lunch' || mealType === 'dinner') ? riceIntake : 0,
          entree: entreeDescription,
          nutrition: {
            calories: analysis.calories,
            protein: analysis.protein,
            fats: analysis.fats,
            carbs: analysis.carbs
          },
          summary: analysis.summary
        } : m);
        setMeals(updatedMeals);
        await userService.updateUserMeals(user.id, updatedMeals);
        setEditingMealId(null);
      } else {
        const newMeal: Meal = {
          id: Math.random().toString(36).substr(2, 9),
          date: selectedDate.toISOString(),
          type: mealType,
          riceIntake: (mealType === 'lunch' || mealType === 'dinner') ? riceIntake : 0,
          entree: entreeDescription,
          nutrition: {
            calories: analysis.calories,
            protein: analysis.protein,
            fats: analysis.fats,
            carbs: analysis.carbs
          },
          summary: analysis.summary
        };
        const updatedMeals = [...meals, newMeal];
        setMeals(updatedMeals);
        await userService.updateUserMeals(user.id, updatedMeals);
      }
      
      setEntrees(['']);
      setRiceIntake(1);
    } catch (error) {
      console.error("Failed to analyze meal", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLogActivity = async () => {
    const validActivities = activityDescriptions.filter(a => a.trim() !== '');
    if (validActivities.length === 0) return;
    
    setIsAnalyzingActivity(true);
    try {
      const combinedDescription = validActivities.join(', ');
      const analysis = await analyzeActivity(combinedDescription, profile);
      
      if (editingActivityId) {
        const updatedActivities = activities.map(a => a.id === editingActivityId ? {
          ...a,
          description: combinedDescription,
          durationMinutes: analysis.durationMinutes,
          intensity: analysis.intensity as any,
          caloriesBurned: analysis.caloriesBurned
        } : a);
        setActivities(updatedActivities);
        await userService.updateUserActivities(user.id, updatedActivities);
        setEditingActivityId(null);
      } else {
        const newActivity: Activity = {
          id: Math.random().toString(36).substr(2, 9),
          date: selectedDate.toISOString(),
          description: combinedDescription,
          durationMinutes: analysis.durationMinutes,
          intensity: analysis.intensity as any,
          caloriesBurned: analysis.caloriesBurned
        };
        const updatedActivities = [...activities, newActivity];
        setActivities(updatedActivities);
        await userService.updateUserActivities(user.id, updatedActivities);
      }
      
      setActivityDescriptions(['']);
    } catch (error) {
      console.error("Failed to analyze activity", error);
    } finally {
      setIsAnalyzingActivity(false);
    }
  };

  const handleEditMeal = (meal: Meal) => {
    setEditingMealId(meal.id);
    setMealType(meal.type);
    setRiceIntake(meal.riceIntake);
    setEntrees(meal.entree.split(', '));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditActivity = (activity: Activity) => {
    setEditingActivityId(activity.id);
    setActivityDescriptions(activity.description.split(', '));
    // Scroll to activity section
    const activitySection = document.getElementById('log-activity-section');
    activitySection?.scrollIntoView({ behavior: 'smooth' });
  };

  const addActivityField = () => setActivityDescriptions([...activityDescriptions, '']);
  const removeActivityField = (index: number) => {
    if (activityDescriptions.length > 1) {
      const newItems = [...activityDescriptions];
      newItems.splice(index, 1);
      setActivityDescriptions(newItems);
    }
  };
  const updateActivityField = (index: number, value: string) => {
    const newItems = [...activityDescriptions];
    newItems[index] = value;
    setActivityDescriptions(newItems);
  };

  const addEntreeField = () => setEntrees([...entrees, '']);
  const removeEntreeField = (index: number) => {
    if (entrees.length > 1) {
      setEntrees(entrees.filter((_, i) => i !== index));
    } else {
      setEntrees(['']);
    }
  };
  const updateEntreeField = (index: number, value: string) => {
    const newEntrees = [...entrees];
    newEntrees[index] = value;
    setEntrees(newEntrees);
  };

  const netCalories = dailyStats.totalCalories - dailyStats.totalBurned;
  const calorieDiff = netCalories - goals.calories;
  const isDeficit = calorieDiff <= 0;
  const calorieProgress = Math.min((netCalories / goals.calories) * 100, 100);
  const normalWeight = getNormalWeightRange(profile.height);

  return (
    <div className="min-h-screen bg-[#121212] pb-24 relative">
      {showWelcome && (
        <div className="fixed inset-0 z-[100] bg-[#121212] flex items-center justify-center p-6 overflow-y-auto">
          <div className="max-w-2xl w-full bg-[#1E1E1E] p-8 md:p-12 space-y-8 rounded-3xl border border-[#3C4043] shadow-2xl">
            <div className="text-center space-y-4">
              <div className="w-24 h-24 mx-auto mb-6 bg-white rounded-3xl p-4 shadow-xl border border-[#3C4043] flex items-center justify-center">
                <img 
                  src="https://i.imgur.com/J961Nv2.png" 
                  alt="MacroMetric Logo" 
                  className="w-full h-full object-contain" 
                  referrerPolicy="no-referrer" 
                />
              </div>
              <h1 className="text-4xl font-bold text-[#E8EAED] tracking-tight">Welcome to MacroMetric</h1>
            </div>

            <div className="space-y-6 text-[#9AA0A6] leading-relaxed text-justify">
              <p className="text-lg text-[#E8EAED] font-medium">
                MacroMetric is a simple and intelligent tool designed to help you track your daily calorie needs and monitor your food intake.
              </p>

              <div className="space-y-3">
                <h2 className="text-xl font-bold text-[#E8EAED]">How Calorie Needs Are Calculated</h2>
                <p>
                  MacroMetric estimates your daily calorie burn using the Mifflin–St Jeor Equation, one of the most widely accepted formulas for calculating Basal Metabolic Rate (BMR). This equation considers factors such as age, weight, height, and gender to estimate how many calories your body burns at rest.
                </p>
                <p>
                  Your estimated calorie expenditure can then be adjusted based on your activity level to help guide your nutrition and fitness goals.
                </p>
              </div>

              <div className="space-y-3">
                <h2 className="text-xl font-bold text-[#E8EAED]">Food Nutrition Data</h2>
                <p>
                  The calorie and macronutrient values in MacroMetric are based on typical average values from established nutrition databases, including:
                </p>
                <ul className="list-disc pl-6 space-y-1 font-medium text-[#E8EAED]">
                  <li>USDA FoodData Central</li>
                  <li>Food and Nutrition Research Institute (FNRI)</li>
                </ul>
                <p>
                  These values serve as general estimates to help users track their food intake and make informed dietary decisions.
                </p>
              </div>

              <div className="space-y-3">
                <h2 className="text-xl font-bold text-[#E8EAED]">Important Note</h2>
                <p className="italic">
                  Nutritional values may vary depending on food preparation methods, ingredients, and portion sizes. MacroMetric provides estimates for guidance and should not replace professional medical or nutritional advice.
                </p>
              </div>

              <p className="text-lg text-google-blue font-bold text-center pt-4">
                Start tracking your nutrition and reach your goals with MacroMetric.
              </p>
            </div>

            <div className="pt-8 flex justify-center">
              <Button 
                onClick={() => setShowWelcome(false)}
                className="px-12 py-4 text-lg rounded-full shadow-lg hover:shadow-xl transition-all"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Google-style Header */}
      <div className="bg-[#1E1E1E] border-b border-[#3C4043] pt-16 pb-12 px-6 relative overflow-hidden">
        <div className="max-w-md mx-auto relative z-10">
          <div className="flex justify-between items-start mb-10">
            <div className="flex gap-6">
              <div className="w-16 h-16 shrink-0 bg-white rounded-2xl p-2 shadow-lg flex items-center justify-center">
                <img 
                  src="https://i.imgur.com/J961Nv2.png" 
                  alt="MacroMetric Logo" 
                  className="w-full h-full object-contain" 
                  referrerPolicy="no-referrer" 
                />
              </div>
              <div>
                <h1 className="text-[#9AA0A6] text-sm font-bold uppercase tracking-widest mb-2">Daily Budget</h1>
                <div className="flex items-baseline gap-3">
                  <span className="text-6xl font-medium text-[#E8EAED] tracking-tighter">{netCalories}</span>
                  <span className="text-[#9AA0A6] font-normal text-lg">/ {goals.calories} <span className="text-xs">kcal</span></span>
                </div>
                <div className="flex gap-4 mt-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-google-green rounded-full" />
                    <span className="text-xs text-google-green font-bold">+{dailyStats.totalBurned} burned</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-google-red rounded-full" />
                    <span className="text-xs text-google-red font-bold">-{dailyStats.totalCalories} intake</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-3 items-end">
              <button 
                onClick={onLogout}
                className="p-2.5 text-[#9AA0A6] hover:bg-[#202124] hover:text-white rounded-full transition-all mb-2 border border-transparent hover:border-[#3C4043]"
                title="Exit App"
              >
                <LogOut className="w-6 h-6" />
              </button>
              <div className="bg-[#202124] p-4 rounded-xl border border-[#3C4043] text-center min-w-[90px] shadow-sm">
                <p className="text-[10px] text-[#9AA0A6] font-bold uppercase mb-1 tracking-widest">BMI</p>
                <p className="text-xl font-bold text-[#E8EAED]">{goals.bmi.toFixed(1)}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <StatPill label="Protein" current={dailyStats.totalProtein} target={goals.protein} color="bg-google-green" />
            <StatPill label="Fats" current={dailyStats.totalFats} target={goals.fats} color="bg-google-yellow" />
            <StatPill label="Carbs" current={dailyStats.totalCarbs} target={goals.carbs} color="bg-google-blue" />
          </div>

          <div className="flex gap-4 px-1">
            <div className="flex-1">
              <p className="text-[9px] text-[#9AA0A6] font-bold tracking-wider mb-0.5">Basal Metabolic Rate (BMR)</p>
              <p className="text-xs font-medium text-[#E8EAED]">{goals.bmr} kcal</p>
            </div>
            <div className="flex-1">
              <p className="text-[9px] text-[#9AA0A6] font-bold tracking-wider mb-0.5">Total Daily Energy Expenditure (TDEE)</p>
              <p className="text-xs font-medium text-[#E8EAED]">{goals.tdee} kcal</p>
            </div>
            <div className="flex-1">
              <p className="text-[9px] text-[#9AA0A6] font-bold uppercase tracking-wider mb-0.5">Goal</p>
              <p className="text-xs font-medium text-[#E8EAED] capitalize">{profile.primaryGoal}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-6 mt-8 space-y-6">
        {/* Recommended Weight Banner */}
        <Card className="p-6 bg-google-green text-white border-none shadow-lg">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-1">Recommended Weight</p>
              <h2 className="text-2xl font-medium tracking-tight">
                {normalWeight.min} - {normalWeight.max} <span className="text-sm opacity-80">kg</span>
              </h2>
              <p className="text-[10px] mt-1 opacity-70">Based on your height of {profile.height}cm</p>
            </div>
            <div className="text-right">
              <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                <p className="text-[9px] font-bold uppercase mb-0.5">Current</p>
                <p className="text-lg font-medium">{profile.weight}kg</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Quick Status Card */}
        <Card className="p-6 flex items-center justify-between bg-[#1E1E1E] border-[#3C4043] shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center",
              isDeficit ? "bg-[#0D2818] text-google-green" : "bg-[#3C1414] text-google-red"
            )}>
              {isDeficit ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-[10px] font-medium text-[#9AA0A6] uppercase tracking-wider">Net Status</p>
              <p className="font-medium text-[#E8EAED]">{isDeficit ? 'Within Goal' : 'Over Limit'}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-medium text-[#9AA0A6] uppercase tracking-wider">Remaining</p>
            <p className={cn("font-medium text-lg", isDeficit ? "text-google-green" : "text-google-red")}>
              {isDeficit ? Math.abs(calorieDiff) : 0} <span className="text-xs opacity-70">kcal</span>
            </p>
          </div>
        </Card>

        {/* Calendar Section */}
        <section className="space-y-3">
          {!showCalendar ? (
            <Card 
              className="p-6 bg-google-green text-white border-none shadow-lg cursor-pointer hover:bg-google-green/90 transition-all group"
              onClick={() => setShowCalendar(true)}
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-80 mb-1">Active Log Date</p>
                  <h2 className="text-2xl font-medium tracking-tight">
                    {isSameDay(selectedDate, new Date()) ? `Today, ${format(selectedDate, 'MMM d')}` : format(selectedDate, 'EEEE, MMM d')}
                  </h2>
                </div>
                <div className="text-right">
                  <Button 
                    className="bg-white/20 hover:bg-white/30 border-none text-white text-[10px] py-1.5 px-3 h-auto shadow-none"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowCalendar(true);
                    }}
                  >
                    View Past Logs
                  </Button>
                </div>
              </div>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-medium text-[#9AA0A6] uppercase tracking-wider">Select Date</h2>
                <div className="flex gap-2">
                  <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1.5 bg-[#1E1E1E] rounded-md border border-[#3C4043] hover:bg-[#202124] transition-colors">
                    <ChevronLeft className="w-4 h-4 text-[#9AA0A6]" />
                  </button>
                  <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1.5 bg-[#1E1E1E] rounded-md border border-[#3C4043] hover:bg-[#202124] transition-colors">
                    <ChevronRight className="w-4 h-4 text-[#9AA0A6]" />
                  </button>
                  <button 
                    onClick={() => setShowCalendar(false)}
                    className="text-[10px] font-medium text-google-blue hover:underline ml-2"
                  >
                    Close
                  </button>
                </div>
              </div>
              <Card className="p-5 border-[#3C4043] shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="text-center mb-4">
                  <span className="text-sm font-medium text-[#E8EAED]">{format(currentMonth, 'MMMM yyyy')}</span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <span key={`${d}-${i}`} className="text-[10px] font-medium text-[#9AA0A6] text-center mb-1">{d}</span>
                  ))}
                  {daysInMonth.map(day => {
                    const hasMeal = meals.some(m => isSameDay(new Date(m.date), day));
                    const hasActivity = activities.some(a => isSameDay(new Date(a.date), day));
                    const isSelected = isSameDay(day, selectedDate);
                    const isToday = isSameDay(day, new Date());
                    return (
                      <button
                        key={day.toString()}
                        onClick={() => {
                          setSelectedDate(day);
                          setShowCalendar(false);
                        }}
                        className={cn(
                          "h-10 rounded-md flex flex-col items-center justify-center relative transition-all",
                          isSelected 
                            ? "bg-google-blue text-white shadow-sm" 
                            : "hover:bg-[#202124] text-[#E8EAED]",
                          !isSelected && isToday && "border border-google-blue text-google-blue",
                          !isSelected && (hasMeal || hasActivity) && "bg-[#1A237E]/30"
                        )}
                      >
                        <span className="text-xs font-medium">{format(day, 'd')}</span>
                        {(hasMeal || hasActivity) && !isSelected && <div className="w-1 h-1 bg-google-blue rounded-full mt-0.5" />}
                      </button>
                    );
                  })}
                </div>
              </Card>
            </>
          )}
        </section>

        {/* Log Entry Section */}
        <section className="space-y-3">
          <h2 className="text-xs font-medium text-[#9AA0A6] uppercase tracking-wider px-1">Log Intake</h2>
          <Card className="p-6 border-[#3C4043] shadow-sm">
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[11px] font-medium text-[#9AA0A6] uppercase tracking-wider ml-1">Meal Type</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'morning-snack', label: 'Morning' },
                    { id: 'lunch', label: 'Lunch' },
                    { id: 'afternoon-snack', label: 'Afternoon' },
                    { id: 'dinner', label: 'Dinner' }
                  ].map((type) => (
                    <button
                      key={type.id}
                      onClick={() => setMealType(type.id as any)}
                      className={cn(
                        "py-2 rounded-md text-[10px] font-medium border transition-all",
                        mealType === type.id 
                          ? "bg-google-blue border-google-blue text-white" 
                          : "bg-[#202124] border-[#3C4043] text-[#9AA0A6] hover:bg-[#303134]"
                      )}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {(mealType === 'lunch' || mealType === 'dinner') && (
                <div className="space-y-2">
                  <label className="text-[11px] font-medium text-[#9AA0A6] uppercase tracking-wider ml-1">Rice Portion</label>
                  <div className="grid grid-cols-5 gap-2">
                    {[0.5, 0.75, 1, 1.5, 2].map((val) => (
                      <button
                        key={val}
                        onClick={() => setRiceIntake(val)}
                        className={cn(
                          "py-2 rounded-md text-xs font-medium border transition-all",
                          riceIntake === val 
                            ? "bg-google-blue border-google-blue text-white" 
                            : "bg-[#202124] border-[#3C4043] text-[#9AA0A6] hover:bg-[#303134]"
                        )}
                      >
                        {val === 0.5 ? '½' : val === 0.75 ? '¾' : val === 1.5 ? '1½' : val}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[11px] font-medium text-[#9AA0A6] uppercase tracking-wider">
                    {(mealType === 'lunch' || mealType === 'dinner') ? 'Entrees' : 'Snack Items'}
                  </label>
                  <button 
                    onClick={addEntreeField}
                    className="text-[11px] font-medium text-google-blue flex items-center gap-1 hover:underline"
                  >
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>
                
                <div className="space-y-3">
                  {entrees.map((e, index) => (
                    <div key={index} className="flex gap-2">
                      <Input 
                        placeholder="e.g. Grilled Salmon"
                        value={e}
                        onChange={(val) => updateEntreeField(index, val.target.value)}
                        className="flex-1"
                      />
                      <button 
                        onClick={() => removeEntreeField(index)}
                        className="p-2 text-[#9AA0A6] hover:text-google-red transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <Button 
                onClick={handleAddMeal} 
                disabled={isAnalyzing || entrees.every(e => !e.trim())}
                className="w-full py-2.5 rounded-md flex items-center justify-center gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Utensils className="w-4 h-4" />
                    <span>{editingMealId ? 'Update' : 'Log'} {(mealType === 'lunch' || mealType === 'dinner') ? (mealType.charAt(0).toUpperCase() + mealType.slice(1)) : 'Snack'}</span>
                  </>
                )}
              </Button>
              {editingMealId && (
                <Button 
                  onClick={() => {
                    setEditingMealId(null);
                    setEntrees(['']);
                    setRiceIntake(1);
                  }}
                  className="w-full py-2 rounded-md bg-[#202124] border border-[#3C4043] text-[#9AA0A6] hover:bg-[#303134] shadow-none"
                >
                  Cancel Edit
                </Button>
              )}
            </div>
          </Card>
        </section>

        {/* Activity Section */}
        <section id="log-activity-section" className="space-y-3">
          <h2 className="text-xs font-medium text-[#9AA0A6] uppercase tracking-wider px-1">Log Activity</h2>
          <Card className="p-6 border-[#3C4043] shadow-sm">
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[11px] font-medium text-[#9AA0A6] uppercase tracking-wider">Activities</label>
                  <button 
                    onClick={addActivityField}
                    className="text-[10px] font-medium text-google-blue hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Add more Activity
                  </button>
                </div>
                <div className="space-y-3">
                  {activityDescriptions.map((desc, index) => (
                    <div key={index} className="flex gap-2">
                      <Input 
                        placeholder="e.g. 30 mins of brisk walking"
                        value={desc}
                        onChange={(e) => updateActivityField(index, e.target.value)}
                        className="flex-1"
                      />
                      {activityDescriptions.length > 1 && (
                        <button 
                          onClick={() => removeActivityField(index)}
                          className="p-2 text-[#9AA0A6] hover:text-google-red transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <p className="text-[10px] text-[#9AA0A6] italic ml-1">
                    Tip: Describe your activity naturally. Mention duration (e.g. "30 mins") for better accuracy.
                  </p>
                </div>
              </div>

              <Button 
                onClick={handleLogActivity} 
                disabled={isAnalyzingActivity || activityDescriptions.filter(a => a.trim() !== '').length === 0}
                className="w-full py-2.5 rounded-md flex items-center justify-center gap-2 bg-google-green hover:bg-google-green/90"
              >
                {isAnalyzingActivity ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{editingActivityId ? 'Updating...' : 'Calculating Burn...'}</span>
                  </>
                ) : (
                  <>
                    <ActivityIcon className="w-4 h-4" />
                    <span>{editingActivityId ? 'Update Activity' : 'Add Activity'}</span>
                  </>
                )}
              </Button>
              {editingActivityId && (
                <Button 
                  onClick={() => {
                    setEditingActivityId(null);
                    setActivityDescriptions(['']);
                  }}
                  className="w-full py-2 rounded-md bg-[#202124] border border-[#3C4043] text-[#9AA0A6] hover:bg-[#303134] shadow-none"
                >
                  Cancel Edit
                </Button>
              )}
            </div>
          </Card>
        </section>

        {/* Timeline Section */}
        {(dailyStats.meals.length > 0 || dailyStats.activities.length > 0) && (
          <section className="space-y-4">
            <h2 className="text-xs font-medium text-[#9AA0A6] uppercase tracking-wider px-1">Today's Log</h2>
            <div className="space-y-3">
              {dailyStats.meals.map((meal) => (
                <Card key={meal.id} className="p-4 border-[#3C4043] bg-[#1E1E1E] shadow-sm flex gap-4 items-center">
                  <div className="w-10 h-10 bg-[#202124] rounded-full flex items-center justify-center shrink-0">
                    <Utensils className="w-5 h-5 text-[#9AA0A6]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-[9px] font-bold text-google-blue uppercase tracking-wider mb-0.5">
                          {meal.type.replace('-', ' ')}
                        </p>
                        <h4 className="text-sm font-medium text-[#E8EAED] line-clamp-1">{meal.entree}</h4>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-medium text-[#E8EAED]">{meal.nutrition.calories} <span className="text-[10px] text-[#9AA0A6]">kcal</span></span>
                        <div className="flex gap-2 mt-1">
                          <button 
                            onClick={() => handleEditMeal(meal)}
                            className="text-[10px] text-google-blue hover:underline"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteMeal(meal.id)}
                            className="text-[10px] text-google-red hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                    {(meal.type === 'lunch' || meal.type === 'dinner') && (
                      <p className="text-[11px] text-[#9AA0A6] mb-2">{meal.riceIntake} cup(s) rice</p>
                    )}
                    {meal.summary && (
                      <p className="text-[11px] text-google-blue italic mb-3 leading-relaxed">
                        "{meal.summary}"
                      </p>
                    )}
                    <div className="flex gap-3">
                      <MacroMini label="P" value={meal.nutrition.protein} color="text-google-green" />
                      <MacroMini label="F" value={meal.nutrition.fats} color="text-google-yellow" />
                      <MacroMini label="C" value={meal.nutrition.carbs} color="text-google-blue" />
                    </div>
                  </div>
                </Card>
              ))}

              {dailyStats.activities.map((activity) => (
                <Card key={activity.id} className="p-4 border-google-green/20 bg-google-green/10 shadow-sm flex gap-4 items-center">
                  <div className="w-10 h-10 bg-google-green/20 rounded-full flex items-center justify-center shrink-0">
                    <ActivityIcon className="w-5 h-5 text-google-green" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-[9px] font-bold text-google-green uppercase tracking-wider mb-0.5">
                          Activity • {activity.intensity}
                        </p>
                        <h4 className="text-sm font-medium text-[#E8EAED] line-clamp-1">{activity.description}</h4>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-medium text-google-green">+{activity.caloriesBurned} <span className="text-[10px] opacity-70">kcal</span></span>
                        <div className="flex gap-2 mt-1">
                          <button 
                            onClick={() => handleEditActivity(activity)}
                            className="text-[10px] text-google-blue hover:underline"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteActivity(activity.id)}
                            className="text-[10px] text-google-red hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#9AA0A6]">{activity.durationMinutes} minutes</p>
                  </div>
                </Card>
              ))}
            </div>

            <Card className="p-5 border-[#3C4043] bg-[#202124] shadow-none">
              <div className="flex items-center gap-2 mb-3">
                <Info className="w-4 h-4 text-google-blue" />
                <h3 className="font-medium text-xs text-[#E8EAED] uppercase tracking-wider">Insights</h3>
              </div>
              <p className="text-xs text-[#9AA0A6] leading-relaxed">
                {profile.primaryGoal === 'lose' ? (
                  isDeficit 
                    ? `Great job. Your net intake is ${Math.abs(calorieDiff)} kcal under your daily limit. ${dailyStats.totalBurned > 0 ? `Your activities burned ${dailyStats.totalBurned} kcal, giving you more room in your budget.` : ''} Steady progress towards your -${profile.targetWeightLoss}kg goal.`
                    : `You've exceeded your net limit by ${calorieDiff} kcal. ${dailyStats.totalBurned > 0 ? `Even with ${dailyStats.totalBurned} kcal burned, you are still over.` : 'Try adding some activity to balance this out.'}`
                ) : profile.primaryGoal === 'gain' ? (
                  netCalories >= goals.calories
                    ? `Excellent. Your net calories meet your surplus target. This supports lean muscle growth.`
                    : `Your net intake is ${Math.abs(calorieDiff)} kcal below your surplus target. Try adding a small snack or reducing activity intensity to meet your growth goals.`
                ) : (
                  isDeficit
                    ? `You are maintaining a steady balance. Your net intake has ${Math.abs(calorieDiff)} kcal remaining for today.`
                    : `Your net intake is slightly over your maintenance budget by ${calorieDiff} kcal.`
                )}
              </p>
            </Card>
          </section>
        )}
      </div>
    </div>
  );
};

const StatPill = ({ label, current, target, color }: { label: string, current: number, target: number, color: string }) => {
  const progress = Math.min((current / target) * 100, 100);
  return (
    <div className="bg-[#202124] p-4 rounded-xl border border-[#3C4043] shadow-sm">
      <p className="text-[10px] text-[#9AA0A6] font-bold uppercase tracking-widest mb-2">{label}</p>
      <div className="flex items-baseline gap-1 mb-3">
        <span className="text-xl font-bold text-[#E8EAED]">{current}</span>
        <span className="text-[10px] text-[#9AA0A6] font-medium">/ {target}g</span>
      </div>
      <div className="h-1.5 bg-[#3C4043] rounded-full overflow-hidden">
        <div className={cn("h-full transition-all duration-700", color)} style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
};

const MacroMini = ({ label, value, color }: { label: string, value: number, color: string }) => (
  <div className="flex items-center gap-1">
    <span className={cn("text-[10px] font-bold", color)}>{label}</span>
    <span className="text-[10px] font-medium text-[#9AA0A6]">{value}g</span>
  </div>
);
