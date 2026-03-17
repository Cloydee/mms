import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Card, Button, Input, Select } from './UI';
import { User, ChevronRight } from 'lucide-react';
import { getBMIStatus, getNormalWeightRange } from '../services/nutritionService';
import { cn } from '../utils';

interface ProfileFormProps {
  onSave: (profile: UserProfile) => void;
}

export const ProfileForm = ({ onSave }: ProfileFormProps) => {
  const [heightFt, setHeightFt] = useState(5);
  const [heightIn, setHeightIn] = useState(7);
  const [profile, setProfile] = useState<UserProfile>({
    height: 170.18, // 5'7"
    weight: 70,
    age: 25,
    gender: 'male',
    activityLevel: 'moderate',
    primaryGoal: 'lose',
    weeklyRate: 0.5,
    medicalConditions: [],
    targetWeightLoss: 5
  });

  const updateHeight = (ft: number, inc: number) => {
    const cm = (ft * 30.48) + (inc * 2.54);
    setHeightFt(ft);
    setHeightIn(inc);
    setProfile({ ...profile, height: cm });
  };

  const toggleCondition = (condition: string) => {
    const current = profile.medicalConditions;
    if (current.includes(condition)) {
      setProfile({ ...profile, medicalConditions: current.filter(c => c !== condition) });
    } else {
      setProfile({ ...profile, medicalConditions: [...current, condition] });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(profile);
  };

  const currentBMI = profile.height > 0 ? (profile.weight / ((profile.height / 100) ** 2)).toFixed(1) : '0';
  const normalRange = getNormalWeightRange(profile.height);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#121212] py-20">
      <Card className="w-full max-w-[500px] p-10 border-[#3C4043] bg-[#1E1E1E] shadow-sm hover:shadow-md transition-shadow">
        <div className="text-center space-y-4 mb-8">
          <div className="w-20 h-20 mx-auto mb-6">
            <img 
              src="https://i.imgur.com/J961Nv2.png" 
              alt="MacroMetric Logo" 
              className="w-full h-full object-contain brightness-110 mix-blend-multiply" 
              referrerPolicy="no-referrer" 
            />
          </div>
          <h1 className="text-2xl font-medium text-[#E8EAED] tracking-tight">Your Profile</h1>
          <p className="text-[#9AA0A6] text-sm">Personalize your nutritional goals</p>
        </div>

        <div className="space-y-4 mb-8">
          <div className="p-5 bg-[#202124] rounded-lg border border-[#3C4043] flex justify-between items-center">
            <div>
              <p className="text-[10px] text-[#9AA0A6] font-bold uppercase tracking-wider mb-1">Current BMI</p>
              <p className="text-3xl font-medium text-[#E8EAED] tracking-tighter">{currentBMI}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-[#9AA0A6] font-bold uppercase tracking-wider mb-1">Status</p>
              <p className={cn(
                "text-xs font-medium px-3 py-1 rounded-full",
                getBMIStatus(Number(currentBMI)) === 'Normal' ? "bg-[#0D2818] text-google-green" : "bg-[#332B00] text-google-yellow"
              )}>
                {getBMIStatus(Number(currentBMI))}
              </p>
            </div>
          </div>

          <div className="p-4 bg-[#1E1E1E] rounded-lg border border-[#3C4043] flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-google-green rounded-full" />
              <p className="text-[10px] font-bold text-[#9AA0A6] uppercase tracking-wider">Normal Weight Range</p>
            </div>
            <p className="text-sm font-medium text-[#E8EAED]">{normalRange.min} - {normalRange.max} kg</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Section 1: Physical Metrics */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-[#E8EAED] uppercase tracking-widest border-b border-[#3C4043] pb-2">1. The Basics</h3>
            
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#9AA0A6] ml-1">Height</label>
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <Input 
                    type="number" 
                    value={heightFt} 
                    onChange={(e) => updateHeight(Number(e.target.value), heightIn)}
                    className="pr-10"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#9AA0A6]">FT</span>
                </div>
                <div className="relative">
                  <Input 
                    type="number" 
                    value={heightIn} 
                    onChange={(e) => updateHeight(heightFt, Number(e.target.value))}
                    className="pr-10"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#9AA0A6]">IN</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#9AA0A6] ml-1">Current Weight (kg)</label>
                <Input 
                  type="number" 
                  value={profile.weight} 
                  onChange={(e) => setProfile({ ...profile, weight: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#9AA0A6] ml-1">Age</label>
                <Input 
                  type="number" 
                  value={profile.age} 
                  onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#9AA0A6] ml-1">Biological Sex</label>
                <Select 
                  value={profile.gender} 
                  onChange={(e) => setProfile({ ...profile, gender: e.target.value as any })}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#9AA0A6] ml-1">Activity Level</label>
                <Select 
                  value={profile.activityLevel} 
                  onChange={(e) => setProfile({ ...profile, activityLevel: e.target.value as any })}
                >
                  <option value="sedentary">Sedentary (Office job)</option>
                  <option value="light">Lightly Active</option>
                  <option value="moderate">Moderately Active</option>
                  <option value="active">Active</option>
                  <option value="very-active">Very Active</option>
                </Select>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-medium text-[#9AA0A6] ml-1">Medical Conditions</label>
              <div className="grid grid-cols-2 gap-3">
                {['Diabetes', 'PCOS', 'Thyroid'].map(condition => (
                  <button
                    key={condition}
                    type="button"
                    onClick={() => toggleCondition(condition)}
                    className={cn(
                      "px-4 py-2 rounded-md text-xs font-medium border transition-all text-left flex items-center justify-between",
                      profile.medicalConditions.includes(condition)
                        ? "bg-[#1A237E]/30 border-google-blue text-google-blue"
                        : "bg-[#202124] border-[#3C4043] text-[#9AA0A6] hover:bg-[#303134]"
                    )}
                  >
                    {condition}
                    {profile.medicalConditions.includes(condition) && <div className="w-1.5 h-1.5 bg-google-blue rounded-full" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Goals */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-[#E8EAED] uppercase tracking-widest border-b border-[#3C4043] pb-2">2. The Goals</h3>
            
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#9AA0A6] ml-1">Primary Goal</label>
              <Select 
                value={profile.primaryGoal} 
                onChange={(e) => setProfile({ ...profile, primaryGoal: e.target.value as any })}
              >
                <option value="lose">Lose Weight</option>
                <option value="maintain">Maintain Weight</option>
                <option value="gain">Gain Muscle (Lean Bulk)</option>
              </Select>
            </div>

            {profile.primaryGoal === 'lose' && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#9AA0A6] ml-1">Weekly Rate (kg)</label>
                  <Select 
                    value={profile.weeklyRate} 
                    onChange={(e) => setProfile({ ...profile, weeklyRate: Number(e.target.value) })}
                  >
                    <option value={0.25}>0.25 kg / week</option>
                    <option value={0.5}>0.5 kg / week</option>
                    <option value={0.75}>0.75 kg / week</option>
                    <option value={1.0}>1.0 kg / week</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#9AA0A6] ml-1">Total Target (kg)</label>
                  <Input 
                    type="number" 
                    value={profile.targetWeightLoss} 
                    onChange={(e) => setProfile({ ...profile, targetWeightLoss: Number(e.target.value) })}
                  />
                </div>
              </div>
            )}

          </div>

          <Button type="submit" className="w-full py-3 flex items-center justify-center gap-2 mt-4">
            Calculate My Budget <ChevronRight className="w-4 h-4" />
          </Button>
        </form>
      </Card>
    </div>
  );
};
