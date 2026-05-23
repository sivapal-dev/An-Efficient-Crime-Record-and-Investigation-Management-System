import React, { useState, useEffect } from 'react';
import { analyticsAPI } from '../services/api';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import toast from 'react-hot-toast';
import './Dashboard.css'; // Reusing dashboard styles

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658'];

const Analytics = () => {
    const [dashboardData, setDashboardData] = useState(null);
    const [heatmapData, setHeatmapData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState(30);

    useEffect(() => {
        fetchAllAnalytics();
    }, [period]);

    const fetchAllAnalytics = async () => {
        try {
            setLoading(true);
            const [dashboardRes, heatmapRes] = await Promise.all([
                analyticsAPI.getDashboardAnalytics({ days: period }),
                analyticsAPI.getCrimeHeatmap()
            ]);

            setDashboardData(dashboardRes.data);
            setHeatmapData(heatmapRes.data.heatmap_data || []);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load analytics data');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Analyzing Crime Data...</p>
            </div>
        );
    }

    if (!dashboardData) return null;

    return (
        <div className="cases-container analytics-container">
            <div className="cases-header">
                <div>
                    <h1>Crime Analytics Dashboard</h1>
                    <p>Insights, Trends, and Predictive Analysis</p>
                </div>
                <div className="filters">
                    <select 
                        value={period} 
                        onChange={(e) => setPeriod(Number(e.target.value))}
                        className="form-select"
                    >
                        <option value={7}>Last 7 Days</option>
                        <option value={30}>Last 30 Days</option>
                        <option value={90}>Last 3 Months</option>
                        <option value={365}>Last Year</option>
                    </select>
                </div>
            </div>

            {/* Top Stat Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <h3>Total Cases</h3>
                    <div className="value">{dashboardData.total_cases}</div>
                </div>
                <div className="stat-card">
                    <h3>Active Investigations</h3>
                    <div className="value">{dashboardData.cases_by_status.find(s => s._id === 'Under Investigation')?.count || 0}</div>
                </div>
                <div className="stat-card">
                    <h3>Suspects Recorded</h3>
                    <div className="value">{dashboardData.total_suspects}</div>
                </div>
                <div className="stat-card">
                    <h3>Evidence Items</h3>
                    <div className="value">{dashboardData.total_evidence}</div>
                </div>
            </div>

            <div className="charts-grid">
                {/* Crime Trends Line Chart */}
                <div className="chart-card large">
                    <h3>Crime Trends Over Time</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <LineChart data={dashboardData.cases_trend}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                                <XAxis dataKey="_id" stroke="#ccc" />
                                <YAxis stroke="#ccc" />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1e293b', border: 'none' }}
                                    itemStyle={{ color: '#fff' }}
                                />
                                <Legend />
                                <Line type="monotone" dataKey="count" stroke="#8884d8" name="Cases Reported" strokeWidth={2} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Status Distribution Pie Chart */}
                <div className="chart-card">
                    <h3>Case Status Distribution</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie
                                    data={dashboardData.cases_by_status}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    paddingAngle={5}
                                    dataKey="count"
                                    nameKey="_id"
                                    label
                                >
                                    {dashboardData.cases_by_status.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Crime Type Bar Chart */}
                <div className="chart-card">
                    <h3>Crime Type Distribution</h3>
                    <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                            <BarChart data={dashboardData.crime_type_distribution}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                                <XAxis dataKey="_id" stroke="#ccc" />
                                <YAxis stroke="#ccc" />
                                <Tooltip 
                                    cursor={{fill: 'transparent'}}
                                    contentStyle={{ backgroundColor: '#1e293b', border: 'none' }}
                                />
                                <Bar dataKey="count" fill="#82ca9d" name="Count" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Heatmap Section */}
            <div className="heatmap-section">
                <h3>Crime Hotspots & Location Intelligence</h3>
                <div className="map-container">
                    <MapContainer 
                        center={[20.5937, 78.9629]} // Default center (India) - adjustable
                        zoom={5} 
                        style={{ height: '500px', width: '100%', borderRadius: '12px' }}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {heatmapData.map((point, index) => (
                            point.lat && point.lon ? (
                                <CircleMarker 
                                    key={index}
                                    center={[point.lat, point.lon]}
                                    radius={10}
                                    fillOpacity={0.6}
                                    color="red"
                                    fillColor="red"
                                >
                                    <Popup>
                                        <div style={{ color: 'black' }}>
                                            <strong>{point.crime_type}</strong><br />
                                            {new Date(point.date).toLocaleDateString()}
                                        </div>
                                    </Popup>
                                </CircleMarker>
                            ) : null
                        ))}
                    </MapContainer>
                </div>
            </div>

            <style jsx>{`
                .analytics-container {
                    padding-bottom: 4rem;
                }
                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 1.5rem;
                    margin-bottom: 2rem;
                }
                .stat-card {
                    background: var(--bg-card, #1e293b);
                    padding: 1.5rem;
                    border-radius: 12px;
                    border: 1px solid var(--border-color, #334155);
                    text-align: center;
                }
                .stat-card h3 {
                    font-size: 0.9rem;
                    color: #94a3b8;
                    margin-bottom: 0.5rem;
                }
                .stat-card .value {
                    font-size: 2rem;
                    font-weight: bold;
                    color: var(--primary-color, #3b82f6);
                }
                .charts-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
                    gap: 2rem;
                    margin-bottom: 2rem;
                }
                .chart-card {
                    background: var(--bg-card, #1e293b);
                    padding: 1.5rem;
                    border-radius: 12px;
                    border: 1px solid var(--border-color, #334155);
                }
                .chart-card.large {
                    grid-column: 1 / -1;
                }
                .chart-card h3, .heatmap-section h3 {
                    margin-bottom: 1.5rem;
                    color: var(--text-primary);
                }
                .heatmap-section {
                    background: var(--bg-card, #1e293b);
                    padding: 1.5rem;
                    border-radius: 12px;
                    border: 1px solid var(--border-color, #334155);
                }
                .map-container {
                    overflow: hidden;
                    border-radius: 12px;
                    border: 1px solid #475569;
                }
            `}</style>
        </div>
    );
};

export default Analytics;
