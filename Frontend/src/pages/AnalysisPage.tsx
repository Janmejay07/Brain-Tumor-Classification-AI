import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Brain, AlertTriangle, CheckCircle, Download, ArrowLeft, Activity } from 'lucide-react';
import { AnalysisResult } from '../lib/api';
import VisualizationCharts from '../components/VisualizationCharts';

const AnalysisPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const analysisResult: AnalysisResult | undefined = location.state?.analysisResult;
  const imageUrl = location.state?.imageUrl || analysisResult?.originalImageData;
  const [isAnalyzing, setIsAnalyzing] = useState(!analysisResult);
  const [progress, setProgress] = useState(0);
  const [showResults, setShowResults] = useState(!!analysisResult);
  const hasTumor = analysisResult ? analysisResult.predicted_index !== 2 : false;

  // Render backend results directly without synthesizing extra summary text.
  const results = analysisResult ? {
    confidence: analysisResult.confidence,
    classification: analysisResult.tumorType,
    riskLevel: analysisResult.riskLevel,
    size: analysisResult.size,
    region: analysisResult.region,
    severity: analysisResult.severity,
    heatmapImage: analysisResult.heatmapImageData,
    detailedReport: analysisResult.detailedReport,
    visualizationData: analysisResult.visualizationData,
    metrics: analysisResult.metrics,
  } : null;
  const metricEntries = results?.metrics
    ? [
        { label: 'Accuracy', value: results.metrics.accuracy },
        { label: 'Precision', value: results.metrics.precision },
        { label: 'Recall', value: results.metrics.recall },
        { label: 'F1 Score', value: results.metrics.f1_score },
      ].filter((metric): metric is { label: string; value: number } => typeof metric.value === 'number')
    : [];

  useEffect(() => {
    if (!imageUrl) {
      navigate('/upload');
      return;
    }

    // If results already available, skip loading
    if (analysisResult) {
      return;
    }

    // Simulate analysis progress (this shouldn't happen if API call worked)
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setTimeout(() => {
            setIsAnalyzing(false);
            setShowResults(true);
          }, 500);
          return 100;
        }
        return prev + 2;
      });
    }, 50);

    return () => clearInterval(timer);
  }, [imageUrl, navigate, analysisResult]);

  if (!imageUrl) {
    return null;
  }

  return (
    <div className="min-h-screen pt-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate('/upload')}
          className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-8 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Upload</span>
        </motion.button>

        {isAnalyzing ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto"
          >
            <div className="bg-white rounded-3xl shadow-xl p-12 text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="w-24 h-24 mx-auto mb-8"
              >
                <Brain className="w-full h-full text-blue-600" />
              </motion.div>

              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Analyzing MRI Scan...
              </h2>
              <p className="text-gray-600 mb-8">
                Our AI is processing your image using advanced deep learning algorithms
              </p>

              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Analysis Progress</span>
                  <span className="font-semibold text-blue-600">{progress}%</span>
                </div>
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3 text-left">
                {[
                  { label: 'Loading neural network', done: progress > 20 },
                  { label: 'Processing image data', done: progress > 40 },
                  { label: 'Detecting anomalies', done: progress > 60 },
                  { label: 'Generating heat maps', done: progress > 80 },
                  { label: 'Finalizing report', done: progress > 95 },
                ].map((step, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center space-x-3"
                  >
                    {step.done ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <Activity className="w-5 h-5 text-gray-400 animate-pulse" />
                    )}
                    <span className={step.done ? 'text-gray-900' : 'text-gray-500'}>
                      {step.label}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        ) : showResults && results ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-8"
          >
            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="inline-block mb-4"
              >
                {hasTumor ? (
                  <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
                    <AlertTriangle className="w-10 h-10 text-red-600" />
                  </div>
                ) : (
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                )}
              </motion.div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Analysis Complete
              </h1>
              {analysisResult?.prediction && (
                <p className="text-lg text-gray-600 mb-3">
                  {analysisResult.prediction}
                </p>
              )}
              {analysisResult?.model_name && (
                <div className="inline-flex items-center space-x-2 bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium">
                  <Activity className="w-4 h-4" />
                  <span>Generated by: {analysisResult.model_name}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white rounded-3xl shadow-xl overflow-hidden"
              >
                <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-6">
                  <h2 className="text-2xl font-bold text-white">Original Scan</h2>
                </div>
                <div className="p-6">
                  <img
                    src={imageUrl}
                    alt="Original MRI"
                    className="w-full h-96 object-contain bg-gray-900 rounded-xl"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white rounded-3xl shadow-xl overflow-hidden"
              >
                <div className="bg-gradient-to-r from-cyan-600 to-teal-600 p-6">
                  <h2 className="text-2xl font-bold text-white">Heat Map Analysis</h2>
                </div>
                <div className="p-6">
                  <div className="relative">
                    {results?.heatmapImage ? (
                      <img
                        src={results.heatmapImage}
                        alt="Heatmap Analysis"
                        className="w-full h-96 object-contain bg-gray-900 rounded-xl"
                      />
                    ) : null}
                  </div>
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-white rounded-3xl shadow-xl p-8"
            >
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-700 font-medium">Confidence Level</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {((results?.confidence || 0) * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${(results?.confidence || 0) * 100}%` }}
                    transition={{ duration: 1, delay: 0.6 }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {analysisResult?.tumorType && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6"
                  >
                    <div className="text-sm text-gray-600 mb-2">Classification</div>
                    <div className="text-xl font-bold text-gray-900">{analysisResult.tumorType}</div>
                  </motion.div>
                )}
                {analysisResult?.riskLevel && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 }}
                    className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6"
                  >
                    <div className="text-sm text-gray-600 mb-2">Risk Level</div>
                    <div className="text-xl font-bold text-gray-900">{analysisResult.riskLevel}</div>
                  </motion.div>
                )}
                {analysisResult?.size && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.9 }}
                    className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6"
                  >
                    <div className="text-sm text-gray-600 mb-2">Estimated Size</div>
                    <div className="text-xl font-bold text-gray-900">{analysisResult.size}</div>
                  </motion.div>
                )}
                {analysisResult?.region && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.0 }}
                    className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6"
                  >
                    <div className="text-sm text-gray-600 mb-2">Region</div>
                    <div className="text-xl font-bold text-gray-900">{analysisResult.region}</div>
                  </motion.div>
                )}
              </div>

              {results?.detailedReport && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                  className="bg-white border-2 border-gray-200 rounded-2xl shadow-lg mb-8 overflow-hidden"
                >
                  <div className="p-8">
                    <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                      <div className="whitespace-pre-wrap text-gray-700 leading-relaxed font-mono text-sm">
                        {results.detailedReport}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-6 mb-8">
                <div className="flex items-start space-x-4">
                  <AlertTriangle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-bold text-yellow-900 mb-2">
                      Important Medical Notice
                    </h3>
                    <p className="text-yellow-800">
                      This AI analysis is designed to assist healthcare professionals and should not be used as a standalone diagnostic tool. Please consult with a qualified medical professional for proper diagnosis and treatment planning.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-shadow flex items-center justify-center space-x-2"
                >
                  <Download className="w-5 h-5" />
                  <span>Download Full Report</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/upload')}
                  className="flex-1 py-4 bg-white text-blue-600 border-2 border-blue-600 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-shadow"
                >
                  Analyze Another Scan
                </motion.button>
              </div>
            </motion.div>

            {/* Visualization Charts Section - Show whenever backend provides them */}
            {results?.visualizationData && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <VisualizationCharts
                  visualizationData={results.visualizationData}
                />
              </motion.div>
            )}
          </motion.div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">No analysis results available. Please upload an image.</p>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/upload')}
              className="mt-4 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-shadow"
            >
              Go to Upload
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalysisPage;
