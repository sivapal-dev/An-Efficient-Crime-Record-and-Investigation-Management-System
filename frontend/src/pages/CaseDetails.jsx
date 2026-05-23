import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { casesAPI, reportsAPI, evidenceAPI } from '../services/api';
import { FileText, ArrowLeft, MapPin, User, Calendar, AlertTriangle, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import './Cases.css';

const CaseDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [caseData, setCaseData] = useState(null);
    const [evidence, setEvidence] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchCaseDetails();
    }, [id]);

    const fetchCaseDetails = async () => {
        try {
            setLoading(true);
            const [caseRes, evidenceRes] = await Promise.all([
                casesAPI.getCaseById(id),
                evidenceAPI.getAllEvidence({ case_id: id })
            ]);
            setCaseData(caseRes.data.case);
            setEvidence(evidenceRes.data.evidence || []);
        } catch (error) {
            toast.error('Failed to load case details');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadReport = async () => {
        try {
            const loadingToast = toast.loading('Generating PDF Report...');
            const response = await reportsAPI.downloadCasePDF(id);

            // Create blob link to download
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Case_Report_${caseData.case_id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();

            toast.dismiss(loadingToast);
            toast.success('Report downloaded successfully');
        } catch (error) {
            toast.error('Failed to download report');
            console.error(error);
        }
    };

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>;
    if (!caseData) return <div className="error-state">Case not found</div>;

    const { location, victim_details } = caseData;

    return (
        <div className="cases-container">
            <div className="cases-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button className="btn-icon" onClick={() => navigate('/cases')}>
                        <ArrowLeft size={24} />
                    </button>
                    <div>
                        <h1>{caseData.case_id}</h1>
                        <p>{caseData.title}</p>
                    </div>
                </div>
                <div className="action-buttons">
                    <button className="btn btn-primary" onClick={handleDownloadReport}>
                        <FileText size={18} />
                        Generate Report (PDF)
                    </button>
                </div>
            </div>

            <div className="details-grid">
                {/* Main Info Card */}
                <div className="card full-width">
                    <div className="card-header">
                        <h3>Case Overview</h3>
                        <span className={`badge badge-${caseData.status === 'Open' ? 'open' : 'closed'}`}>
                            {caseData.status}
                        </span>
                    </div>

                    <div className="info-row">
                        <div className="info-item">
                            <label><AlertTriangle size={16} /> Crime Type</label>
                            <span>{caseData.crime_type}</span>
                        </div>
                        <div className="info-item">
                            <label><Shield size={16} /> Priority</label>
                            <span className={`badge badge-${caseData.priority === 'High' ? 'critical' : 'medium'}`}>
                                {caseData.priority}
                            </span>
                        </div>
                        <div className="info-item">
                            <label><Calendar size={16} /> Date Filed</label>
                            <span>{new Date(caseData.created_at).toLocaleString()}</span>
                        </div>
                        <div className="info-item">
                            <label><User size={16} /> Filed By (Officer)</label>
                            <span>{caseData.filed_by}</span>
                        </div>
                    </div>

                    <div className="description-box">
                        <label>Description</label>
                        <p>{caseData.description}</p>
                    </div>
                </div>

                {/* Location & Victim */}
                <div className="card">
                    <h3><MapPin size={20} /> Location Details</h3>
                    <div className="detail-list">
                        <div className="detail-row">
                            <span>Address:</span> {location?.address}
                        </div>
                        <div className="detail-row">
                            <span>City:</span> {location?.city}
                        </div>
                        <div className="detail-row">
                            <span>State:</span> {location?.state}
                        </div>
                    </div>
                </div>

                <div className="card">
                    <h3><User size={20} /> Victim Details</h3>
                    <div className="detail-list">
                        <div className="detail-row">
                            <span>Name:</span> {victim_details?.name}
                        </div>
                        <div className="detail-row">
                            <span>Age/Gender:</span> {victim_details?.age}, {victim_details?.gender}
                        </div>
                        <div className="detail-row">
                            <span>Contact:</span> {victim_details?.contact}
                        </div>
                        <div className="detail-row">
                            <span>Statement:</span> <br />
                            <p className="small-text">{victim_details?.statement || 'No statement recorded.'}</p>
                        </div>
                    </div>
                </div>

                {/* Evidence Summary */}
                <div className="card full-width">
                    <h3>Evidence Log ({evidence.length})</h3>
                    {evidence.length > 0 ? (
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Type</th>
                                    <th>Description</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {evidence.map(ev => (
                                    <tr key={ev.evidence_id}>
                                        <td>{ev.evidence_id}</td>
                                        <td>{ev.evidence_type}</td>
                                        <td>{ev.description}</td>
                                        <td>{ev.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <p className="empty-text">No evidence recorded for this case.</p>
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
                .card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 1.5rem;
                }
                .info-row {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 1rem;
                    margin-bottom: 2rem;
                    padding-bottom: 1.5rem;
                    border-bottom: 1px solid #334155;
                }
                .info-item {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;
                }
                .info-item label {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    color: #94a3b8;
                    font-size: 0.85rem;
                }
                .description-box label {
                    display: block;
                    color: #94a3b8;
                    margin-bottom: 0.5rem;
                    font-size: 0.85rem;
                }
                .description-box p {
                    line-height: 1.6;
                    color: #e2e8f0;
                }
                .detail-list {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }
                .detail-row span {
                    color: #94a3b8;
                    font-weight: 500;
                    margin-right: 0.5rem;
                }
                .small-text {
                    font-size: 0.9rem;
                    color: #cbd5e1;
                    font-style: italic;
                    margin-top: 0.5rem;
                }
                .empty-text {
                    color: #64748b;
                    font-style: italic;
                    text-align: center;
                    padding: 2rem;
                }
            `}</style>
        </div>
    );
};

export default CaseDetails;
