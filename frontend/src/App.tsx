import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { SkillAnalysisPage } from './pages/SkillAnalysisPage';
import { LearningTrackerPage } from './pages/LearningTrackerPage';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { CompanyExplorerPage } from './pages/CompanyExplorerPage';
import { SalaryIntelligencePage } from './pages/SalaryIntelligencePage';
import { LearningRoadmapPage } from './pages/LearningRoadmapPage';
import { CareerAssistantPage } from './pages/CareerAssistantPage';
import { ResumeAnalyzerPage } from './pages/ResumeAnalyzerPage';
import { ApplicationTrackerPage } from './pages/ApplicationTrackerPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
            <Route path="/skills" element={<SkillAnalysisPage />} />
            <Route path="/learning" element={<LearningTrackerPage />} />
            <Route path="/assessments" element={<AssessmentsPage />} />
            <Route path="/companies" element={<CompanyExplorerPage />} />
            <Route path="/salary" element={<SalaryIntelligencePage />} />
            <Route path="/roadmap" element={<LearningRoadmapPage />} />
            <Route path="/assistant" element={<CareerAssistantPage />} />
            <Route path="/resume" element={<ResumeAnalyzerPage />} />
            <Route path="/applications" element={<ApplicationTrackerPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
