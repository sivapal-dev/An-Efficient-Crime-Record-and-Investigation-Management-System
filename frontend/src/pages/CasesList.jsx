import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { casesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FileText, Search, Filter, Plus, Eye, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import './Cases.css';

const CasesList = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        search: '',
        status: '',
        crime_type: '',
        priority: ''
    });

    useEffect(() => {
        fetchCases();
    }, [filters]);

    const fetchCases = async () => {
        try {
            setLoading(true);
            const response = await casesAPI.getAllCases(filters);
            setCases(response.data.cases);
        } catch (error) {
            toast.error('Failed to fetch cases');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        setFilters({
            ...filters,
            [e.target.name]: e.target.value
        });
    };

    const handleDelete = async (caseId) => {
        if (window.confirm('Are you sure you want to delete this case?')) {
            try {
                await casesAPI.deleteCase(caseId);
                toast.success('Case deleted successfully');
                fetchCases();
            } catch (error) {
                toast.error('Failed to delete case');
            }
        }
    };

    const getStatusBadge = (status) => {
        const statusClasses = {
            'Open': 'badge-open',
            'Under Investigation': 'badge-progress',
            'Closed': 'badge-closed',
            'Cold Case': 'badge-critical'
        };
        return <span className={`badge ${statusClasses[status] || 'badge-open'}`}>{status}</span>;
    };

    const getPriorityBadge = (priority) => {
        const priorityClasses = {
            'Low': 'priority-low',
            'Medium': 'priority-medium',
            'High': 'priority-high',
            'Critical': 'priority-critical'
        };
        return <span className={`priority-badge ${priorityClasses[priority] || 'priority-medium'}`}>{priority}</span>;
    };

    return (
        <div className="cases-container">
            <div className="cases-header">
                <div>
                    <h1>
                        <FileText size={32} />
                        Case Management
                    </h1>
                    <p>Manage and track all crime cases</p>
                </div>
                <button className="btn btn-primary" onClick={() => navigate('/cases/new')}>
                    <Plus size={20} />
                    Register New Case
                </button>
            </div>

            {/* Filters */}
            <div className="filters-section">
                <div className="filter-group">
                    <div className="search-box">
                        <Search size={20} />
                        <input
                            type="text"
                            name="search"
                            placeholder="Search by case ID, title, or description..."
                            value={filters.search}
                            onChange={handleFilterChange}
                            className="search-input"
                        />
                    </div>
                </div>

                <div className="filter-row">
                    <select
                        name="status"
                        value={filters.status}
                        onChange={handleFilterChange}
                        className="filter-select"
                    >
                        <option value="">All Status</option>
                        <option value="Open">Open</option>
                        <option value="Under Investigation">Under Investigation</option>
                        <option value="Closed">Closed</option>
                        <option value="Cold Case">Cold Case</option>
                    </select>

                    <select
                        name="crime_type"
                        value={filters.crime_type}
                        onChange={handleFilterChange}
                        className="filter-select"
                    >
                        <option value="">All Crime Types</option>
                        <option value="Theft">Theft</option>
                        <option value="Robbery">Robbery</option>
                        <option value="Assault">Assault</option>
                        <option value="Murder">Murder</option>
                        <option value="Burglary">Burglary</option>
                        <option value="Fraud">Fraud</option>
                        <option value="Kidnapping">Kidnapping</option>
                        <option value="Cybercrime">Cybercrime</option>
                    </select>

                    <select
                        name="priority"
                        value={filters.priority}
                        onChange={handleFilterChange}
                        className="filter-select"
                    >
                        <option value="">All Priorities</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                    </select>
                </div>
            </div>

            {/* Cases Table */}
            {loading ? (
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading cases...</p>
                </div>
            ) : cases.length === 0 ? (
                <div className="empty-state">
                    <FileText size={64} />
                    <h3>No cases found</h3>
                    <p>Try adjusting your filters or register a new case</p>
                </div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Case ID</th>
                                <th>Title</th>
                                <th>Crime Type</th>
                                <th>Location</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th>Filed By</th>
                                <th>Date</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cases.map((caseItem) => (
                                <tr key={caseItem._id}>
                                    <td className="case-id">{caseItem.case_id}</td>
                                    <td className="case-title">{caseItem.title}</td>
                                    <td>{caseItem.crime_type}</td>
                                    <td>{caseItem.location?.city || 'N/A'}</td>
                                    <td>{getStatusBadge(caseItem.status)}</td>
                                    <td>{getPriorityBadge(caseItem.priority)}</td>
                                    <td>{caseItem.filed_by}</td>
                                    <td>{new Date(caseItem.created_at).toLocaleDateString()}</td>
                                    <td>
                                        <div className="action-buttons">
                                            <button
                                                className="btn-icon btn-view"
                                                onClick={() => navigate(`/cases/${caseItem.case_id}`)}
                                                title="View Details"
                                            >
                                                <Eye size={16} />
                                            </button>
                                            <button
                                                className="btn-icon btn-edit"
                                                onClick={() => navigate(`/cases/${caseItem.case_id}/edit`)}
                                                title="Edit Case"
                                            >
                                                <Edit size={16} />
                                            </button>
                                            {user?.role === 'admin' && (
                                                <button
                                                    className="btn-icon btn-delete"
                                                    onClick={() => handleDelete(caseItem.case_id)}
                                                    title="Delete Case"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="cases-footer">
                <p>Showing {cases.length} case(s)</p>
            </div>
        </div>
    );
};

export default CasesList;
