import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
} from 'lucide-react';
import { FitnessGoal, FitnessProfile, ExperienceLevel, WorkoutLocation } from '../types';

interface ProfileModalProps {
  profile: FitnessProfile;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: FitnessProfile) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<FitnessProfile>({ ...profile });
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData({ ...profile });
      setShowSavedFeedback(false);
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const goals: { id: FitnessGoal; label: string }[] = [
    { id: 'general_fitness', label: 'General Fitness & Longevity' },
    { id: 'muscle_gain', label: 'Muscle Gain & Hypertrophy' },
    { id: 'strength', label: 'Raw Strength & Power' },
    { id: 'weight_loss', label: 'Weight Management / Fat Loss' },
    { id: 'endurance', label: 'Cardio & Aerobic Endurance' },
    { id: 'flexibility', label: 'Flexibility & Joint Mobility' },
  ];

  const experienceLevels: { id: ExperienceLevel; label: string }[] = [
    { id: 'beginner', label: 'Beginner (< 1 year)' },
    { id: 'intermediate', label: 'Intermediate (1-3 years)' },
    { id: 'advanced', label: 'Advanced (3+ years)' },
  ];

  const workoutLocations: { id: WorkoutLocation; label: string }[] = [
    { id: 'commercial_gym', label: 'Commercial Gym' },
    { id: 'home', label: 'Home / Living Room' },
    { id: 'outdoors', label: 'Outdoors / Park' },
    { id: 'hybrid', label: 'Hybrid (Gym & Home)' },
  ];

  const equipmentList = [
    'Bodyweight',
    'Yoga Mat',
    'Dumbbells',
    'Barbell & Plates',
    'Resistance Bands',
    'Kettlebells',
    'Pull-up Bar',
    'Weight Bench',
    'Squat Rack',
    'Cardio Machines',
    'Commercial Gym',
  ];

  const toggleEquipment = (eq: string) => {
    setFormData((prev) => {
      const exists = prev.availableEquipment.includes(eq);
      return {
        ...prev,
        availableEquipment: exists
          ? prev.availableEquipment.filter((item) => item !== eq)
          : [...prev.availableEquipment, eq],
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      lastUpdated: new Date().toISOString(),
    });
    setShowSavedFeedback(true);
    setTimeout(() => {
      setShowSavedFeedback(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#19211c]/40 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 sm:p-8 shadow-xl text-[#19211c]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#f4efe4] pb-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#ad5733] font-semibold">
              ATHLETIC CALIBRATION
            </span>
            <h2 className="font-serif-editorial text-2xl font-bold text-[#19211c]">
              Edit Profile Parameters
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#838e85] hover:bg-[#f4efe4] hover:text-[#19211c] transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="mt-6 space-y-6">
          {/* Primary Goal */}
          <div>
            <label className="text-xs font-semibold text-[#19211c] block mb-2">
              Primary Fitness Goal
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {goals.map((g) => {
                const isSelected = formData.primaryGoal === g.id;
                return (
                  <button
                    type="button"
                    key={g.id}
                    onClick={() => setFormData({ ...formData, primaryGoal: g.id })}
                    className={`p-3 text-left rounded-xl border text-xs transition-all ${
                      isSelected
                        ? 'border-[#1f4d36] bg-[#eef4f0] text-[#1f4d36] font-semibold'
                        : 'border-[#e8e1d3] bg-[#fbf8f2] text-[#576159] hover:border-[#d9d0bf]'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Experience Level, Frequency & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-[#19211c] block mb-1">
                Experience Level
              </label>
              <select
                value={formData.experienceLevel || ''}
                onChange={(e) =>
                  setFormData({ ...formData, experienceLevel: e.target.value as ExperienceLevel })
                }
                className="w-full rounded-xl border border-[#d9d0bf] bg-[#ffffff] p-2.5 text-xs text-[#19211c] focus:border-[#1f4d36] focus:outline-none"
              >
                <option value="">Not specified</option>
                {experienceLevels.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#19211c] block mb-1">
                Training Days / Week
              </label>
              <select
                value={formData.trainingDaysPerWeek || 3}
                onChange={(e) =>
                  setFormData({ ...formData, trainingDaysPerWeek: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#d9d0bf] bg-[#ffffff] p-2.5 text-xs text-[#19211c] focus:border-[#1f4d36] focus:outline-none"
              >
                <option value={2}>2 Days / Week</option>
                <option value={3}>3 Days / Week</option>
                <option value={4}>4 Days / Week</option>
                <option value={5}>5 Days / Week</option>
                <option value={6}>6 Days / Week</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#19211c] block mb-1">
                Workout Location
              </label>
              <select
                value={formData.workoutLocation || 'commercial_gym'}
                onChange={(e) =>
                  setFormData({ ...formData, workoutLocation: e.target.value as WorkoutLocation })
                }
                className="w-full rounded-xl border border-[#d9d0bf] bg-[#ffffff] p-2.5 text-xs text-[#19211c] focus:border-[#1f4d36] focus:outline-none"
              >
                {workoutLocations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Available Equipment */}
          <div>
            <label className="text-xs font-semibold text-[#19211c] block mb-2">
              Available Equipment
            </label>
            <div className="flex flex-wrap gap-2">
              {equipmentList.map((eq) => {
                const isSelected = formData.availableEquipment.includes(eq);
                return (
                  <button
                    type="button"
                    key={eq}
                    onClick={() => toggleEquipment(eq)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                      isSelected
                        ? 'bg-[#1f4d36] text-white'
                        : 'bg-[#fbf8f2] border border-[#d9d0bf] text-[#576159] hover:border-[#1f4d36]'
                    }`}
                  >
                    {eq}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Injuries & Limitations */}
          <div>
            <label className="text-xs font-semibold text-[#19211c] block mb-1">
              Injuries, Joint Precautions, or Movement Limitations
            </label>
            <textarea
              rows={2}
              value={formData.injuriesOrLimitations || ''}
              onChange={(e) =>
                setFormData({ ...formData, injuriesOrLimitations: e.target.value })
              }
              placeholder="e.g. Lumbar disc sensitivity, shoulder impingement, patellar tendon discomfort..."
              className="w-full rounded-xl border border-[#d9d0bf] bg-[#ffffff] p-3 text-xs text-[#19211c] placeholder-[#838e85] focus:border-[#1f4d36] focus:outline-none"
            />
          </div>

          {/* Modal Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f4efe4] pt-4">
            <span className="text-[11px] text-[#838e85]">
              Changes auto-update active routine programming
            </span>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#d9d0bf] px-4 py-2 text-xs font-medium text-[#576159] hover:bg-[#f4efe4] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center space-x-1.5 rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#173b29] transition-all"
              >
                {showSavedFeedback ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Saved</span>
                  </>
                ) : (
                  <span>Save parameters</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
