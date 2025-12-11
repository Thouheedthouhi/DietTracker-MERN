import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import ProgressCircle from '../components/ProgressCircle';
import MealCard from '../components/MealCard';
import { Plus, Flame, Target, Apple, Dumbbell, Droplets } from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [meals, setMeals] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totals, setTotals] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  const [totalCaloriesBurned, setTotalCaloriesBurned] = useState(0);
  const [waterIntake, setWaterIntake] = useState(0);
  const [waterGoal, setWaterGoal] = useState(8);

  useEffect(() => {
    fetchTodaysData();
    
    // Listen for meal and activity additions
    const handleDataUpdate = () => {
      fetchTodaysData();
    };
    
    window.addEventListener('mealAdded', handleDataUpdate);
    window.addEventListener('activityAdded', handleDataUpdate);
    window.addEventListener('settingsUpdated', handleDataUpdate);
    
    return () => {
      window.removeEventListener('mealAdded', handleDataUpdate);
      window.removeEventListener('activityAdded', handleDataUpdate);
      window.removeEventListener('settingsUpdated', handleDataUpdate);
    };
  }, []);

  const fetchTodaysData = async () => {
    try {
      setLoading(true);
      
      // Fetch all data in parallel
      const [mealsResponse, activitiesResponse, waterResponse] = await Promise.all([
        api.get('/meals/today'),
        api.get('/activities/today').catch(() => ({ data: { activities: [], totalCaloriesBurned: 0 } })),
        api.get('/water/today').catch(() => ({ data: { total: 0, goal: 8 } }))
      ]);
      
      setMeals(mealsResponse.data.meals || []);
      setTotals(mealsResponse.data.totals || { calories: 0, protein: 0, carbs: 0, fat: 0 });
      setActivities(activitiesResponse.data.activities || []);
      setTotalCaloriesBurned(activitiesResponse.data.totalCaloriesBurned || 0);
      setWaterIntake(waterResponse.data.total || 0);
      setWaterGoal(waterResponse.data.goal || 8);
      setError('');
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setError(err.response?.data?.message || 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMeal = async (mealId) => {
    if (!window.confirm('Are you sure you want to delete this meal?')) return;

    try {
      await api.delete(`/meals/${mealId}`);
      toast.success('Meal deleted successfully');
      // Refresh data to get updated totals
      fetchTodaysData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete meal');
    }
  };

  const calorieTarget = user?.useCustomTarget 
    ? (user?.customCalorieTarget || 2000)
    : (user?.calorieTarget || 2000);
  const netCalories = totals.calories - totalCaloriesBurned;
  const remaining = Math.max(0, calorieTarget - netCalories);
  const percentage = Math.min(100, (netCalories / calorieTarget) * 100);
  const waterPercentage = Math.min(100, (waterIntake / waterGoal) * 100);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-700 dark:text-gray-300 text-lg">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-lg">
            Track your daily nutrition and fitness journey
          </p>
        </div>

        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-6 rounded">
            {error}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-purple-100 dark:bg-purple-900/50 mr-4">
                <Flame className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Net Calories</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{netCalories}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border-l-4 border-green-500">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/50 mr-4">
                <Target className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Remaining</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{remaining}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900/50 mr-4">
                <Droplets className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Water Intake</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{waterIntake}/{waterGoal} glasses</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border-l-4 border-orange-500">
            <div className="flex items-center">
              <div className="p-3 rounded-lg bg-orange-100 dark:bg-orange-900/50 mr-4">
                <Dumbbell className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Calories Burned</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalCaloriesBurned}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Calorie Progress */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Calorie Progress</h2>
            <div className="flex flex-col md:flex-row items-center">
              <div className="w-48 h-48 mb-6 md:mb-0 md:mr-8">
                <ProgressCircle
                  current={netCalories}
                  target={calorieTarget}
                  size={180}
                />
              </div>
              <div className="flex-1">
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-600 dark:text-gray-300">Consumed</span>
                      <span className="font-medium text-gray-900 dark:text-white">{totals.calories} cal</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                      <div 
                        className="bg-blue-600 h-2.5 rounded-full" 
                        style={{ width: `${Math.min(100, (totals.calories / calorieTarget) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-600 dark:text-gray-300">Burned</span>
                      <span className="font-medium text-gray-900 dark:text-white">{totalCaloriesBurned} cal</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                      <div 
                        className="bg-red-600 h-2.5 rounded-full" 
                        style={{ width: `${Math.min(100, (totalCaloriesBurned / calorieTarget) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-600 dark:text-gray-300">Net</span>
                      <span className="font-medium text-gray-900 dark:text-white">{netCalories} cal</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                      <div 
                        className="bg-purple-600 h-2.5 rounded-full" 
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Macros and Water */}
          <div className="space-y-8">
            {/* Macros */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Macronutrients</h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-3">
                    <Apple className="w-8 h-8 text-red-600 dark:text-red-400" />
                  </div>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">Protein</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">{totals.protein}g</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center mx-auto mb-3">
                    <Apple className="w-8 h-8 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">Carbs</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">{totals.carbs}g</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mx-auto mb-3">
                    <Apple className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                  </div>
                  <p className="text-gray-600 dark:text-gray-300 text-sm">Fat</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">{totals.fat}g</p>
                </div>
              </div>
            </div>

            {/* Water Progress */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Water Intake</h2>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-600 dark:text-gray-300">Today's Progress</span>
                <span className="font-medium text-gray-900 dark:text-white">{waterIntake}/{waterGoal} glasses</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4 dark:bg-gray-700 mb-4">
                <div 
                  className="bg-blue-600 h-4 rounded-full" 
                  style={{ width: `${waterPercentage}%` }}
                ></div>
              </div>
              <button
                onClick={() => navigate('/water-intake')}
                className="w-full py-2 px-4 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
              >
                Log Water Intake
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <button
            onClick={() => navigate('/add-meal')}
            className="flex items-center justify-center gap-3 py-4 px-6 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl shadow-lg hover:from-green-600 hover:to-emerald-700 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span className="font-bold text-lg">Add Meal</span>
          </button>
          <button
            onClick={() => navigate('/activity')}
            className="flex items-center justify-center gap-3 py-4 px-6 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-xl shadow-lg hover:from-purple-600 hover:to-indigo-700 transition-all"
          >
            <Dumbbell className="w-5 h-5" />
            <span className="font-bold text-lg">Log Activity</span>
          </button>
        </div>

        {/* Recent Meals */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Meals</h2>
            <button 
              onClick={() => navigate('/add-meal')}
              className="text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300"
            >
              View All
            </button>
          </div>

          {meals.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <Apple className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-2">No meals logged yet</p>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
                Add your first meal to start tracking your nutrition!
              </p>
              <button
                onClick={() => navigate('/add-meal')}
                className="py-2 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Add Meal
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {meals.slice(0, 3).map(meal => (
                <MealCard
                  key={meal._id}
                  meal={meal}
                  onDelete={handleDeleteMeal}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}