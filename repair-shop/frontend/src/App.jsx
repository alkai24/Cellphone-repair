import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Layout from './components/Layout';
import ManagementPage from './pages/ManagementPage';
import RepairRequest from './pages/RepairRequest';
import Landing from './pages/Landing';
import IntakePage from './pages/IntakePage';
import PublicStatus from './pages/PublicStatus';
import StaffAccounts from './pages/StaffAccounts';
import PartsPage from './pages/PartsPage';
import WarrantyPage from './pages/WarrantyPage';
import BranchesPage from './pages/BranchesPage';
import ProfilePage from './pages/ProfilePage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/status" element={<PublicStatus />} />

        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/intake" element={<IntakePage />} />
          <Route path="/customers" element={<ManagementPage resource="customers" />} />
          <Route path="/jobs" element={<ManagementPage resource="jobs" />} />
          <Route path="/requests" element={<RepairRequest />} />
          <Route path="/payments" element={<ManagementPage resource="payments" />} />
          <Route path="/my-jobs" element={<ManagementPage resource="my-jobs" />} />
          <Route path="/my-history" element={<ManagementPage resource="my-history" />} />
          <Route path="/my-devices" element={<ManagementPage resource="devices" />} />
          <Route path="/reports" element={<ManagementPage resource="reports" />} />
          <Route path="/shops" element={<BranchesPage />} />
          <Route path="/staff" element={<StaffAccounts />} />
          <Route path="/staff-accounts" element={<StaffAccounts />} />
          <Route path="/parts" element={<PartsPage />} />
          <Route path="/warranty" element={<WarrantyPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
