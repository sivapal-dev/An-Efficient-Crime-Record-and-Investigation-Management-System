import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { investigationsAPI, casesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Activity, Search, Plus, Eye, Edit, Trash2, X, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import './Cases.css';

const InvestigationsList = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [investigations, setInvestigations] = useState([]);
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [currentInvestigationId, setCurrentInvestigationId] = useState(null);

    // New Investigation Form State
    const [formData, setFormData] = useState({
        case_id: '',
        title: '',
        lead_officer: user ? user.full_name : '',
        status: 'Active',
        priority: 'Medium'
    });

    useEffect(() => {
        fetchInvestigations();
        fetchCases();
    }, []);

    const fetchInvestigations = async () => {
        try {
            setLoading(true);
            const response = await investigationsAPI.getAllInvestigations();
            setInvestigations(response.data.investigations || []);
        } catch (error) {
            toast.error('Failed to fetch investigations');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const fetchCases = async () => {
        try {
            const response = await casesAPI.getAllCases();
            setCases(response.data.cases || []);
        } catch (error) {
            console.error('Failed to fetch cases for dropdown', error);
        }
    };

    const handlePrepareAdd = () => {
        setIsEditing(false);
        setCurrentInvestigationId(null);
        setFormData({
            case_id: cases.length > 0 ? cases[0].case_id : '',
            title: '',
            lead_officer: user ? user.full_name : '',
            status: 'Active',
            priority: 'Medium'
        });
        setShowAddModal(true);
    };

    const handleEdit = (inv) => {
        setIsEditing(true);
        setCurrentInvestigationId(inv.investigation_id);
        setFormData({
            case_id: inv.case_id,
            title: inv.title,
            lead_officer: inv.lead_officer || (inv.assigned_officers && inv.assigned_officers.length > 0 ? inv.assigned_officers[0] : ''),
            status: inv.status,
            priority: inv.priority || 'Medium'
        });
        setShowAddModal(true);
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEditing) {
                await investigationsAPI.updateInvestigation(currentInvestigationId, formData);
                toast.success('Investigation updated successfully');
            } else {
                await investigationsAPI.createInvestigation(formData);
                toast.success('Investigation started successfully');
            }
            setShowAddModal(false);
            fetchInvestigations();
        } catch (error) {
            toast.error(`Failed to ${isEditing ? 'update' : 'start'} investigation: ` + (error.response?.data?.error || error.message));
            console.error(error);
        }
    };

    const filteredInvestigations = investigations.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.investigation_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.lead_officer && item.lead_officer.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const getStatusBadge = (status) => {
        const statusClasses = {
            'Active': 'badge-progress',
            'Pending': 'badge-open',
            'Closed': 'badge-closed',
            'Suspended': 'badge-critical'
        };
        return <span className={`badge ${statusClasses[status] || 'badge-open'}`}>{status}</span>;
    };

    return (
        <div className="cases-container">
            <div className="cases-header">
                <div>
                    <h1>
                        <Activity size={32} />
                        Investigations Management
                    </h1>
                    <p>Manage active investigations and officer assignments</p>
                </div>
                <button className="btn btn-primary" onClick={handlePrepareAdd}>
                    <Plus size={20} />
                    Start New Investigation
                </button>
            </div>

            {/* Simple Search Filter */}
            <div className="filters-section">
                <div className="filter-group">
                    <div className="search-box">
                        <Search size={20} />
                        <input
                            type="text"
                            placeholder="Search by ID, Title, or Officer..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                </div>
            </div>

            {/* Investigations Table */}
            {loading ? (
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading investigations...</p>
                </div>
            ) : filteredInvestigations.length === 0 ? (
                <div className="empty-state">
                    <ClipboardList size={64} />
                    <h3>No active investigations</h3>
                    <p>Start a new investigation linked to a case</p>
                </div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Investigation ID</th>
                                <th>Title</th>
                                <th>Related Case</th>
                                <th>Lead Officer</th>
                                <th>Start Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredInvestigations.map((item) => (
                                <tr key={item.id || item.investigation_id}>
                                    <td className="case-id">{item.investigation_id}</td>
                                    <td className="case-title">{item.title}</td>
                                    <td>{item.case_id || '-'}</td>
                                    <td>{item.lead_officer || (item.assigned_officers ? item.assigned_officers[0] : '-')}</td>
                                    <td>{item.start_date ? new Date(item.start_date).toLocaleDateString() : new Date(item.created_at).toLocaleDateString()}</td>
                                    <td>{getStatusBadge(item.status)}</td>
                                    <td>
                                        <div className="action-buttons">
                                            <button
                                                className="btn-icon btn-view"
                                                onClick={() => navigate(`/investigations/${item.investigation_id}`)}
                                                title="View Details"
                                            >
                                                <Eye size={16} />
                                            </button>
                                            <button
                                                className="btn-icon btn-edit"
                                                onClick={() => handleEdit(item)}
                                                title="Edit"
                                            >
                                                <Edit size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Add Investigation Modal Overlay */}
            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2>{isEditing ? 'Edit Investigation' : 'Start New Investigation'}</h2>
                            <button className="btn-icon" onClick={() => setShowAddModal(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleAddSubmit} className="modal-form">
                            <div className="form-group">
                                <label>Related Case *</label>
                                <select
                                    required
                                    className="form-select"
                                    value={formData.case_id}
                                    onChange={(e) => setFormData({ ...formData, case_id: e.target.value })}
                                    disabled={isEditing} // Often case ID shouldn't stick change easily
                                >
                                    <option value="">Select Case</option>
                                    {cases.map(c => (
                                        <option key={c.case_id} value={c.case_id}>
                                            {c.case_id} - {c.title}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Investigation Title *</label>
                                <input
                                    type="text"
                                    required
                                    className="form-input"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="e.g. Homicide Inquiry: Downtown"
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Lead Officer</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.lead_officer}
                                        onChange={(e) => setFormData({ ...formData, lead_officer: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Status</label>
                                    <select
                                        className="form-select"
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Pending">Pending</option>
                                        <option value="Suspended">Suspended</option>
                                        <option value="Closed">Closed</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Priority</label>
                                <select
                                    className="form-select"
                                    value={formData.priority}
                                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                >
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                    <option value="Critical">Critical</option>
                                </select>
                            </div>

                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">
                                    {isEditing ? 'Update Investigation' : 'Start Investigation'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style jsx>{`
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.7);
                    display: flex;
                    justify-content: flex-end; /* Align to right */
                    align-items: flex-start;
                    z-index: 1000;
                    backdrop-filter: blur(4px);
                }
                .modal-content {
                    background: var(--bg-card, #1e293b);
                    padding: 2rem;
                    /* Full height, slide drawer style */
                    height: 100vh;
                    width: 600px;
                    max-width: 90%;
                    border-left: 1px solid var(--border-color, #334155);
                    border-radius: 0; /* Remove rounded corners on the side */
                    overflow-y: auto;
                    animation: slideInRight 0.3s ease-out;
                    box-shadow: -10px 0 25px rgba(0,0,0,0.5);
                }
                @keyframes slideInRight {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                }
                .modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 2rem;
                }
                .modal-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 1rem;
                    margin-top: 2rem;
                    margin-bottom: 2rem; /* Add bottom margin for scrolling */
                }
                .form-group {
                    margin-bottom: 1rem;
                }
                .form-row {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 1rem;
                }
                .form-input, .form-select {
                    width: 100%;
                    padding: 0.75rem;
                    border-radius: 6px;
                    border: 1px solid var(--border-color, #334155);
                    background: var(--bg-input, #0f172a);
                    color: var(--text-primary, #f8fafc);
                }
                textarea.form-input {
                    resize: vertical;
                }
            `}</style>
        </div>
    );
};

export default InvestigationsList;
