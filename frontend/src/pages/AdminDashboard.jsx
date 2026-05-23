import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { casesAPI, analyticsAPI } from '../services/api';
import {
    FileText, Users, Package, TrendingUp, AlertCircle,
    CheckCircle, Clock, Activity, BarChart3, MapPin
} from 'lucide-react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './Dashboard.css';

const AdminDashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const [statsRes, analyticsRes] = await Promise.all([
                casesAPI.getCaseStats(),
                analyticsAPI.getDashboardAnalytics({ days: 30 })
            ]);

            setStats(statsRes.data);
            setAnalytics(analyticsRes.data);
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="spinner"></div>
                <p>Loading dashboard...</p>
            </div>
        );
    }

    const COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#ef4444'];

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h1>Admin Dashboard</h1>
                    <p>Welcome back, {user?.full_name}</p>
                </div>
                <div className="dashboard-badge">
                    <span className="badge-label">Badge:</span>
                    <span className="badge-number">{user?.badge_number}</span>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}>
                        <FileText size={24} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Total Cases</p>
                        <h3 className="stat-value">{stats?.total_cases || 0}</h3>
                        <span className="stat-trend positive">
                            <TrendingUp size={14} />
                            +12% this month
                        </span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
                        <Clock size={24} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Open Cases</p>
                        <h3 className="stat-value">{stats?.open_cases || 0}</h3>
                        <span className="stat-trend">
                            <Activity size={14} />
                            Active investigations
                        </span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                        <CheckCircle size={24} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Closed Cases</p>
                        <h3 className="stat-value">{stats?.closed_cases || 0}</h3>
                        <span className="stat-trend positive">
                            <TrendingUp size={14} />
                            +8% solved rate
                        </span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>
                        <AlertCircle size={24} />
                    </div>
                    <div className="stat-content">
                        <p className="stat-label">Under Investigation</p>
                        <h3 className="stat-value">{stats?.under_investigation || 0}</h3>
                        <span className="stat-trend">
                            <Activity size={14} />
                            In progress
                        </span>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="charts-grid">
                {/* Crime Type Distribution */}
                <div className="chart-card">
                    <div className="chart-header">
                        <h3>Crime Type Distribution</h3>
                        <BarChart3 size={20} />
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={stats?.crime_type_distribution || []}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="_id" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip
                                contentStyle={{
                                    background: '#1e293b',
                                    border: '1px solid #334155',
                                    borderRadius: '8px'
                                }}
                            />
                            <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Cases Trend */}
                <div className="chart-card">
                    <div className="chart-header">
                        <h3>Cases Trend (Last 30 Days)</h3>
                        <Activity size={20} />
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={analytics?.cases_trend || []}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="_id" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip
                                contentStyle={{
                                    background: '#1e293b',
                                    border: '1px solid #334155',
                                    borderRadius: '8px'
                                }}
                            />
                            <Line
                                type="monotone"
                                dataKey="count"
                                stroke="#3b82f6"
                                strokeWidth={2}
                                dot={{ fill: '#3b82f6', r: 4 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Location Analytics */}
            <div className="location-section">
                <div className="section-header">
                    <h2>
                        <MapPin size={24} />
                        Crime Hotspots
                    </h2>
                </div>
                <div className="location-grid">
                    {analytics?.cases_by_location?.slice(0, 5).map((location, index) => (
                        <div key={index} className="location-card">
                            <div className="location-rank">#{index + 1}</div>
                            <div className="location-info">
                                <h4>{location._id || 'Unknown'}</h4>
                                <p>{location.count} cases reported</p>
                            </div>
                            <div className="location-bar">
                                <div
                                    className="location-bar-fill"
                                    style={{
                                        width: `${(location.count / analytics.cases_by_location[0].count) * 100}%`,
                                        background: index === 0 ? '#ef4444' : index === 1 ? '#f59e0b' : '#3b82f6'
                                    }}
                                ></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Quick Actions */}
            <div className="quick-actions">
                <h2>Quick Actions</h2>
                <div className="actions-grid">
                    <a href="/cases/new" className="action-card">
                        <FileText size={32} />
                        <h4>Register New Case</h4>
                        <p>File a new FIR</p>
                    </a>
                    <a href="/suspects" className="action-card">
                        <Users size={32} />
                        <h4>Manage Suspects</h4>
                        <p>View suspect database</p>
                    </a>
                    <a href="/evidence" className="action-card">
                        <Package size={32} />
                        <h4>Evidence Locker</h4>
                        <p>Track evidence chain</p>
                    </a>
                    <a href="/analytics" className="action-card">
                        <BarChart3 size={32} />
                        <h4>Analytics</h4>
                        <p>View detailed reports</p>
                    </a>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
