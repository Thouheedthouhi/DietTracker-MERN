import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Minus, Droplets, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import WaterGlasses from '../components/WaterGlasses';

export default function WaterIntake() {
  const navigate = useNavigate();
  const [waterData, setWaterData] = useState({
    totalAmount: 0,
    target: 3500, // 3.5L in ml
    percentage: 0,
    logs: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTodayWater();
  }, []);

  const fetchTodayWater = async () => {
    try {
      setLoading(true);
      const response = await api.get('/water/today');
      setWaterData(response.data);
      setError('');
    } catch (err) {
      console.error('Water fetch error:', err);
      setError('Failed to load water intake data');
      toast.error('Failed to load water intake data');
    } finally {
      setLoading(false);
    }
  };

  const addWater = async (amount) => {
    try {
      const response = await api.post('/water/add', {
        amount,
        target: waterData.target
      });
      
      setWaterData({
        ...response.data,
        logs: [...waterData.logs, response.data.waterLog]
      });
      
      toast.success(`Added ${amount}ml of water!`);
      
      // Dispatch event to update dashboard
      window.dispatchEvent(new Event('waterUpdated'));
    } catch (err) {
      console.error('Water add error:', err);
      toast.error('Failed to add water intake');
    }
  };

  const updateTarget = async (newTarget) => {
    try {
      await api.put('/water/target', { target: newTarget });
      setWaterData(prev => ({ ...prev, target: newTarget }));
      toast.success('Water target updated!');
    } catch (err) {
      console.error('Target update error:', err);
      toast.error('Failed to update water target');
    }
  };

  const handleQuickAdd = (amount) => {
    addWater(amount);
  };

  const handleGlassClick = (glassNumber) => {
    const glassSize = 250; // 250ml per glass
    const newAmount = glassNumber * glassSize;
    addWater(newAmount);
  };

  const totalGlasses = Math.floor(waterData.totalAmount / 250); // 250ml per glass
  const goalGlasses = Math.floor(waterData.target / 250);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-white/20 rounded-lg w-48 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 h-64 bg-white/20 rounded-2xl"></div>
              <div className="h-64 bg-white/20 rounded-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Water Intake</h1>
            <p className="text-gray-600 dark:text-gray-300">Stay hydrated throughout the day</p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-white/20 hover:bg-white/30 text-gray-800 dark:text-white rounded-lg transition-colors duration-200"
          >
            Back to Dashboard
          </button>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Progress Section */}
          <div className="lg:col-span-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border border-white/30 dark:border-gray-700/50 rounded-2xl p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Today's Progress</h2>
            
            <div className="flex flex-col items-center mb-8">
              {/* Progress Circle */}
              <div className="relative w-48 h-48 mb-6">
                <svg className="w-full h-full" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="8"
                    className="dark:stroke-gray-700"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 45}`}
                    strokeDashoffset={`${2 * Math.PI * 45 * (1 - waterData.percentage / 100)}`}
                    transform="rotate(-90 50 50)"
                    className="transition-all duration-500 ease-in-out"
                  />
                  <text
                    x="50"
                    y="50"
                    textAnchor="middle"
                    dy="7"
                    fontSize="20"
                    fontWeight="bold"
                    fill="#1e40af"
                    className="dark:fill-blue-400"
                  >
                    {waterData.percentage}%
                  </text>
                </svg>
              </div>
              
              <div className="text-center">
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {Math.round(waterData.totalAmount / 100) / 10}L
                </p>
                <p className="text-gray-600 dark:text-gray-300">
                  of {Math.round(waterData.target / 100) / 10}L
                </p>
              </div>
            </div>

            {/* Water Glasses */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Glasses Tracker</h3>
              <WaterGlasses 
                totalGlasses={totalGlasses} 
                goal={goalGlasses} 
                onGlassClick={handleGlassClick} 
              />
            </div>
          </div>

          {/* Quick Add Section */}
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border border-white/30 dark:border-gray-700/50 rounded-2xl p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Quick Add</h2>
            
            <div className="space-y-4 mb-6">
              <button
                onClick={() => handleQuickAdd(100)}
                className="w-full py-3 bg-blue-100 hover:bg-blue-200 text-blue-800 dark:bg-blue-900/30 dark:hover:bg-blue-800/50 dark:text-blue-200 font-medium rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add 100ml
              </button>
              
              <button
                onClick={() => handleQuickAdd(250)}
                className="w-full py-3 bg-blue-100 hover:bg-blue-200 text-blue-800 dark:bg-blue-900/30 dark:hover:bg-blue-800/50 dark:text-blue-200 font-medium rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add 250ml (1 Glass)
              </button>
              
              <button
                onClick={() => handleQuickAdd(500)}
                className="w-full py-3 bg-blue-100 hover:bg-blue-200 text-blue-800 dark:bg-blue-900/30 dark:hover:bg-blue-800/50 dark:text-blue-200 font-medium rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add 500ml (2 Glasses)
              </button>
            </div>

            {/* Target Setting */}
            <div className="pt-6 border-t border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Daily Target</h3>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="500"
                  max="10000"
                  step="100"
                  value={waterData.target}
                  onChange={(e) => updateTarget(parseInt(e.target.value) || 3500)}
                  className="flex-1 px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-gray-600 dark:text-gray-300">ml</span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Recommended: 3500ml (14 glasses)
              </p>
            </div>
          </div>
        </div>

        {/* Recent Logs */}
        {waterData.logs.length > 0 && (
          <div className="mt-6 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border border-white/30 dark:border-gray-700/50 rounded-2xl p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Recent Intake</h2>
            
            <div className="space-y-3">
              {waterData.logs.slice(-5).reverse().map((log) => (
                <div key={log._id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-700/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                      <Droplets className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{log.amount}ml</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {new Date(log.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <Calendar className="w-5 h-5 text-gray-400" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}