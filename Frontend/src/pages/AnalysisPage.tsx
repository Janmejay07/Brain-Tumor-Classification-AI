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

  // Use real results if available, otherwise use loading state
  const results = analysisResult ? {
    tumorPresent: analysisResult.prediction === 'Tumor',
    confidence: analysisResult.confidence,
    classification: analysisResult.tumorType || 'N/A',
    riskLevel: analysisResult.riskLevel || 'N/A',
    size: analysisResult.size || 'N/A',
    region: analysisResult.region || 'N/A',
    severity: analysisResult.severity || 'N/A',
    location: analysisResult.locationDetails?.laterality 
      ? `${analysisResult.locationDetails.laterality} - ${analysisResult.locationDetails.depth || 'Unknown'}`
      : 'N/A',
    heatmapImage: analysisResult.heatmapImageData,
    detailedReport: analysisResult.detailedReport,
    visualizationData: analysisResult.visualizationData,
    metrics: analysisResult.metrics,
  } : null;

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
                {results?.tumorPresent ? (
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
              <p className="text-lg text-gray-600 mb-3">
                {results?.tumorPresent
                  ? 'Potential tumor detected - Review detailed results below'
                  : 'No abnormalities detected'}
              </p>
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
                    ) : (
                      <div className="w-full h-96 bg-gray-900 rounded-xl flex items-center justify-center text-gray-500">
                        Heatmap unavailable
                      </div>
                    )}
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
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Detailed Analysis Results
              </h2>

              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gray-700 font-medium">Confidence Level</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {results?.confidence?.toFixed(1) || 0}%
                  </span>
                </div>
                <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${results?.confidence || 0}%` }}
                    transition={{ duration: 1, delay: 0.6 }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {[
                  { label: 'Classification', value: results?.classification || 'N/A' },
                  { label: 'Risk Level', value: results?.riskLevel || 'N/A' },
                  { label: 'Estimated Size', value: results?.size || 'N/A' },
                  { label: 'Region', value: results?.region || 'N/A' },
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 + index * 0.1 }}
                    className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6"
                  >
                    <div className="text-sm text-gray-600 mb-2">{item.label}</div>
                    <div className="text-xl font-bold text-gray-900">{item.value}</div>
                  </motion.div>
                ))}
              </div>

              {/* Professional Medical Report Section */}
              {results?.detailedReport && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                  className="bg-white border-2 border-gray-200 rounded-2xl shadow-lg mb-8 overflow-hidden"
                >
                  {/* Report Header */}
                  <div className="bg-gradient-to-r from-slate-700 to-slate-800 px-8 py-6 border-b-2 border-gray-300">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-2xl font-bold text-white mb-1">Medical Analysis Report</h2>
                        <p className="text-slate-300 text-sm">AI-Powered Brain Tumor Detection Analysis</p>
                      </div>
                      <div className="text-right">
                        <div className="text-white text-sm font-medium">Report Date</div>
                        <div className="text-slate-300 text-xs">{new Date().toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}</div>
                      </div>
                    </div>
                  </div>

                  {/* Report Body */}
                  <div className="p-8">
                    {/* Executive Summary Section */}
                    <div className="mb-8 pb-6 border-b-2 border-gray-200">
                      <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                        <div className="w-1 h-8 bg-blue-600 mr-3"></div>
                        Executive Summary
                      </h3>
                      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-5 border-l-4 border-blue-500">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Detection Status</div>
                            <div className={`text-lg font-bold ${results.tumorPresent ? 'text-red-600' : 'text-green-600'}`}>
                              {results.tumorPresent ? 'TUMOR DETECTED' : 'NO TUMOR DETECTED'}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Confidence Score</div>
                            <div className="text-lg font-bold text-blue-600">{results.confidence?.toFixed(1) || 0}%</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Classification Details */}
                    <div className="mb-8 pb-6 border-b-2 border-gray-200">
                      <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                        <div className="w-1 h-8 bg-purple-600 mr-3"></div>
                        Classification & Assessment
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Tumor Type</div>
                          <div className="text-lg font-semibold text-gray-900">{results.classification}</div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Severity Grade</div>
                          <div className={`text-lg font-semibold ${
                            results.severity === 'Critical' ? 'text-red-600' :
                            results.severity === 'Severe' ? 'text-orange-600' :
                            results.severity === 'Moderate' ? 'text-yellow-600' :
                            'text-green-600'
                          }`}>
                            {results.severity}
                          </div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Risk Level</div>
                          <div className={`text-lg font-semibold ${
                            results.riskLevel === 'High' ? 'text-red-600' :
                            results.riskLevel === 'Medium' ? 'text-orange-600' :
                            'text-green-600'
                          }`}>
                            {results.riskLevel}
                          </div>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Estimated Size</div>
                          <div className="text-lg font-semibold text-gray-900">{results.size}</div>
                        </div>
                      </div>
                    </div>

                    {/* Location Details */}
                    {results.region !== 'N/A' && (
                      <div className="mb-8 pb-6 border-b-2 border-gray-200">
                        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                          <div className="w-1 h-8 bg-teal-600 mr-3"></div>
                          Location Information
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                            <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Brain Region</div>
                            <div className="text-lg font-semibold text-gray-900">{results.region}</div>
                          </div>
                          {analysisResult?.locationDetails && (
                            <>
                              <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Laterality</div>
                                <div className="text-lg font-semibold text-gray-900">
                                  {analysisResult.locationDetails.laterality || 'Unknown'}
                                </div>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Depth</div>
                                <div className="text-lg font-semibold text-gray-900">
                                  {analysisResult.locationDetails.depth || 'Unknown'}
                                </div>
                              </div>
                              {analysisResult.locationDetails.x_coordinate && (
                                <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                  <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Coordinates</div>
                                  <div className="text-lg font-semibold text-gray-900">
                                    X: {analysisResult.locationDetails.x_coordinate}, Y: {analysisResult.locationDetails.y_coordinate}
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Metrics Section */}
                    {results.metrics && (
                      <div className="mb-8 pb-6 border-b-2 border-gray-200">
                        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                          <div className="w-1 h-8 bg-indigo-600 mr-3"></div>
                          Technical Metrics
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {results.metrics.intensity && (
                            <>
                              <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Max Intensity</div>
                                <div className="text-lg font-semibold text-gray-900">
                                  {results.metrics.intensity.max.toFixed(3)}
                                </div>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Mean Intensity</div>
                                <div className="text-lg font-semibold text-gray-900">
                                  {results.metrics.intensity.mean.toFixed(3)}
                                </div>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Std Deviation</div>
                                <div className="text-lg font-semibold text-gray-900">
                                  {results.metrics.intensity.std.toFixed(3)}
                                </div>
                              </div>
                            </>
                          )}
                          {results.metrics.area_distribution && (
                            <>
                              <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">High Intensity Area</div>
                                <div className="text-lg font-semibold text-red-600">
                                  {results.metrics.area_distribution.high_intensity.toFixed(1)}%
                                </div>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Medium Intensity Area</div>
                                <div className="text-lg font-semibold text-yellow-600">
                                  {results.metrics.area_distribution.medium_intensity.toFixed(1)}%
                                </div>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                                <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Low Intensity Area</div>
                                <div className="text-lg font-semibold text-green-600">
                                  {results.metrics.area_distribution.low_intensity.toFixed(1)}%
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Detailed Narrative Report */}
                    <div className="mb-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                        <div className="w-1 h-8 bg-amber-600 mr-3"></div>
                        Detailed Analysis Narrative
                      </h3>
                      <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                        <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed">
                          {results.detailedReport.split('\n').map((paragraph, index) => {
                            if (paragraph.trim() === '') return null;
                            
                            // Format headings (lines starting with **)
                            if (paragraph.trim().startsWith('**') && paragraph.trim().endsWith('**')) {
                              return (
                                <h4 key={index} className="font-bold text-gray-900 mt-4 mb-2 text-base">
                                  {paragraph.replace(/\*\*/g, '')}
                                </h4>
                              );
                            }
                            
                            // Format list items (lines starting with -)
                            if (paragraph.trim().startsWith('-')) {
                              return (
                                <li key={index} className="ml-4 mb-1 list-disc">
                                  {paragraph.trim().substring(1).trim()}
                                </li>
                              );
                            }
                            
                            // Regular paragraphs
                            return (
                              <p key={index} className="mb-3 text-gray-700">
                                {paragraph.trim()}
                              </p>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Recommendations Section */}
                    <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg p-6 border-l-4 border-amber-500">
                      <h4 className="font-bold text-amber-900 mb-3 flex items-center">
                        <AlertTriangle className="w-5 h-5 mr-2" />
                        Clinical Recommendations
                      </h4>
                      <ul className="space-y-2 text-amber-800">
                        {results.riskLevel === 'High' && (
                          <>
                            <li className="flex items-start">
                              <span className="font-semibold mr-2">•</span>
                              <span>Immediate medical consultation with a neurologist or neurosurgeon is strongly recommended.</span>
                            </li>
                            <li className="flex items-start">
                              <span className="font-semibold mr-2">•</span>
                              <span>Consider advanced imaging modalities (contrast-enhanced MRI or CT scan) for detailed evaluation.</span>
                            </li>
                            <li className="flex items-start">
                              <span className="font-semibold mr-2">•</span>
                              <span>Prompt neurological evaluation and monitoring is advised.</span>
                            </li>
                          </>
                        )}
                        {results.riskLevel === 'Medium' && (
                          <>
                            <li className="flex items-start">
                              <span className="font-semibold mr-2">•</span>
                              <span>Schedule a follow-up consultation with a neurologist within 1-2 weeks.</span>
                            </li>
                            <li className="flex items-start">
                              <span className="font-semibold mr-2">•</span>
                              <span>Additional imaging may be beneficial for comprehensive assessment.</span>
                            </li>
                            <li className="flex items-start">
                              <span className="font-semibold mr-2">•</span>
                              <span>Monitor for any new or changing symptoms.</span>
                            </li>
                          </>
                        )}
                        {(results.riskLevel === 'Low' || !results.tumorPresent) && (
                          <>
                            <li className="flex items-start">
                              <span className="font-semibold mr-2">•</span>
                              <span>Regular monitoring with follow-up scans in 3-6 months is recommended.</span>
                            </li>
                            <li className="flex items-start">
                              <span className="font-semibold mr-2">•</span>
                              <span>Consult with your healthcare provider for personalized care plan.</span>
                            </li>
                          </>
                        )}
                      </ul>
                    </div>

                    {/* Footer Notice */}
                    <div className="mt-6 pt-4 border-t-2 border-gray-200">
                      <p className="text-xs text-gray-500 text-center italic">
                        This report is generated by AI-assisted analysis. Final diagnosis and treatment decisions must be made by qualified medical professionals based on comprehensive clinical evaluation.
                      </p>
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

            {/* Visualization Charts Section - Only show if tumor detected */}
            {results?.tumorPresent && results?.visualizationData && (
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
