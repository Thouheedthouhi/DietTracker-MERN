import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Utensils, Droplets, Scale, Activity, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';

export default function History() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('meals');
  const [historyData, setHistoryData] = useState({
    meals: [],
    water: [],
    weight: [],
    activities: []
  });
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    fetchAllHistory();
  }, []);

  useEffect(() => {
    filterData();
  }, [activeTab, historyData, searchTerm, dateFilter]);

  const fetchAllHistory = async () => {
    try {
      setLoading(true);
      
      // Fetch all history data in parallel
      const [mealsRes, waterRes, weightRes, activitiesRes] = await Promise.all([
        api.get('/meals/history'),
        api.get('/water/history'),
        api.get('/weight/history'),
        api.get('/activities/history')
      ]);

      setHistoryData({
        meals: mealsRes.data.history || [],
        water: waterRes.data || [],
        weight: weightRes.data || [],
        activities: activitiesRes.data.activities || []
      });
      
      setError('');
    } catch (err) {
      console.error('History fetch error:', err);
      setError('Failed to load history data');
      toast.error('Failed to load history data');
    } finally {
      setLoading(false);
    }
  };

  const filterData = () => {
    let data = [];
    
    switch (activeTab) {
      case 'meals':
        data = historyData.meals;
        break;
      case 'water':
        data = historyData.water;
        break;
      case 'weight':
        data = historyData.weight;
        break;
      case 'activity':
        data = historyData.activities;
        break;
      default:
        data = [];
    }

    // Apply search filter
    if (searchTerm) {
      data = data.filter(item => {
        if (activeTab === 'meals') {
          return item.date.includes(searchTerm) || 
                 (item.totalCalories && item.totalCalories.toString().includes(searchTerm));
        } else if (activeTab === 'water') {
          return item._id && item._id.year.toString().includes(searchTerm);
        } else if (activeTab === 'weight') {
          return item.date.includes(searchTerm) || 
                 (item.weight && item.weight.toString().includes(searchTerm));
        } else if (activeTab === 'activity') {
          return item.date.includes(searchTerm);
        }
        return false;
      });
    }

    // Apply date filter
    if (dateFilter) {
      data = data.filter(item => {
        if (activeTab === 'meals') {
          return item.date.startsWith(dateFilter);
        } else if (activeTab === 'water') {
          const itemDate = new Date(item.date);
          return itemDate.toISOString().split('T')[0] === dateFilter;
        } else if (activeTab === 'weight') {
          return item.date.startsWith(dateFilter);
        } else if (activeTab === 'activity') {
          return item.date.startsWith(dateFilter);
        }
        return false;
      });
    }

    setFilteredData(data);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const exportToCSV = () => {
    let csvContent = '';
    let filename = '';

    switch (activeTab) {
      case 'meals':
        csvContent = 'Date,Calories,Protein (g),Carbs (g),Fat (g),Meal Count\n';
        csvContent += filteredData.map(day => 
          `${day.date},${day.totalCalories || 0},${day.totalProtein || 0},${day.totalCarbs || 0},${day.totalFat || 0},${day.mealCount || 0}`
        ).join('\n');
        filename = 'meal-history.csv';
        break;
        
      case 'water':
        csvContent = 'Date,Total Amount (ml),Target (ml)\n';
        csvContent += filteredData.map(day => 
          `${day._id.year}-${String(day._id.month).padStart(2, '0')}-${String(day._id.day).padStart(2, '0')},${day.totalAmount || 0},${day.target || 3500}`
        ).join('\n');
        filename = 'water-history.csv';
        break;
        
      case 'weight':
        csvContent = 'Date,Weight (kg),Notes\n';
        csvContent += filteredData.map(entry => 
          `${entry.date.split('T')[0]},${entry.weight || 0},"${entry.notes || ''}"`
        ).join('\n');
        filename = 'weight-history.csv';
        break;
        
      case 'activity':
        csvContent = 'Date,Activity Type,Duration (min),Calories Burned,Intensity\n';
        csvContent += filteredData.map(activity => 
          `${activity.date.split('T')[0]},${activity.activityType || ''},${activity.duration || 0},${activity.caloriesBurned || 0},${activity.intensity || ''}`
        ).join('\n');
        filename = 'activity-history.csv';
        break;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('History exported to CSV!');
  };

  const renderTableHeader = () => {
    switch (activeTab) {
      case 'meals':
        return (
          <tr className="bg-gray-100 dark:bg-gray-700">
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Calories</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Protein</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Carbs</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Fat</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Meals</th>
          </tr>
        );
      case 'water':
        return (
          <tr className="bg-gray-100 dark:bg-gray-700">
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Amount</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Target</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Progress</th>
          </tr>
        );
      case 'weight':
        return (
          <tr className="bg-gray-100 dark:bg-gray-700">
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Weight</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Notes</th>
          </tr>
        );
      case 'activity':
        return (
          <tr className="bg-gray-100 dark:bg-gray-700">
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Activity</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Duration</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Calories</th>
          </tr>
        );
      default:
        return null;
    }
  };

  const renderTableRow = (item, index) => {
    switch (activeTab) {
      case 'meals':
        return (
          <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {formatDate(item.date)}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.totalCalories || 0}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.totalProtein || 0}g
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.totalCarbs || 0}g
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.totalFat || 0}g
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.mealCount || 0}
            </td>
          </tr>
        );
      case 'water':
        return (
          <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {`${item._id.year}-${String(item._id.month).padStart(2, '0')}-${String(item._id.day).padStart(2, '0')}`}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.totalAmount || 0}ml
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.target || 3500}ml
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                <div 
                  className="bg-blue-600 h-2 rounded-full" 
                  style={{ width: `${Math.min(100, ((item.totalAmount || 0) / (item.target || 3500)) * 100)}%` }}
                ></div>
              </div>
            </td>
          </tr>
        );
      case 'weight':
        return (
          <tr key={item._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {formatDate(item.date)}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.weight} kg
            </td>
            <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
              {item.notes || '-'}
            </td>
          </tr>
        );
      case 'activity':
        return (
          <tr key={item._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {formatDate(item.date)}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white capitalize">
              {item.activityType?.replace('_', ' ') || '-'}
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.duration || 0} min
            </td>
            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
              {item.caloriesBurned || 0} cal
            </td>
          </tr>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-white/20 rounded-lg w-48 mb-8"></div>
            <div className="flex space-x-4 mb-6">
              <div className="h-10 bg-white/20 rounded-lg w-24"></div>
              <div className="h-10 bg-white/20 rounded-lg w-24"></div>
              <div className="h-10 bg-white/20 rounded-lg w-24"></div>
              <div className="h-10 bg-white/20 rounded-lg w-24"></div>
            </div>
            <div className="h-96 bg-white/20 rounded-2xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">History</h1>
            <p className="text-gray-600 dark:text-gray-300">View your nutrition and fitness history</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-gray-800 dark:text-white rounded-lg transition-colors duration-200"
            >
              Back to Dashboard
            </button>
            {filteredData.length > 0 && (
              <button
                onClick={exportToCSV}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors duration-200 flex items-center gap-2"
              >
                Export CSV
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveTab('meals')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors duration-200 ${
              activeTab === 'meals'
                ? 'bg-purple-600 text-white'
                : 'bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-600/70'
            }`}
          >
            <Utensils className="w-4 h-4" />
            Meals
          </button>
          
          <button
            onClick={() => setActiveTab('water')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors duration-200 ${
              activeTab === 'water'
                ? 'bg-purple-600 text-white'
                : 'bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-600/70'
            }`}
          >
            <Droplets className="w-4 h-4" />
            Water
          </button>
          
          <button
            onClick={() => setActiveTab('weight')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors duration-200 ${
              activeTab === 'weight'
                ? 'bg-purple-600 text-white'
                : 'bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-600/70'
            }`}
          >
            <Scale className="w-4 h-4" />
            Weight
          </button>
          
          <button
            onClick={() => setActiveTab('activity')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors duration-200 ${
              activeTab === 'activity'
                ? 'bg-purple-600 text-white'
                : 'bg-white/50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-600/70'
            }`}
          >
            <Activity className="w-4 h-4" />
            Activity
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/80 dark:bg-gray-700/80 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white/80 dark:bg-gray-700/80 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          
          {(searchTerm || dateFilter) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setDateFilter('');
              }}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors duration-200"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Data Table */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border border-white/30 dark:border-gray-700/50 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead>
                {renderTableHeader()}
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredData.length > 0 ? (
                  filteredData.map((item, index) => renderTableRow(item, index))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                          {activeTab === 'meals' && <Utensils className="w-8 h-8 text-gray-400" />}
                          {activeTab === 'water' && <Droplets className="w-8 h-8 text-gray-400" />}
                          {activeTab === 'weight' && <Scale className="w-8 h-8 text-gray-400" />}
                          {activeTab === 'activity' && <Activity className="w-8 h-8 text-gray-400" />}
                        </div>
                        <p className="text-lg font-medium mb-1">No data found</p>
                        <p>There's no {activeTab} data matching your filters</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}