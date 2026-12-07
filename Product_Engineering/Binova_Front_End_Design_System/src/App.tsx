import { Navigate, Route, Routes } from 'react-router-dom';
import { RouteProgress, ToastHost } from '@/components/ui';
import { DesignSystemPage } from '@/pages/DesignSystemPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { DashboardPage } from '@/pages/app/DashboardPage';
import { PlaceholderPage } from '@/pages/app/PlaceholderPage';
import { ProductsPage } from '@/pages/app/ProductsPage';
import { UsersPage } from '@/pages/app/UsersPage';

export function App() {
    return (
        <>
            <RouteProgress />
            <Routes>
                <Route path="/" element={<DesignSystemPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/app" element={<Navigate to="/app/dashboard" replace />} />
                <Route path="/app/dashboard" element={<DashboardPage />} />
                <Route path="/app/products" element={<ProductsPage />} />
                <Route path="/app/users" element={<UsersPage />} />
                <Route path="/app/*" element={<PlaceholderPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ToastHost />
        </>
    );
}
