import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plus, Scale, Calendar, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';

export default function WeightTracker() {
  const navigate = useNavigate();
  const [weightHistory, setWeightHistory] = useState([]);
  const [currentWeight, setCurrentWeight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    weight: '',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  useEffect(() => {
    fetchWeightData();
  }, []);

  const fetchWeightData = async () => {
    try {
      setLoading(true);
      const [historyRes, latestRes] = await Promise.all([
        api.get('/weight/history'),
        api.get('/weight/latest')
      ]);
      
      // Sort weight entries by actual date (ascending) and format for chart
      const sortedHistory = (historyRes.data || [])
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .map(entry => ({
          ...entry,
          formattedDate: new Date(entry.date).toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
          }),
          dateValue: new Date(entry.date).getTime()
        }));
      
      setWeightHistory(sortedHistory);
      setCurrentWeight(latestRes.data?.weight || null);
    } catch (error) {
      console.error('Weight data fetch error:', error);
      toast.error('Failed to load weight data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.weight || formData.weight <= 0) {
      toast.error('Please enter a valid weight');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/weight', {
        weight: parseFloat(formData.weight),
        date: formData.date,
        notes: formData.notes.trim() || undefined
      });

      toast.success('Weight logged successfully');
      
      // Reset form
      setFormData({
        weight: '',
        date: new Date().toISOString().split('T')[0],
        notes: ''
      });
      
      // Refresh data
      fetchWeightData();
      
      // Dispatch weight update event
      window.dispatchEvent(new CustomEvent('weightUpdated'));
      
    } catch (error) {
      console.error('Weight log error:', error);
      toast.error('Failed to log weight');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const deleteWeight = async (id) => {
    if (!window.confirm('Are you sure you want to delete this weight entry?')) return;
    
    try {
      await api.delete(`/weight/${id}`);
      toast.success('Weight entry deleted');
      fetchWeightData();
    } catch (error) {
      console.error('Delete weight error:', error);
      toast.error('Failed to delete weight entry');
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border border-white/20 dark:border-gray-700 rounded-lg p-3 shadow-lg">
          <p className="text-gray-800 dark:text-white font-medium">{data.formattedDate}</p>
          <p className="text-blue-600 dark:text-blue-400 font-semibold">{payload[0].value} kg</p>
          {data.notes && <p className="text-gray-600 dark:text-gray-300 text-sm mt-1">{data.notes}</p>}
        </div>
      );
    }
    return null;
  };

  // Calculate weight trend
  const calculateTrend = () => {
    if (weightHistory.length < 2) return null;
    
    const firstWeight = weightHistory[0].weight;
    const lastWeight = weightHistory[weightHistory.length - 1].weight;
    const difference = lastWeight - firstWeight;
    
    if (Math.abs(difference) < 0.1) return 'stable';
    return difference > 0 ? 'up' : 'down';
  };

  const trend = calculateTrend();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-white/10 rounded-lg w-48 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 h-96 bg-white/10 rounded-2xl"></div>
              <div className="h-96 bg-white/10 rounded-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Weight Tracker</h1>
            <p className="text-slate-300">Monitor your weight progress over time</p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors duration-200"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart */}
          <div className="lg:col-span-2 bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">Weight Progress</h2>
              {trend && (
                <div className="flex items-center gap-2">
                  {trend === 'up' && (
                    <>
                      <TrendingUp className="w-5 h-5 text-red-400" />
                      <span className="text-red-400 font-medium">Gaining</span>
                    </>
                  )}
                  {trend === 'down' && (
                    <>
                      <TrendingDown className="w-5 h-5 text-green-400" />
                      <span className="text-green-400 font-medium">Losing</span>
                    </>
                  )}
                  {trend === 'stable' && (
                    <>
                      <Minus className="w-5 h-5 text-yellow-400" />
                      <span className="text-yellow-400 font-medium">Stable</span>
                    </>
                  )}
                </div>
              )}
            </div>
            
            {weightHistory.length > 0 ? (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis 
                      dataKey="formattedDate"
                      stroke="rgba(255,255,255,0.7)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="rgba(255,255,255,0.7)"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      domain={['dataMin - 2', 'dataMax + 2']}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line 
                      type="monotone" 
                      dataKey="weight" 
                      stroke="#3b82f6" 
                      strokeWidth={3}
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-80 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-6xl mb-4">📊</div>
                  <h3 className="text-xl font-semibold text-white mb-2">No Weight Data</h3>
                  <p className="text-slate-300">Start logging your weight to see progress</p>
                </div>
              </div>
            )}
          </div>

          {/* Add Weight Form */}
          <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6">
            <h2 className="text-xl font-semibold text-white mb-6">Log Weight</h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Weight (kg)
                </label>
                <div className="relative">
                  <Scale className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="number"
                    name="weight"
                    value={formData.weight}
                    onChange={handleChange}
                    step="0.1"
                    min="0"
                    required
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter weight"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Notes (optional)
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows={3}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Add notes about your weight..."
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Logging...
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5" />
                    Log Weight
                  </>
                )}
              </button>
            </form>

            {/* Current Weight Display */}
            {currentWeight && (
              <div className="mt-6 p-4 bg-emerald-500/20 border border-emerald-500/30 rounded-lg">
                <div className="text-center">
                  <p className="text-slate-300 text-sm">Current Weight</p>
                  <p className="text-2xl font-bold text-emerald-400">{currentWeight} kg</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Weight History */}
        {weightHistory.length > 0 && (
          <div className="mt-6 bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6">
            <h2 className="text-xl font-semibold text-white mb-6">Recent Entries</h2>
            
            <div className="space-y-3">
              {weightHistory.slice(-10).reverse().map((entry) => (
                <div key={entry._id} className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-4">
                      <span className="text-lg font-semibold text-white">{entry.weight} kg</span>
                      <div>
                        <span className="text-slate-300">{entry.formattedDate}</span>
                        {entry.notes && (
                          <p className="text-slate-400 text-sm mt-1">{entry.notes}</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteWeight(entry._id)}
                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-colors duration-200"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}