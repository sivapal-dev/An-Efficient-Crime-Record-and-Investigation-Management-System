import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    Shield, FileText, Users, Package, Activity, BarChart3,
    LogOut, Menu, X, Home
} from 'lucide-react';
import Notifications from './Notifications';
import './Layout.css';

const Layout = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [sidebarOpen, setSidebarOpen] = React.useState(true);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const menuItems = [
        {
            title: 'Dashboard',
            icon: Home,
            path: user?.role === 'admin' ? '/admin/dashboard' : '/officer/dashboard',
            roles: ['admin', 'officer']
        },
        {
            title: 'Cases',
            icon: FileText,
            path: '/cases',
            roles: ['admin', 'officer']
        },
        {
            title: 'Suspects',
            icon: Users,
            path: '/suspects',
            roles: ['admin', 'officer']
        },
        {
            title: 'Evidence',
            icon: Package,
            path: '/evidence',
            roles: ['admin', 'officer']
        },
        {
            title: 'Investigations',
            icon: Activity,
            path: '/investigations',
            roles: ['admin', 'officer']
        },
        {
            title: 'Analytics',
            icon: BarChart3,
            path: '/analytics',
            roles: ['admin']
        },
    ];

    const filteredMenuItems = menuItems.filter(item =>
        item.roles.includes(user?.role)
    );

    return (
        <div className="layout">
            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <Shield size={32} />
                        {sidebarOpen && <span>Crime Manager</span>}
                    </div>
                    <button
                        className="sidebar-toggle"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {filteredMenuItems.map((item, index) => (
                        <button
                            key={index}
                            className={`nav-item ${window.location.pathname === item.path ? 'active' : ''}`}
                            onClick={() => navigate(item.path)}
                        >
                            <item.icon size={20} />
                            {sidebarOpen && <span>{item.title}</span>}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    {/* Notifications integration */}
                    <div className="layout-notifications-wrapper" style={{ marginBottom: '1rem', display: sidebarOpen ? 'block' : 'none', paddingLeft: '0.5rem' }}>
                        <Notifications />
                    </div>

                    <div className="user-info">
                        <div className="user-avatar">
                            {user?.full_name?.charAt(0) || 'U'}
                        </div>
                        {sidebarOpen && (
                            <div className="user-details">
                                <p className="user-name">{user?.full_name}</p>
                                <p className="user-role">{user?.role}</p>
                            </div>
                        )}
                    </div>
                    <button className="logout-btn" onClick={handleLogout} title="Logout">
                        <LogOut size={20} />
                        {sidebarOpen && <span>Logout</span>}
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className={`main-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
                <Outlet />
            </main>
        </div>
    );
};

export default Layout;
