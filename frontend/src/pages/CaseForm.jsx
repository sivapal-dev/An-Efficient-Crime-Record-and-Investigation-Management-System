import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { casesAPI, uploadFile } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Save, Upload } from 'lucide-react';

const CaseForm = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        crime_type: '',
        location: {
            address: '',
            city: '',
            state: '',
            coordinates: { lat: '', lon: '' }
        },
        victim_details: {
            name: '',
            age: '',
            gender: '',
            contact: '',
            statement: ''
        },
        witness_details: [],
        filed_by: user?.badge_number || '',
        status: 'Open',
        priority: 'Medium'
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name.includes('.')) {
            const [parent, child] = name.split('.');
            setFormData(prev => ({
                ...prev,
                [parent]: {
                    ...prev[parent],
                    [child]: value
                }
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            await casesAPI.createCase(formData);
            toast.success('Case registered successfully!');
            navigate('/cases');
        } catch (error) {
            toast.error('Failed to register case');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="cases-container">
            <div className="cases-header">
                <h1>Register New Case (FIR)</h1>
                <p>Fill in the details to register a new crime case</p>
            </div>

            <form onSubmit={handleSubmit} className="case-form">
                <div className="card">
                    <h3>Case Information</h3>
                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Case Title *</label>
                            <input
                                type="text"
                                name="title"
                                className="form-input"
                                value={formData.title}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Crime Type *</label>
                            <select
                                name="crime_type"
                                className="form-select"
                                value={formData.crime_type}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select Crime Type</option>
                                <option value="Theft">Theft</option>
                                <option value="Robbery">Robbery</option>
                                <option value="Assault">Assault</option>
                                <option value="Murder">Murder</option>
                                <option value="Burglary">Burglary</option>
                                <option value="Fraud">Fraud</option>
                                <option value="Kidnapping">Kidnapping</option>
                                <option value="Cybercrime">Cybercrime</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Description *</label>
                        <textarea
                            name="description"
                            className="form-textarea"
                            value={formData.description}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Status</label>
                            <select
                                name="status"
                                className="form-select"
                                value={formData.status}
                                onChange={handleChange}
                            >
                                <option value="Open">Open</option>
                                <option value="Under Investigation">Under Investigation</option>
                                <option value="Closed">Closed</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Priority</label>
                            <select
                                name="priority"
                                className="form-select"
                                value={formData.priority}
                                onChange={handleChange}
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <h3>Location Details</h3>
                    <div className="form-group">
                        <label className="form-label">Address *</label>
                        <input
                            type="text"
                            name="location.address"
                            className="form-input"
                            value={formData.location.address}
                            onChange={handleChange}
                            required
                        />
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">City *</label>
                            <input
                                type="text"
                                name="location.city"
                                className="form-input"
                                value={formData.location.city}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">State *</label>
                            <input
                                type="text"
                                name="location.state"
                                className="form-input"
                                value={formData.location.state}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>
                </div>

                <div className="card">
                    <h3>Victim Information</h3>
                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Victim Name *</label>
                            <input
                                type="text"
                                name="victim_details.name"
                                className="form-input"
                                value={formData.victim_details.name}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Age</label>
                            <input
                                type="number"
                                name="victim_details.age"
                                className="form-input"
                                value={formData.victim_details.age}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Gender</label>
                            <select
                                name="victim_details.gender"
                                className="form-select"
                                value={formData.victim_details.gender}
                                onChange={handleChange}
                            >
                                <option value="">Select</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Contact</label>
                        <input
                            type="text"
                            name="victim_details.contact"
                            className="form-input"
                            value={formData.victim_details.contact}
                            onChange={handleChange}
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Statement</label>
                        <textarea
                            name="victim_details.statement"
                            className="form-textarea"
                            value={formData.victim_details.statement}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                <div className="form-actions">
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/cases')}>
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        <Save size={20} />
                        {loading ? 'Saving...' : 'Register Case'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CaseForm;
