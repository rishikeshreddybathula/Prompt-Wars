import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppShell } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { ReportPage } from './pages/ReportPage';
import { ItemsPage } from './pages/ItemsPage';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { MatchesPage } from './pages/MatchesPage';
import { ClaimPage } from './pages/ClaimPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminClaimDetailPage } from './pages/AdminClaimDetailPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/report/lost" element={<ReportPage type="lost" />} />
            <Route path="/report/found" element={<ReportPage type="found" />} />
            <Route path="/items" element={<ItemsPage />} />
            <Route path="/items/:id" element={<ItemDetailPage />} />
            <Route path="/matches/:itemId" element={<MatchesPage />} />
            <Route path="/claims/:id" element={<ClaimPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/claims/:id" element={<AdminClaimDetailPage />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </AuthProvider>
  );
}
