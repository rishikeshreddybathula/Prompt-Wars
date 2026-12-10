import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';
import { AppShell } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { LoginPageWithFirebase } from './pages/LoginPageWithFirebase';
import { ReportPage } from './pages/ReportPage';
import { ItemsPage } from './pages/ItemsPage';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { MatchesPage } from './pages/MatchesPage';
import { ClaimPage } from './pages/ClaimPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminClaimDetailPage } from './pages/AdminClaimDetailPage';

// Choose which auth provider to use
// Set to true to use Firebase authentication, false for JWT
const USE_FIREBASE = true;

export default function App() {
  const AuthProviderComponent = USE_FIREBASE ? FirebaseAuthProvider : AuthProvider;
  const LoginComponent = USE_FIREBASE ? LoginPageWithFirebase : LoginPage;

  return (
    <AuthProviderComponent>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginComponent />} />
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
    </AuthProviderComponent>
  );
}
