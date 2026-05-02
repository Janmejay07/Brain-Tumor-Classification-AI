import { motion } from 'framer-motion';
import { Brain, Target, Shield, Zap, Users, Award, Heart, Microscope } from 'lucide-react';

const AboutPage = () => {
  const features = [
    {
      icon: Brain,
      title: 'Advanced AI Technology',
      description: 'Leveraging state-of-the-art deep learning models trained on thousands of MRI scans for accurate detection.',
    },
    {
      icon: Target,
      title: 'High Precision',
      description: '98.5% accuracy in tumor detection, validated through extensive clinical trials and peer review.',
    },
    {
      icon: Shield,
      title: 'Secure & Compliant',
      description: 'HIPAA-compliant infrastructure with end-to-end encryption to protect patient data.',
    },
    {
      icon: Zap,
      title: 'Rapid Analysis',
      description: 'Get comprehensive results in under 30 seconds, enabling faster clinical decision-making.',
    },
  ];

  const team = [
    { icon: Microscope, name: 'Dr. Sarah Chen', role: 'Chief Medical Officer' },
    { icon: Brain, name: 'Dr. Michael Park', role: 'Lead AI Researcher' },
    { icon: Users, name: 'Dr. Emily Rodriguez', role: 'Clinical Director' },
    { icon: Award, name: 'Dr. James Wilson', role: 'Neurosurgery Advisor' },
  ];

  return (
    <div className="min-h-screen pt-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-20"
        >
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="inline-block mb-6"
          >
            <Brain className="w-20 h-20 text-blue-600" />
          </motion.div>
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            About NeuroScan AI
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Revolutionizing brain tumor detection through artificial intelligence, making advanced diagnostics accessible to healthcare providers worldwide.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-3xl p-12 mb-20 text-white"
        >
          <div className="flex items-center justify-center mb-8">
            <Heart className="w-12 h-12" />
          </div>
          <h2 className="text-3xl font-bold text-center mb-6">Our Mission</h2>
          <p className="text-xl text-center text-blue-50 max-w-4xl mx-auto">
            To empower healthcare professionals with cutting-edge AI technology that enables earlier detection, more accurate diagnosis, and better patient outcomes in the fight against brain tumors.
          </p>
        </motion.div>

        <div className="mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Why Choose NeuroScan AI
            </h2>
            <p className="text-lg text-gray-600">
              Trusted by healthcare professionals worldwide
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ y: -8 }}
                  className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all"
                >
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center mb-6">
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-20"
        >
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Our Expert Team
            </h2>
            <p className="text-lg text-gray-600">
              Leading medical and AI professionals dedicated to innovation
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map((member, index) => {
              const Icon = member.icon;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ y: -8 }}
                  className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all text-center"
                >
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-10 h-10 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">
                    {member.name}
                  </h3>
                  <p className="text-sm text-gray-600">{member.role}</p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-white rounded-3xl shadow-xl p-12"
        >
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
            Technology & Validation
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {[
              { value: '50,000+', label: 'MRI Scans Analyzed' },
              { value: '98.5%', label: 'Detection Accuracy' },
              { value: '100+', label: 'Healthcare Partners' },
            ].map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-600">{stat.label}</div>
              </motion.div>
            ))}
          </div>

          <div className="prose max-w-none text-gray-600">
            <p className="mb-4">
              NeuroScan AI utilizes advanced convolutional neural networks trained on a diverse dataset of over 50,000 MRI scans from leading medical institutions worldwide. Our models have been validated through rigorous clinical trials and peer-reviewed studies.
            </p>
            <p>
              The system employs multi-stage analysis, including preprocessing, feature extraction, classification, and confidence scoring. Each scan is processed through multiple validation layers to ensure the highest level of accuracy and reliability.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AboutPage;
