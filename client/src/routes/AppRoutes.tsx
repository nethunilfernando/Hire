import { Route, Routes } from 'react-router';
import { Layout } from '../components/layout/Layout';
import { AdminPage } from '../pages/admin/AdminPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { BookingDetailPage } from '../pages/bookings/BookingDetailPage';
import { BookingsPage } from '../pages/bookings/BookingsPage';
import { CategoriesPage } from '../pages/categories/CategoriesPage';
import { CategoryPage } from '../pages/categories/CategoryPage';
import { CheckoutPage } from '../pages/checkout/CheckoutPage';
import { CheckoutSuccessPage } from '../pages/checkout/CheckoutSuccessPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { HomePage } from '../pages/home/HomePage';
import { MessagesPage } from '../pages/messages/MessagesPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { EditProfilePage } from '../pages/profile/EditProfilePage';
import { WorkerProfilePage } from '../pages/profile/WorkerProfilePage';
import { SearchPage } from '../pages/search/SearchPage';
import { ProtectedRoute } from './ProtectedRoute';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="categories/:slug" element={<CategoryPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="workers/:id" element={<WorkerProfilePage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />

        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="profile/edit" element={<EditProfilePage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="messages/:id" element={<MessagesPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="bookings/:id" element={<BookingDetailPage />} />
          <Route path="checkout/:bookingId" element={<CheckoutPage />} />
          <Route path="checkout/:bookingId/success" element={<CheckoutSuccessPage />} />
        </Route>

        <Route element={<ProtectedRoute admin />}>
          <Route path="admin" element={<AdminPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
