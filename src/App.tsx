import React, { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { BiddingTrainerPage } from './pages/BiddingTrainerPage';
import { CoursesPage } from './pages/CoursesPage';
import { DeclarerTrainerPage } from './pages/DeclarerTrainerPage';
import { DefenseTrainerPage } from './pages/DefenseTrainerPage';
import { HomePage } from './pages/HomePage';
import { LessonDetailPage } from './pages/LessonDetailPage';
import { ProgressPage } from './pages/ProgressPage';
import { ReplayPage } from './pages/ReplayPage';
import { TablePage } from './pages/TablePage';
import { TipsPage } from './pages/TipsPage';
import { LearningProgress, loadProgress } from './storage';

export const App: React.FC = () => {
  const [progress, setProgress] = useState<LearningProgress>(() => loadProgress());

  return (
    <HashRouter>
      <Layout progress={progress} onProgressChange={setProgress}>
        <Routes>
          <Route path="/" element={<HomePage progress={progress} />} />
          <Route path="/courses" element={<CoursesPage progress={progress} />} />
          <Route
            path="/courses/:lessonId"
            element={<LessonDetailPage progress={progress} onProgressChange={setProgress} />}
          />
          <Route
            path="/play"
            element={<TablePage progress={progress} onProgressChange={setProgress} />}
          />
          <Route
            path="/train/bidding"
            element={<BiddingTrainerPage progress={progress} onProgressChange={setProgress} />}
          />
          <Route
            path="/train/declarer"
            element={<DeclarerTrainerPage progress={progress} onProgressChange={setProgress} />}
          />
          <Route
            path="/train/defense"
            element={<DefenseTrainerPage progress={progress} onProgressChange={setProgress} />}
          />
          <Route path="/tips" element={<TipsPage />} />
          <Route path="/replay" element={<ReplayPage />} />
          <Route
            path="/progress"
            element={<ProgressPage progress={progress} onProgressChange={setProgress} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;
