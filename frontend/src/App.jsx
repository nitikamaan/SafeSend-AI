import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import MessageAnalyzer from './pages/MessageAnalyzer';
import History from './pages/History';
import ModelsHub from './pages/ModelsHub';
import Settings from './pages/Settings';
import AnalysisDetailModal from './components/AnalysisDetailModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('analyzer');
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard
            setActiveTab={setActiveTab}
            onSelectAnalysis={(item) => setSelectedAnalysis(item)}
          />
        );
      case 'analyzer':
        return (
          <MessageAnalyzer
            onSelectAnalysis={(item) => setSelectedAnalysis(item)}
          />
        );
      case 'history':
        return (
          <History
            onSelectAnalysis={(item) => setSelectedAnalysis(item)}
          />
        );
      case 'models':
        return <ModelsHub />;
      case 'settings':
        return <Settings />;
      default:
        return (
          <MessageAnalyzer
            onSelectAnalysis={(item) => setSelectedAnalysis(item)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderContent()}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/60 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-400">SafeSend AI</span>
            <span>•</span>
            <span>Pre-send cyber scam & phishing risk classification engine</span>
          </div>
          <div className="flex items-center gap-4">
            <span>FastAPI + scikit-learn 1.9.0</span>
            <span>•</span>
            <button
              onClick={() => setActiveTab('settings')}
              className="hover:text-slate-300 transition-colors"
            >
              API Gateway
            </button>
          </div>
        </div>
      </footer>

      {/* Analysis Detail Modal */}
      {selectedAnalysis && (
        <AnalysisDetailModal
          analysis={selectedAnalysis}
          onClose={() => setSelectedAnalysis(null)}
        />
      )}
    </div>
  );
}
