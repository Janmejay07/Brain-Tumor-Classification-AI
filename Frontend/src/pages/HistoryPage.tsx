import { motion } from 'framer-motion';
import { History, Calendar, Brain, TrendingUp, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

const HistoryPage = () => {
  const mockHistory = [
    {
      id: 1,
      date: '2025-11-02',
      time: '14:30',
      classification: 'Glioblastoma',
      confidence: 94.7,
      riskLevel: 'High',
    },
    {
      id: 2,
      date: '2025-10-28',
      time: '10:15',
      classification: 'Meningioma',
      confidence: 89.3,
      riskLevel: 'Medium',
    },
    {
      id: 3,
      date: '2025-10-22',
      time: '16:45',
      classification: 'No Tumor Detected',
      confidence: 96.8,
      riskLevel: 'Low',
    },
  ];

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'High':
        return 'from-red-500 to-orange-500';
      case 'Medium':
        return 'from-yellow-500 to-orange-500';
      case 'Low':
        return 'from-green-500 to-emerald-500';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  return (
    <div className="min-h-screen pt-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <div className="flex items-center space-x-3 mb-4">
            <History className="w-8 h-8 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-900">Analysis History</h1>
          </div>
          <p className="text-lg text-gray-600">
            View and manage your previous MRI scan analyses
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {[
            { icon: Brain, label: 'Total Scans', value: '12', color: 'blue' },
            { icon: TrendingUp, label: 'This Month', value: '3', color: 'cyan' },
            { icon: FileText, label: 'Reports', value: '8', color: 'teal' },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl shadow-lg p-8"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 mb-2">{stat.label}</p>
                    <p className="text-4xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                  <div className={`w-16 h-16 bg-gradient-to-br from-${stat.color}-500 to-${stat.color}-600 rounded-xl flex items-center justify-center`}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {mockHistory.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-xl p-12 text-center"
          >
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <History className="w-12 h-12 text-gray-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              No Analysis History Yet
            </h2>
            <p className="text-gray-600 mb-8">
              Start by uploading your first MRI scan for analysis
            </p>
            <Link to="/upload">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-shadow"
              >
                Upload MRI Scan
              </motion.button>
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {mockHistory.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -4 }}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all overflow-hidden"
              >
                <div className="flex flex-col md:flex-row">
                  <div className={`md:w-2 bg-gradient-to-b ${getRiskColor(item.riskLevel)}`} />

                  <div className="flex-1 p-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                      <div className="flex-1 mb-4 md:mb-0">
                        <div className="flex items-center space-x-3 mb-3">
                          <Calendar className="w-5 h-5 text-gray-400" />
                          <span className="text-gray-600">
                            {item.date} at {item.time}
                          </span>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-900 mb-2">
                          {item.classification}
                        </h3>
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-600">Confidence:</span>
                            <span className="text-sm font-semibold text-blue-600">
                              {item.confidence}%
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-600">Risk:</span>
                            <span className={`text-sm font-semibold ${
                              item.riskLevel === 'High' ? 'text-red-600' :
                              item.riskLevel === 'Medium' ? 'text-yellow-600' :
                              'text-green-600'
                            }`}>
                              {item.riskLevel}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex space-x-3">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold shadow-md hover:shadow-lg transition-shadow"
                        >
                          View Details
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
                        >
                          Download
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;
