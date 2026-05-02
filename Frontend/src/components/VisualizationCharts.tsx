import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';
import { AnalysisResult } from '../lib/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

interface VisualizationChartsProps {
  visualizationData: AnalysisResult['visualizationData'];
}

const VisualizationCharts = ({ visualizationData }: VisualizationChartsProps) => {
  if (!visualizationData) {
    return null;
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
      },
    },
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl p-8 mt-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Data Visualizations</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Confidence Distribution Pie Chart */}
        {visualizationData.confidence_distribution && (
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Confidence Distribution</h3>
            <div className="h-64">
              <Pie
                data={{
                  labels: ['Tumor Detected', 'Healthy'],
                  datasets: [
                    {
                      data: [
                        visualizationData.confidence_distribution.tumor,
                        visualizationData.confidence_distribution.healthy,
                      ],
                      backgroundColor: ['#ef4444', '#10b981'],
                      borderWidth: 2,
                    },
                  ],
                }}
                options={chartOptions}
              />
            </div>
          </div>
        )}

        {/* 2. Class Probability Distribution */}
        {visualizationData.class_probabilities && (
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Class Probabilities</h3>
            <div className="h-64">
              <Bar
                data={{
                  labels: ['Glioma', 'Meningioma', 'No Tumor', 'Pituitary'],
                  datasets: [
                    {
                      label: 'Probability (%)',
                      data: [
                        visualizationData.class_probabilities.glioma,
                        visualizationData.class_probabilities.meningioma,
                        visualizationData.class_probabilities.no_tumor,
                        visualizationData.class_probabilities.pituitary,
                      ],
                      backgroundColor: ['#ef4444', '#3b82f6', '#10b981', '#8b5cf6'],
                      borderWidth: 1,
                    },
                  ],
                }}
                options={{
                  ...chartOptions,
                  scales: {
                    y: {
                      beginAtZero: true,
                      max: 100,
                      title: {
                        display: true,
                        text: 'Percentage (%)',
                      },
                    },
                  },
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisualizationCharts;

