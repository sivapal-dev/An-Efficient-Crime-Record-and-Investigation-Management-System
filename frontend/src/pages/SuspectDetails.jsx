import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { suspectsAPI, casesAPI } from '../services/api';
import { User, ArrowLeft, Shield, AlertTriangle, FileText, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import './Cases.css';

const SuspectDetails = () => {
    const { suspectId } = useParams();
    const navigate = useNavigate();
    const [suspect, setSuspect] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSuspectDetails();
    }, [suspectId]);

    const fetchSuspectDetails = async () => {
        try {
            setLoading(true);
            const response = await suspectsAPI.getSuspectById(suspectId);
            setSuspect(response.data.suspect);
        } catch (error) {
            toast.error('Failed to load suspect details');
            console.error(error);
            navigate('/suspects');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>;
    if (!suspect) return <div className="error-state">Suspect not found</div>;

    const getStatusBadge = (status) => {
        const classes = {
            'Wanted': 'badge-critical',
            'In Custody': 'badge-closed',
            'Released': 'badge-open',
            'Deceased': 'badge-progress'
        };
        return classes[status] || 'badge-open';
    };

    return (
        <div className="cases-container">
            <div className="cases-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button className="btn-icon" onClick={() => navigate('/suspects')}>
                        <ArrowLeft size={24} />
                    </button>
                    <div>
                        <h1>{suspect.name}</h1>
                        <div className="flex gap-2 items-center" style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                            <span className={`badge ${getStatusBadge(suspect.status)}`}>
                                {suspect.status}
                            </span>
                            <span className="text-secondary" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                                ID: {suspect.suspect_id}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="details-grid">
                {/* Profile Card */}
                <div className="card">
                    <div className="flex justify-between items-start" style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                            <h3><User size={20} /> Personal Information</h3>
                            <div className="detail-list" style={{ marginTop: '1rem' }}>
                                <div className="detail-row"><span>Aliases:</span> {suspect.aliases || 'None'}</div>
                                <div className="detail-row"><span>Age:</span> {suspect.age}</div>
                                <div className="detail-row"><span>Gender:</span> {suspect.gender}</div>
                                <div className="detail-row"><span>Nationality:</span> {suspect.nationality}</div>
                                <div className="detail-row"><span>Address:</span> {suspect.address || 'Unknown'}</div>
                            </div>
                        </div>
                        {suspect.photo_url && (
                            <img
                                src={suspect.photo_url}
                                alt={suspect.name}
                                style={{
                                    width: '120px',
                                    height: '140px',
                                    objectFit: 'cover',
                                    borderRadius: '8px',
                                    border: '1px solid #334155'
                                }}
                            />
                        )}
                    </div>
                </div>

                {/* Physical Description */}
                <div className="card">
                    <h3><Activity size={20} /> Biological Profile</h3>
                    <div className="detail-list">
                        <div className="description-box" style={{ marginTop: '1rem' }}>
                            <label>Physical Description</label>
                            <p>{suspect.physical_description || 'No description available.'}</p>
                        </div>
                        {suspect.fingerprint_data && (
                            <div className="mt-4" style={{ marginTop: '1rem' }}>
                                <label style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Biometrics</label>
                                <div className="flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981' }}>
                                    <Shield size={16} />
                                    <span>Fingerprint Data on File</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Criminal History */}
                <div className="card full-width">
                    <h3><AlertTriangle size={20} /> Criminal History & Activity</h3>
                    {suspect.criminal_history && suspect.criminal_history.length > 0 ? (
                        <div className="history-list" style={{ marginTop: '1rem' }}>
                            {suspect.criminal_history.map((record, index) => (
                                <div key={index} className="history-item" style={{
                                    padding: '1rem',
                                    background: 'rgba(255,255,255,0.03)',
                                    borderRadius: '6px',
                                    marginBottom: '0.5rem',
                                    borderLeft: '2px solid #ef4444'
                                }}>
                                    {/* The backend model suggests criminal_history might be a list of strings or objects. 
                                        Assuming string based on typical mock data, but if object handle it. */}
                                    {typeof record === 'string' ? record : JSON.stringify(record)}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="empty-text">No prior criminal history recorded.</p>
                    )}
                </div>

                {/* Linked Cases */}
                <div className="card full-width">
                    <h3><FileText size={20} /> Linked Cases</h3>
                    {suspect.case_ids && suspect.case_ids.length > 0 ? (
                        <div className="grid grid-cols-2 gap-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                            {suspect.case_ids.map(caseId => (
                                <div
                                    key={caseId}
                                    className="case-link-card"
                                    onClick={() => navigate(`/cases/${caseId}`)}
                                    style={{
                                        cursor: 'pointer',
                                        padding: '1rem',
                                        background: '#0f172a',
                                        border: '1px solid #334155',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    <span style={{ fontWeight: '500', color: '#3b82f6' }}>{caseId}</span>
                                    <ArrowLeft size={16} style={{ transform: 'rotate(180deg)', color: '#64748b' }} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="empty-text">No cases linked to this suspect.</p>
                    )}
                </div>
            </div>

            <style jsx>{`
                .details-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 1.5rem;
                }
                .full-width {
                    grid-column: 1 / -1;
                }
                .detail-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 0.5rem 0;
                    border-bottom: 1px solid #334155;
                }
                .detail-row:last-child {
                    border-bottom: none;
                }
                .detail-row span {
                    color: #94a3b8;
                    font-weight: 500;
                }
                .case-link-card:hover {
                    border-color: #3b82f6;
                    background: rgba(59, 130, 246, 0.1);
                }
            `}</style>
        </div>
    );
};

export default SuspectDetails;
