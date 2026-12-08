
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import DashboardLayout from "./layouts/DashboardLayout";
import AuthGuard from "./components/AuthGuard";

import AdminDashboard from "./pages/admin/AdminDashboard";
import Invoices from "./pages/admin/Invoices";
import Customers from "./pages/admin/Customers";
import Payments from "./pages/admin/Payments";
import AdminProfile from "./pages/admin/AdminProfile";

import AdminActivity from "./pages/admin/AdminActivity";
import CustomerActivity from "./pages/admin/CustomerActivity";

import CustomerDashboard from "./pages/customer/CustomerDashboard";
import MyInvoices from "./pages/customer/MyInvoices";
import PaymentHistory from "./pages/customer/PaymentHistory";
import MyProfile from "./pages/customer/MyProfile";

import Notifications from "./pages/Notifications";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />

        <Route
          path="/admin"
          element={
            <AuthGuard role="admin">
              <DashboardLayout role="admin" />
            </AuthGuard>
          }
        >
          <Route index element={<AdminDashboard />} />

          <Route path="invoices" element={<Invoices />} />
          <Route path="customers" element={<Customers />} />
          <Route path="payments" element={<Payments />} />
          <Route path="profile" element={<AdminProfile />} />

          <Route path="activity" element={<AdminActivity />} />
          <Route
            path="customer-activity"
            element={<CustomerActivity />}
          />

          <Route
            path="notifications"
            element={<Notifications role="admin" />}
          />
        </Route>

        <Route
          path="/customer"
          element={
            <AuthGuard role="customer">
              <DashboardLayout role="customer" />
            </AuthGuard>
          }
        >
          <Route index element={<CustomerDashboard />} />
          <Route path="invoices" element={<MyInvoices />} />
          <Route path="payments" element={<PaymentHistory />} />
          <Route path="profile" element={<MyProfile />} />

          <Route
            path="notifications"
            element={<Notifications role="customer" />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
