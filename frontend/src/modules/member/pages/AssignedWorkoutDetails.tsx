import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Zap,
  Target,
  Calendar,
  X,
  Info,
} from 'lucide-react';
import { API_BASE_URL, memberApi } from '../api/memberApi';
import type {
  AssignedExercise,
  AssignedWorkoutPlan,
} from '../types/member.types';

const ExerciseDetailModal: React.FC<{
  exercise: AssignedExercise | null;
  onClose: () => void;
}> = ({ exercise, onClose }) => {
  const [currentImg, setCurrentImg] = useState(0);
  if (!exercise) return null;

  const getImageUrl = (path?: string) => {
    if (!path) return undefined;
    if (path.startsWith('http')) return path;
    return `${API_BASE_URL}/${path.replace(/\\/g, '/').replace(/^\//, '')}`;
  };

  const images = exercise.images || [];

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-xl"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-white dark:bg-[#1A1F2B] rounded-t-[3rem] sm:rounded-[3.5rem] overflow-hidden shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-black/20 backdrop-blur-md text-white border border-white/20 hover:bg-black/40 transition-all"
        >
          <X size={20} />
        </button>

        <div className="relative aspect-[4/3] bg-gray-200 dark:bg-gray-800 group">
          {images.length > 0 ? (
            <img
              src={getImageUrl(images[currentImg])}
              alt={exercise.exercise}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <Zap size={64} className="opacity-20" />
            </div>
          )}
          {images.length > 1 && (
            <div className="absolute bottom-14 left-0 right-0 flex justify-center gap-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentImg(i)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    i === currentImg ? 'bg-emerald-500 w-4' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-white dark:from-[#1A1F2B] to-transparent" />
        </div>

        <div className="px-8 pb-12 -mt-10 relative z-10">
          <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-black uppercase tracking-[0.2em] mb-4 border border-emerald-500/20">
            {exercise.category || 'General'}
          </span>
          <h2 className="text-3xl font-black text-gray-900 dark:text-white uppercase italic tracking-tighter mb-6 leading-tight">
            {exercise.exercise}
          </h2>

          <div className="grid grid-cols-3 gap-3 mb-8">
            <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-3xl border border-gray-100 dark:border-white/5 flex flex-col items-center gap-1">
              <Zap size={18} className="text-amber-500 mb-1" fill="currentColor" />
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                Sets
              </span>
              <span className="text-sm font-black text-gray-900 dark:text-white">
                {exercise.sets}
              </span>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-3xl border border-gray-100 dark:border-white/5 flex flex-col items-center gap-1">
              <Target size={18} className="text-blue-500 mb-1" />
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                Reps
              </span>
              <span className="text-sm font-black text-gray-900 dark:text-white">
                {exercise.reps}
              </span>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-3xl border border-gray-100 dark:border-white/5 flex flex-col items-center gap-1">
              <Info size={18} className="text-emerald-500 mb-1" />
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
                Weight
              </span>
              <span className="text-sm font-black text-gray-900 dark:text-white">
                {exercise.weight || '--'}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] italic">
              About Exercise
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm font-medium leading-relaxed italic">
              {exercise.description ||
                'Focus on controlled movements and maintain steady breathing throughout the set.'}
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-full mt-10 bg-emerald-500 text-white py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-500/20 active:scale-95 transition-all"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};

const AssignedWorkoutDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<AssignedWorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeDay, setActiveDay] = useState('');
  const [completedDays, setCompletedDays] = useState<string[]>([]);
  const [completedExercises, setCompletedExercises] = useState<number[]>([]);
  const [selectedExercise, setSelectedExercise] =
    useState<AssignedExercise | null>(null);

  useEffect(() => {
    if (!id) return;
    memberApi
      .getWorkoutStatus(id)
      .then((data) => setCompletedDays(data.completedDays || []))
      .catch((err) => console.error('Error checking status:', err));
  }, [id]);

  const isDayCompleted = completedDays.includes(activeDay);

  useEffect(() => {
    if (id && activeDay && !isDayCompleted) {
      const saved = localStorage.getItem(`workout_progress_${id}_${activeDay}`);
      setCompletedExercises(saved ? JSON.parse(saved) : []);
    }
  }, [id, activeDay, isDayCompleted]);

  useEffect(() => {
    if (id && activeDay && completedExercises.length > 0 && !isDayCompleted) {
      localStorage.setItem(
        `workout_progress_${id}_${activeDay}`,
        JSON.stringify(completedExercises),
      );
    } else if (id && activeDay && completedExercises.length === 0) {
      localStorage.removeItem(`workout_progress_${id}_${activeDay}`);
    }
  }, [completedExercises, id, activeDay, isDayCompleted]);

  useEffect(() => {
    const fetchPlan = async () => {
      try {
        const data = await memberApi.getAssignedWorkouts();
        const selected = data.find((p) => p._id === id) || null;
        setPlan(selected);
        const dayNames = [
          'Sunday',
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
        ];
        setActiveDay(dayNames[new Date().getDay()]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlan();
  }, [id]);

  const activeSchedule = plan?.schedule.find((s) => s.day === activeDay);

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#121212] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#121212] flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-bold dark:text-white">Workout Not Found</h2>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 text-emerald-500 font-bold flex items-center gap-2"
        >
          <ArrowLeft size={20} /> Go Back
        </button>
      </div>
    );
  }

  const toggleExercise = (idx: number) => {
    if (isDayCompleted) return;
    if (completedExercises.includes(idx)) {
      setCompletedExercises(completedExercises.filter((i) => i !== idx));
    } else {
      setCompletedExercises([...completedExercises, idx]);
    }
  };

  const handleFinishSession = async () => {
    if (!id) return;
    try {
      const exerciseIds = (activeSchedule?.exercises || [])
        .filter((_, idx) => completedExercises.includes(idx))
        .map((ex) => ex._id);

      await memberApi.logWorkout({
        workoutId: id,
        day: activeDay,
        completedExercises: exerciseIds,
      });

      localStorage.removeItem(`workout_progress_${id}_${activeDay}`);
      setCompletedDays([...completedDays, activeDay]);
      window.dispatchEvent(new Event('workoutCompleted'));
    } catch (err) {
      console.error('Error logging workout:', err);
    }
  };

  const totalExercises = activeSchedule?.exercises.length || 0;
  const pct =
    totalExercises > 0
      ? Math.round((completedExercises.length / totalExercises) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#121212] transition-colors duration-300 font-sans pb-32">
      <div className="bg-[#1A1F2B] dark:bg-[#0D1117] text-white pt-14 px-6 pb-20 rounded-b-[3.5rem] relative shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="absolute top-0 left-0 w-40 h-40 bg-blue-500/5 rounded-full blur-3xl -ml-10 -mt-10" />

        <div className="relative z-10">
          <button
            onClick={() => navigate(-1)}
            className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 mb-8 hover:bg-white/20 active:scale-90 transition-all shadow-lg"
          >
            <ArrowLeft size={24} strokeWidth={2.5} />
          </button>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 mb-2">
              <Calendar size={12} className="text-emerald-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                Personal Plan
              </span>
            </div>
            <h1 className="text-4xl font-black mb-1 leading-tight tracking-tighter uppercase italic">
              {plan.name}
            </h1>
            <p className="text-white/50 text-xs font-bold uppercase tracking-[0.2em]">
              Ready to crush it?
            </p>
          </div>
        </div>

        <div className="absolute -bottom-6 left-6 right-6 flex gap-2 overflow-x-auto scrollbar-hide pb-2">
          {[
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ].map((day) => {
            const hasWorkout = plan.schedule.some(
              (s) => s.day === day && s.exercises?.length > 0,
            );
            return (
              <button
                key={day}
                onClick={() => setActiveDay(day)}
                className={`px-5 py-3 rounded-2xl whitespace-nowrap text-[11px] font-black transition-all shadow-lg flex flex-col items-center gap-1.5 border ${
                  activeDay === day
                    ? 'bg-emerald-500 text-white border-emerald-400 scale-105'
                    : 'bg-white/5 dark:bg-[#1A1F2B] text-gray-400 border-white/5'
                }`}
              >
                <span className="tracking-widest uppercase">
                  {day.substring(0, 3)}
                </span>
                {hasWorkout ? (
                  <div
                    className={`w-1 h-1 rounded-full ${
                      activeDay === day ? 'bg-white' : 'bg-emerald-500'
                    }`}
                  />
                ) : (
                  <div className="w-1 h-1" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-6 mt-10">
        {isDayCompleted ? (
          <div className="bg-emerald-500 text-white rounded-3xl p-8 shadow-xl mb-8 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mb-4 shadow-inner">
              <CheckCircle size={40} className="text-white" strokeWidth={3} />
            </div>
            <h2 className="text-2xl font-black mb-2 uppercase italic tracking-tight">
              Session Complete!
            </h2>
            <p className="text-sm font-bold opacity-90 max-w-[200px]">
              Today&apos;s session is complete. See you next day!
            </p>
            <button
              onClick={() => navigate('/member')}
              className="mt-6 bg-white text-emerald-600 px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-gray-100 transition-colors"
            >
              Go Home
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white dark:bg-[#1A1F2B] rounded-3xl p-6 shadow-xl mb-8 border border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-black text-gray-900 dark:text-white">
                    Daily Progress
                  </h2>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-widest mt-0.5">
                    {completedExercises.length} of {totalExercises} Exercises
                    Completed
                  </p>
                </div>
                <div className="relative w-14 h-14 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="28"
                      cy="28"
                      r="24"
                      stroke="currentColor"
                      strokeWidth="6"
                      fill="transparent"
                      className="text-gray-100 dark:text-gray-800"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r="24"
                      stroke="currentColor"
                      strokeWidth="6"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 24}
                      strokeDashoffset={
                        2 * Math.PI * 24 * (1 - pct / 100)
                      }
                      strokeLinecap="round"
                      className="text-emerald-500 transition-all duration-500 ease-out"
                    />
                  </svg>
                  <span className="absolute text-[10px] font-black dark:text-white">
                    {pct}%
                  </span>
                </div>
              </div>
              <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-500 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-gray-900 dark:text-white">
                Daily Routine
              </h2>
              <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-3 py-1.5 rounded-xl uppercase tracking-widest">
                {activeDay} Session
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {totalExercises > 0 ? (
                activeSchedule!.exercises.map((ex, idx) => (
                  <div
                    key={ex._id || idx}
                    className={`p-5 rounded-[2.5rem] shadow-sm border transition-all flex items-center gap-4 group cursor-pointer ${
                      completedExercises.includes(idx)
                        ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/30 ring-1 ring-emerald-500/20'
                        : 'bg-white dark:bg-[#1A1F2B] border-gray-100 dark:border-gray-800 hover:border-emerald-500/30'
                    }`}
                  >
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExercise(idx);
                      }}
                      className={`w-14 h-14 rounded-3xl flex items-center justify-center font-black text-lg transition-all duration-300 active:scale-95 ${
                        completedExercises.includes(idx)
                          ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 rotate-6'
                          : 'bg-gray-50 dark:bg-gray-800 text-gray-400 group-hover:bg-emerald-500/10 group-hover:text-emerald-500'
                      }`}
                    >
                      {completedExercises.includes(idx) ? (
                        <CheckCircle size={24} />
                      ) : (
                        idx + 1
                      )}
                    </div>
                    <div
                      className="flex-1"
                      onClick={() => setSelectedExercise(ex)}
                    >
                      <h3
                        className={`font-black text-[15px] mb-1.5 transition-colors uppercase tracking-tight ${
                          completedExercises.includes(idx)
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-gray-900 dark:text-white'
                        }`}
                      >
                        {ex.exercise || ex.name}
                      </h3>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5 text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 dark:bg-white/5 px-2 py-1 rounded-lg">
                          <Zap
                            size={12}
                            className="text-amber-500"
                            fill="currentColor"
                          />{' '}
                          {ex.sets} Sets
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 dark:bg-white/5 px-2 py-1 rounded-lg">
                          <Target size={12} className="text-blue-500" />{' '}
                          {ex.reps} Reps
                        </div>
                      </div>
                    </div>
                    <div
                      onClick={() => setSelectedExercise(ex)}
                      className="text-gray-300 group-hover:text-emerald-500 transition-colors p-2"
                    >
                      <Info size={20} />
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-20 flex flex-col items-center justify-center text-center opacity-30">
                  <div className="w-20 h-20 bg-gray-200 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
                    <Clock size={40} className="text-gray-400" />
                  </div>
                  <p className="font-black uppercase tracking-widest text-sm">
                    Rest Day / No Exercises
                  </p>
                  <p className="text-xs font-bold mt-1">
                    Enjoy your recovery!
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <ExerciseDetailModal
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />

      {!isDayCompleted && (
        <div className="fixed bottom-24 left-0 right-0 px-6 z-40 w-full max-w-md mx-auto">
          <button
            onClick={handleFinishSession}
            className="w-full bg-emerald-500 text-white py-5 rounded-[2rem] font-black text-sm shadow-2xl shadow-emerald-500/30 flex items-center justify-center gap-3 active:scale-95 transition-all border-4 border-white dark:border-[#121212] tracking-widest uppercase"
          >
            <CheckCircle size={22} strokeWidth={3} />
            {totalExercises > 0
              ? 'Finish Session'
              : 'Mark Rest Day Complete'}
          </button>
        </div>
      )}
    </div>
  );
};

export default AssignedWorkoutDetails;
