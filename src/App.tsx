import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/context';
import { HomePage } from './pages/HomePage';
import { ExperienceDetailPage } from './pages/ExperienceDetailPage';
import { HostDashboardPage } from './pages/HostDashboardPage';

export function App() {
  return (
    <I18nProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/experience/:slug" element={<ExperienceDetailPage />} />
          <Route path="/host" element={<HostDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  );
}

export default App;
