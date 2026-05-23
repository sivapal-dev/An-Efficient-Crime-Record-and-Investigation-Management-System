import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { evidenceAPI, casesAPI, uploadFile } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FileText, Search, Plus, Eye, Edit, Trash2, X, Archive } from 'lucide-react';
import toast from 'react-hot-toast';
import './Cases.css';

const EvidenceList = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [evidence, setEvidence] = useState([]);
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [currentEvidenceId, setCurrentEvidenceId] = useState(null);

    // New Evidence Form State
    const [formData, setFormData] = useState({
        case_id: '',
        name: '',
        type: 'Physical', // Frontend uses 'type'
        description: '',
        storage_location: '',
        status: 'Collected',
        collected_by: user ? user.email : ''
    });

    useEffect(() => {
        fetchEvidence();
        fetchCases();
    }, []);

    const fetchEvidence = async () => {
        try {
            setLoading(true);
            const response = await evidenceAPI.getAllEvidence();
            setEvidence(response.data.evidence || []);
        } catch (error) {
            toast.error('Failed to fetch evidence');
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
        setCurrentEvidenceId(null);
        setFormData({
            case_id: cases.length > 0 ? cases[0].case_id : '',
            name: '',
            type: 'Physical',
            description: '',
            storage_location: '',
            status: 'Collected',
            collected_by: user ? user.email : ''
        });
        setFile(null);
        setShowAddModal(true);
    };

    const handleEdit = (item) => {
        setIsEditing(true);
        setCurrentEvidenceId(item.evidence_id);
        setFormData({
            case_id: item.case_id,
            name: item.name,
            type: item.evidence_type || 'Physical', // Backend returns evidence_type
            description: item.description,
            storage_location: item.storage_location || '',
            status: item.status || 'Collected',
            collected_by: item.collected_by || (user ? user.email : '')
        });
        setFile(null);
        setShowAddModal(true);
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        try {
            setUploading(true);
            let fileUrls = [];

            if (file) {
                const uploadRes = await uploadFile(file);
                fileUrls.push(uploadRes.file_url);
            }

            // Prepare payload
            const payload = {
                ...formData,
                evidence_type: formData.type // Map type to evidence_type for backend consistency
            };
            if (fileUrls.length > 0) {
                payload.file_urls = fileUrls;
            }

            if (isEditing) {
                await evidenceAPI.updateEvidence(currentEvidenceId, payload);
                toast.success('Evidence updated successfully');
            } else {
                await evidenceAPI.createEvidence(payload);
                toast.success('Evidence logged successfully');
            }

            setShowAddModal(false);
            setFile(null); // Reset file
            fetchEvidence();
        } catch (error) {
            toast.error(`Failed to ${isEditing ? 'update' : 'log'} evidence: ` + (error.response?.data?.error || error.message));
            console.error(error);
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (evidenceId) => {
        if (window.confirm('Are you sure you want to delete this evidence record?')) {
            try {
                await evidenceAPI.deleteEvidence(evidenceId);
                toast.success('Evidence deleted');
                setEvidence(evidence.filter(e => e.evidence_id !== evidenceId));
            } catch (error) {
                toast.error('Failed to delete evidence');
            }
        }
    };

    const filteredEvidence = evidence.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.evidence_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.case_id && item.case_id.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const getStatusBadge = (status) => {
        const statusClasses = {
            'Collected': 'badge-open',
            'Processed': 'badge-progress',
            'In Custody': 'badge-closed',
            'Disposed': 'badge-critical'
        };
        return <span className={`badge ${statusClasses[status] || 'badge-open'}`}>{status}</span>;
    };

    return (
        <div className="cases-container">
            <div className="cases-header">
                <div>
                    <h1>
                        <Archive size={32} />
                        Evidence Management
                    </h1>
                    <p>Track biological, physical, and digital evidence</p>
                </div>
                <button className="btn btn-primary" onClick={handlePrepareAdd}>
                    <Plus size={20} />
                    Log New Evidence
                </button>
            </div>

            {/* Simple Search Filter */}
            <div className="filters-section">
                <div className="filter-group">
                    <div className="search-box">
                        <Search size={20} />
                        <input
                            type="text"
                            placeholder="Search by ID, name, or Case ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                </div>
            </div>

            {/* Evidence Table */}
            {loading ? (
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading evidence...</p>
                </div>
            ) : filteredEvidence.length === 0 ? (
                <div className="empty-state">
                    <Archive size={64} />
                    <h3>No evidence logged</h3>
                    <p>Log new evidence to the database</p>
                </div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Evidence ID</th>
                                <th>Name</th>
                                <th>Type</th>
                                <th>Case ID</th>
                                <th>Storage Location</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredEvidence.map((item) => (
                                <tr key={item.id || item.evidence_id}>
                                    <td className="case-id">{item.evidence_id}</td>
                                    <td className="case-title">{item.name}</td>
                                    <td>{item.evidence_type || item.type}</td>
                                    <td>{item.case_id || '-'}</td>
                                    <td>{item.storage_location || '-'}</td>
                                    <td>{getStatusBadge(item.status)}</td>
                                    <td>
                                        <div className="action-buttons">
                                            <button
                                                className="btn-icon btn-view"
                                                onClick={() => navigate(`/evidence/${item.evidence_id}`)}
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
                                            <button
                                                className="btn-icon btn-delete"
                                                onClick={() => handleDelete(item.evidence_id)}
                                                title="Delete"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Add Evidence Modal Overlay */}
            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2>{isEditing ? 'Edit Evidence' : 'Log New Evidence'}</h2>
                            <button className="btn-icon" onClick={() => setShowAddModal(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleAddSubmit} className="modal-form">
                            <div className="form-group">
                                <label>Case ID *</label>
                                <select
                                    required
                                    className="form-select"
                                    value={formData.case_id}
                                    onChange={(e) => setFormData({ ...formData, case_id: e.target.value })}
                                    disabled={isEditing} // Usually linked case doesn't change
                                >
                                    <option value="">Select Related Case</option>
                                    {cases.map(c => (
                                        <option key={c.case_id} value={c.case_id}>
                                            {c.case_id} - {c.title}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Evidence Name *</label>
                                    <input
                                        type="text"
                                        required
                                        className="form-input"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="e.g. Bloody Knife, USB Drive"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Type</label>
                                    <select
                                        className="form-select"
                                        value={formData.type}
                                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    >
                                        <option value="Physical">Physical Object</option>
                                        <option value="Biological">Biological (DNA, Blood)</option>
                                        <option value="Digital">Digital/Electronic</option>
                                        <option value="Document">Document/Paper</option>
                                        <option value="Trace">Trace (Fiber, Hair)</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Status</label>
                                <select
                                    className="form-select"
                                    value={formData.status}
                                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                >
                                    <option value="Collected">Collected</option>
                                    <option value="Processed">Processed</option>
                                    <option value="In Custody">In Custody</option>
                                    <option value="Disposed">Disposed</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea
                                    className="form-input"
                                    rows="3"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Storage Location</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.storage_location}
                                    onChange={(e) => setFormData({ ...formData, storage_location: e.target.value })}
                                    placeholder="e.g. Evidence Room A, Locker 42"
                                />
                            </div>

                            <div className="form-group">
                                <label>Attachment (Image/Document)</label>
                                <input
                                    type="file"
                                    className="form-input"
                                    onChange={(e) => setFile(e.target.files[0])}
                                />
                            </div>

                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={uploading}>
                                    {uploading ? 'Processing...' : (isEditing ? 'Update Evidence' : 'Log Evidence')}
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

export default EvidenceList;
