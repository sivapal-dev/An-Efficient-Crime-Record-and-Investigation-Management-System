import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import OfficerDashboard from './pages/OfficerDashboard';
import CasesList from './pages/CasesList';
import CaseDetails from './pages/CaseDetails';
import CaseForm from './pages/CaseForm';
import SuspectsList from './pages/SuspectsList';
import SuspectDetails from './pages/SuspectDetails';
import EvidenceList from './pages/EvidenceList';
import InvestigationsList from './pages/InvestigationsList';
import InvestigationDetails from './pages/InvestigationDetails';
import Analytics from './pages/Analytics';
import Layout from './components/Layout';

// Protected Route Component
const ProtectedRoute = ({ children, adminOnly = false }) => {
    const { isAuthenticated, isAdmin, loading } = useAuth();

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh'
            }}>
                <div className="spinner"></div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (adminOnly && !isAdmin) {
        return <Navigate to="/officer/dashboard" replace />;
    }

    return children;
};

function App() {
    return (
        <AuthProvider>
            <Router>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 3000,
                        style: {
                            background: '#1e293b',
                            color: '#f1f5f9',
                            border: '1px solid #334155',
                        },
                        success: {
                            iconTheme: {
                                primary: '#10b981',
                                secondary: '#f1f5f9',
                            },
                        },
                        error: {
                            iconTheme: {
                                primary: '#ef4444',
                                secondary: '#f1f5f9',
                            },
                        },
                    }}
                />

                <Routes>
                    {/* Public Routes */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Protected Routes */}
                    <Route path="/" element={
                        <ProtectedRoute>
                            <Layout />
                        </ProtectedRoute>
                    }>
                        {/* Admin Routes */}
                        <Route path="admin/dashboard" element={
                            <ProtectedRoute adminOnly>
                                <AdminDashboard />
                            </ProtectedRoute>
                        } />

                        {/* Officer Routes */}
                        <Route path="officer/dashboard" element={
                            <ProtectedRoute>
                                <OfficerDashboard />
                            </ProtectedRoute>
                        } />

                        {/* Cases Routes */}
                        <Route path="cases" element={
                            <ProtectedRoute>
                                <CasesList />
                            </ProtectedRoute>
                        } />
                        <Route path="cases/new" element={
                            <ProtectedRoute>
                                <CaseForm />
                            </ProtectedRoute>
                        } />
                        <Route path="cases/:caseId" element={
                            <ProtectedRoute>
                                <CaseDetails />
                            </ProtectedRoute>
                        } />
                        <Route path="cases/:caseId/edit" element={
                            <ProtectedRoute>
                                <CaseForm />
                            </ProtectedRoute>
                        } />

                        {/* Suspects Routes */}
                        <Route path="suspects" element={
                            <ProtectedRoute>
                                <SuspectsList />
                            </ProtectedRoute>
                        } />
                        <Route path="suspects/:suspectId" element={
                            <ProtectedRoute>
                                <SuspectDetails />
                            </ProtectedRoute>
                        } />

                        {/* Evidence Routes */}
                        <Route path="evidence" element={
                            <ProtectedRoute>
                                <EvidenceList />
                            </ProtectedRoute>
                        } />

                        {/* Investigations Routes */}
                        <Route path="investigations" element={
                            <ProtectedRoute>
                                <InvestigationsList />
                            </ProtectedRoute>
                        } />
                        <Route path="investigations/:investigationId" element={
                            <ProtectedRoute>
                                <InvestigationDetails />
                            </ProtectedRoute>
                        } />

                        {/* Analytics Routes */}
                        <Route path="analytics" element={
                            <ProtectedRoute>
                                <Analytics />
                            </ProtectedRoute>
                        } />

                        {/* Default Redirect */}
                        <Route index element={<Navigate to="/admin/dashboard" replace />} />
                    </Route>

                    {/* Catch all */}
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
            </Router>
        </AuthProvider>
    );
}

export default App;
