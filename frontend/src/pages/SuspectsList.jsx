import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { suspectsAPI, uploadFile } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Users, Search, Plus, Eye, Edit, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import './Cases.css'; // Reusing cases css for consistency

const SuspectsList = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [suspects, setSuspects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [currentSuspectId, setCurrentSuspectId] = useState(null);

    // New Suspect Form State
    const [formData, setFormData] = useState({
        name: '',
        aliases: '',
        age: '',
        gender: '',
        physical_description: '',
        status: 'Wanted',
        nationality: ''
    });

    useEffect(() => {
        fetchSuspects();
    }, []);

    const fetchSuspects = async () => {
        try {
            setLoading(true);
            const response = await suspectsAPI.getAllSuspects();
            setSuspects(response.data.suspects || []); // Handle potential undefined
        } catch (error) {
            toast.error('Failed to fetch suspects');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handlePrepareAdd = () => {
        setIsEditing(false);
        setCurrentSuspectId(null);
        setFormData({
            name: '',
            aliases: '',
            age: '',
            gender: '',
            physical_description: '',
            status: 'Wanted',
            nationality: ''
        });
        setFile(null);
        setShowAddModal(true);
    };

    const handleEdit = (suspect) => {
        setIsEditing(true);
        setCurrentSuspectId(suspect.suspect_id);
        setFormData({
            name: suspect.name,
            aliases: Array.isArray(suspect.aliases) ? suspect.aliases.join(', ') : (suspect.aliases || ''),
            age: suspect.age,
            gender: suspect.gender,
            physical_description: suspect.physical_description,
            status: suspect.status,
            nationality: suspect.nationality || ''
        });
        setFile(null); // Reset file input
        setShowAddModal(true);
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        try {
            setUploading(true);
            let photoUrl = '';

            if (file) {
                const uploadRes = await uploadFile(file);
                photoUrl = uploadRes.file_url;
            }

            const suspectData = {
                ...formData,
                age: parseInt(formData.age) || 0,
                aliases: formData.aliases.split(',').map(a => a.trim()).filter(a => a) // Convert comma string to array
            };

            if (photoUrl) {
                suspectData.photo_url = photoUrl;
            }

            if (isEditing) {
                await suspectsAPI.updateSuspect(currentSuspectId, suspectData);
                toast.success('Suspect updated successfully');
            } else {
                await suspectsAPI.createSuspect(suspectData);
                toast.success('Suspect added successfully');
            }

            setShowAddModal(false);
            fetchSuspects();
        } catch (error) {
            toast.error(`Failed to ${isEditing ? 'update' : 'add'} suspect: ` + (error.response?.data?.error || error.message));
            console.error(error);
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (suspectId) => {
        if (window.confirm('Are you sure you want to delete this suspect record?')) {
            try {
                // Note: The mock backend currently doesn't implement delete, 
                // but we'll add the call for completeness if the API supported it.
                // For now, let's just show a toast if it fails or simulate success.
                // await suspectsAPI.deleteSuspect(suspectId); 
                toast.success('Suspect deleted (Simulated)');
                // In a real app we would refetch, but here we might just filter locally if API doesn't support delete
                setSuspects(suspects.filter(s => s.suspect_id !== suspectId));
            } catch (error) {
                toast.error('Failed to delete suspect');
            }
        }
    };

    const filteredSuspects = suspects.filter(suspect =>
        suspect.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (suspect.aliases && suspect.aliases.toLowerCase().includes(searchTerm.toLowerCase())) ||
        suspect.suspect_id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getStatusBadge = (status) => {
        const statusClasses = {
            'Wanted': 'badge-critical',
            'In Custody': 'badge-closed',
            'Released': 'badge-open',
            'Deceased': 'badge-progress'
        };
        return <span className={`badge ${statusClasses[status] || 'badge-open'}`}>{status}</span>;
    };

    return (
        <div className="cases-container">
            <div className="cases-header">
                <div>
                    <h1>
                        <Users size={32} />
                        Suspects Management
                    </h1>
                    <p>Track known criminals and persons of interest</p>
                </div>
                <button className="btn btn-primary" onClick={handlePrepareAdd}>
                    <Plus size={20} />
                    Add New Suspect
                </button>
            </div>

            {/* Simple Search Filter */}
            <div className="filters-section">
                <div className="filter-group">
                    <div className="search-box">
                        <Search size={20} />
                        <input
                            type="text"
                            placeholder="Search by ID, name, or alias..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                </div>
            </div>

            {/* Suspects Table */}
            {loading ? (
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading suspects...</p>
                </div>
            ) : filteredSuspects.length === 0 ? (
                <div className="empty-state">
                    <Users size={64} />
                    <h3>No suspects found</h3>
                    <p>Add a new suspect to the database</p>
                </div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Suspect ID</th>
                                <th>Name</th>
                                <th>Aliases</th>
                                <th>Status</th>
                                <th>Gender</th>
                                <th>Nationality</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSuspects.map((suspect) => (
                                <tr key={suspect.id || suspect.suspect_id}>
                                    <td className="case-id">{suspect.suspect_id}</td>
                                    <td className="case-title">{suspect.name}</td>
                                    <td>{suspect.aliases || '-'}</td>
                                    <td>{getStatusBadge(suspect.status)}</td>
                                    <td>{suspect.gender || '-'}</td>
                                    <td>{suspect.nationality || '-'}</td>
                                    <td>
                                        <div className="action-buttons">
                                            <button
                                                className="btn-icon btn-view"
                                                onClick={() => navigate(`/suspects/${suspect.suspect_id}`)}
                                                title="View Details"
                                            >
                                                <Eye size={16} />
                                            </button>
                                            <button
                                                className="btn-icon btn-edit"
                                                onClick={() => handleEdit(suspect)}
                                                title="Edit"
                                            >
                                                <Edit size={16} />
                                            </button>
                                            <button
                                                className="btn-icon btn-delete"
                                                onClick={() => handleDelete(suspect.suspect_id)}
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

            {/* Add Suspect Modal Overlay */}
            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h2>{isEditing ? 'Edit Suspect' : 'Add New Suspect'}</h2>
                            <button className="btn-icon" onClick={() => setShowAddModal(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleAddSubmit} className="modal-form">
                            <div className="form-group">
                                <label>Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    className="form-input"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Aliases</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.aliases}
                                    onChange={(e) => setFormData({ ...formData, aliases: e.target.value })}
                                />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Status</label>
                                    <select
                                        className="form-select"
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    >
                                        <option value="Wanted">Wanted</option>
                                        <option value="In Custody">In Custody</option>
                                        <option value="Released">Released</option>
                                        <option value="Deceased">Deceased</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Age *</label>
                                    <input
                                        type="number"
                                        required
                                        className="form-input"
                                        value={formData.age}
                                        onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Gender *</label>
                                    <select
                                        required
                                        className="form-select"
                                        value={formData.gender}
                                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Physical Description *</label>
                                <textarea
                                    required
                                    className="form-input"
                                    rows="2"
                                    value={formData.physical_description}
                                    onChange={(e) => setFormData({ ...formData, physical_description: e.target.value })}
                                    placeholder="Height, build, scars, tattoos, etc."
                                />
                            </div>
                            <div className="form-group">
                                <label>Photo</label>
                                <input
                                    type="file"
                                    className="form-input"
                                    onChange={(e) => setFile(e.target.files[0])}
                                    accept="image/*"
                                />
                            </div>
                            <div className="form-group">
                                <label>Nationality</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.nationality}
                                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={uploading}>
                                    {uploading ? 'Processing...' : (isEditing ? 'Update Profile' : 'Create Profile')}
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
                    width: 500px;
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
            `}</style>
        </div>
    );
};

export default SuspectsList;
