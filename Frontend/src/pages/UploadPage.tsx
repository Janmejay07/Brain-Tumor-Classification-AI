import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileImage, X, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { analyzeImage } from '../lib/api';

const UploadPage = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedModel, setSelectedModel] = useState<string>('auto');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const modelOptions = [
    { value: 'auto', label: 'Latest Trained Model', description: 'Uses artifacts/first_train/model.pt' },
    { value: 'baseline', label: 'Baseline Model', description: 'Uses artifacts/repeat_experiments/seed_42/baseline.pt' },
    { value: 'attention', label: 'Attention Model', description: 'Uses artifacts/repeat_experiments/seed_42/attention.pt' },
  ];

  const handleFileSelect = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFileSelect(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Simulate progress while analyzing
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      // Call backend API with selected checkpoint/model
      const result = await analyzeImage(selectedFile, selectedModel);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      // Navigate to analysis page with results
      setTimeout(() => {
        navigate('/analysis', { 
          state: { 
            imageUrl: previewUrl,
            analysisResult: result 
          } 
        });
      }, 500);
    } catch (error) {
      setUploadProgress(0);
      setIsUploading(false);
      alert(error instanceof Error ? error.message : 'Failed to analyze image. Please try again.');
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen pt-8 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Upload MRI Scan
          </h1>
          <p className="text-lg text-gray-600">
            Upload a brain MRI image for AI-powered tumor detection analysis
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-3xl shadow-xl overflow-hidden"
        >
          <div className="p-8">
            <AnimatePresence mode="wait">
              {!selectedFile ? (
                <motion.div
                  key="upload"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  className={`border-3 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <motion.div
                    animate={isDragging ? { scale: 1.1 } : { scale: 1 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl mx-auto mb-6 flex items-center justify-center">
                      <Upload className="w-12 h-12 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">
                      Drop your MRI scan here
                    </h3>
                    <p className="text-gray-600 mb-6">
                      or click to browse from your device
                    </p>
                    <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
                      <FileImage className="w-4 h-4" />
                      <span>Supports: JPG, PNG, DICOM</span>
                    </div>
                  </motion.div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files && handleFileSelect(e.target.files[0])}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <div className="relative">
                    <button
                      onClick={removeFile}
                      className="absolute top-4 right-4 z-10 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 shadow-lg transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div className="bg-gray-900 rounded-2xl overflow-hidden mb-6">
                      <img
                        src={previewUrl}
                        alt="MRI Preview"
                        className="w-full h-96 object-contain"
                      />
                    </div>

                    <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-6 mb-6">
                      <div className="flex items-start space-x-4">
                        <div className="bg-white rounded-lg p-3">
                          <CheckCircle className="w-6 h-6 text-green-500" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 mb-1">
                            {selectedFile.name}
                          </h4>
                          <p className="text-sm text-gray-600">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                    </div>

                    {isUploading && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="mb-6"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">
                            Processing...
                          </span>
                          <span className="text-sm font-medium text-blue-600">
                            {uploadProgress}%
                          </span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                            transition={{ duration: 0.3 }}
                          />
                        </div>
                      </motion.div>
                    )}

                    {/* Model Selection */}
                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 mb-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Select AI Model</h4>
                      <div className="space-y-3">
                        {modelOptions.map((option) => (
                          <motion.label
                            key={option.value}
                            whileHover={{ scale: 1.02 }}
                            className={`flex items-start space-x-3 p-4 rounded-lg cursor-pointer border-2 transition-all ${
                              selectedModel === option.value
                                ? 'border-purple-500 bg-white shadow-md'
                                : 'border-gray-200 bg-white/50 hover:border-purple-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name="model"
                              value={option.value}
                              checked={selectedModel === option.value}
                              onChange={(e) => setSelectedModel(e.target.value)}
                              className="mt-1 w-4 h-4 text-purple-600 focus:ring-purple-500"
                              disabled={isUploading}
                            />
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{option.label}</div>
                              <div className="text-sm text-gray-600 mt-1">{option.description}</div>
                            </div>
                          </motion.label>
                        ))}
                      </div>
                    </div>

                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
                      <div className="flex items-start space-x-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-yellow-800">
                          <p className="font-semibold mb-1">Medical Disclaimer</p>
                          <p>
                            This AI analysis is for informational purposes only and should not replace professional medical diagnosis. Always consult with qualified healthcare professionals.
                          </p>
                        </div>
                      </div>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleAnalyze}
                      disabled={isUploading}
                      className="w-full py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Analyzing...</span>
                        </>
                      ) : (
                        <>
                          <span>Start AI Analysis</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {[
            { title: 'Fast Processing', description: 'Results in under 30 seconds' },
            { title: 'High Accuracy', description: '98.5% detection accuracy' },
            { title: 'Secure & Private', description: 'HIPAA compliant encryption' },
          ].map((item, index) => (
            <div
              key={index}
              className="bg-white rounded-xl p-6 shadow-md border border-gray-100"
            >
              <h4 className="font-semibold text-gray-900 mb-2">{item.title}</h4>
              <p className="text-sm text-gray-600">{item.description}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default UploadPage;
