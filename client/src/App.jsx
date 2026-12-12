import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import api from './services/api';
import EmployeeLayout from './layouts/EmployeeLayout';
import CompanyLayout from './layouts/CompanyLayout';
import Home from './pages/Home';
import Assessment from './pages/Assessment';
import MySkills from './pages/MySkills';
import Explore from './pages/Explore';
import Opportunities from './pages/Opportunities';
import Profile from './pages/Profile';
import Onboarding from './pages/Onboarding';
import Login from './pages/Login';
import Register from './pages/Register';
import CompanyRegister from './pages/company/CompanyRegister';
import CompanyOverview from './pages/company/Overview';
import TalentDiscovery from './pages/company/TalentDiscovery';
import CandidateComparison from './pages/company/CandidateComparison';
import WorkforceAnalytics from './pages/company/WorkforceAnalytics';

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('skillora-user') || 'null');
  } catch {
    return null;
  }
}

function RoleGate({ role, user, authChecked, children }) {
  const location = useLocation();

  if (!authChecked) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#f7f7fb]">
        <div className="text-center text-sm text-[#777487]">
          <div className="loader" />
          <p>Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.role !== role) {
    return (
      <Navigate
        to={user.role === 'company' ? '/company/overview' : '/home'}
        replace
      />
    );
  }

  return children;
}

export default function App() {
  const [user, setUser] = useState(readStoredUser);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    let active = true;

    api
      .get('/auth/me')
      .then(({ data }) => {
        if (!active) return;
        if (data?.user) {
          setUser(data.user);
          localStorage.setItem('skillora-user', JSON.stringify(data.user));
        } else {
          setUser(null);
          localStorage.removeItem('skillora-user');
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401 || err.response?.status === 403 || err.response?.status === 404) {
          setUser(null);
          localStorage.removeItem('skillora-user');
        }
      })
      .finally(() => {
        if (active) setAuthChecked(true);
      });

    function syncFromStorage() {
      setUser(readStoredUser());
    }
    window.addEventListener('skillora-user-updated', syncFromStorage);
    window.addEventListener('storage', syncFromStorage);

    return () => {
      active = false;
      window.removeEventListener('skillora-user-updated', syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  return (
    <Routes>
      <Route
        path="/"
        element={
          authChecked && user ? (
            <Navigate
              to={user.role === 'company' ? '/company/overview' : '/home'}
              replace
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/company/register" element={<CompanyRegister />} />
      <Route path="/company/login" element={<Navigate to="/login" replace />} />

      <Route
        element={
          <RoleGate role="employee" user={user} authChecked={authChecked}>
            <EmployeeLayout />
          </RoleGate>
        }
      >
        <Route path="/home" element={<Home />} />
        <Route path="/assessment" element={<Assessment />} />
        <Route path="/skills" element={<MySkills />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/opportunities" element={<Opportunities />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route
        element={
          <RoleGate role="company" user={user} authChecked={authChecked}>
            <CompanyLayout />
          </RoleGate>
        }
      >
        <Route path="/company/overview" element={<CompanyOverview />} />
        <Route path="/company/talent" element={<TalentDiscovery />} />
        <Route path="/company/compare" element={<CandidateComparison />} />
        <Route path="/company/analytics" element={<WorkforceAnalytics />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
