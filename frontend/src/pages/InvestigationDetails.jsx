import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { investigationsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Activity, ArrowLeft, CheckSquare, MessageSquare, Plus, Calendar, User } from 'lucide-react';
import toast from 'react-hot-toast';
import './Cases.css';

const InvestigationDetails = () => {
    const { investigationId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [investigation, setInvestigation] = useState(null);
    const [loading, setLoading] = useState(true);
    const [newTask, setNewTask] = useState('');
    const [assignedTo, setAssignedTo] = useState('');
    const [newNote, setNewNote] = useState('');

    useEffect(() => {
        fetchDetails();
    }, [investigationId]);

    const fetchDetails = async () => {
        try {
            setLoading(true);
            const response = await investigationsAPI.getInvestigationById(investigationId);
            const inv = response.data.investigation;
            setInvestigation(inv);
            if (inv.lead_officer) setAssignedTo(inv.lead_officer);
            else if (inv.assigned_officers && inv.assigned_officers.length > 0) setAssignedTo(inv.assigned_officers[0]);
        } catch (error) {
            toast.error('Failed to load investigation details');
            navigate('/investigations');
        } finally {
            setLoading(false);
        }
    };

    const handleAddTask = async (e) => {
        e.preventDefault();
        if (!newTask.trim()) return;
        try {
            if (!assignedTo) {
                toast.error('Please assign the task to an officer');
                return;
            }
            await investigationsAPI.addTask(investigationId, {
                description: newTask,
                assigned_to: assignedTo,
                due_date: new Date(Date.now() + 86400000).toISOString() // Default tomorrow
            });
            setNewTask('');
            toast.success('Task added');
            fetchDetails();
        } catch (error) {
            toast.error('Failed to add task');
        }
    };

    const handleAddNote = async (e) => {
        e.preventDefault();
        if (!newNote.trim()) return;
        try {
            await investigationsAPI.addNote(investigationId, {
                note: newNote,
                officer: user?.full_name || 'Officer'
            });
            setNewNote('');
            toast.success('Note added');
            fetchDetails();
        } catch (error) {
            toast.error('Failed to add note');
        }
    };

    const handleTaskToggle = async (task) => {
        try {
            await investigationsAPI.updateTask(investigationId, task.task_id, {
                status: task.status === 'Pending' ? 'Completed' : 'Pending'
            });
            fetchDetails();
        } catch (error) {
            toast.error('Failed to update task');
        }
    };

    if (loading) return <div className="loading-container"><div className="spinner"></div></div>;
    if (!investigation) return <div className="error-state">Investigation not found</div>;

    return (
        <div className="cases-container">
            <div className="cases-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button className="btn-icon" onClick={() => navigate('/investigations')}>
                        <ArrowLeft size={24} />
                    </button>
                    <div>
                        <h1>{investigation.title}</h1>
                        <p>{investigation.investigation_id} • {investigation.status}</p>
                    </div>
                </div>
            </div>

            <div className="details-grid">
                {/* Info Card */}
                <div className="card full-width">
                    <div className="info-row">
                        <div className="info-item">
                            <label><User size={16} /> Lead Officer</label>
                            <span>{investigation.lead_officer}</span>
                        </div>
                        <div className="info-item">
                            <label><Calendar size={16} /> Start Date</label>
                            <span>{new Date(investigation.start_date).toLocaleDateString()}</span>
                        </div>
                        <div className="info-item">
                            <label>Related Case</label>
                            <span
                                className="link-text"
                                onClick={() => navigate(`/cases/${investigation.case_id}`)}
                                style={{ color: '#3b82f6', cursor: 'pointer' }}
                            >
                                {investigation.case_id}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Tasks Section */}
                <div className="card">
                    <h3><CheckSquare size={20} /> Tasks</h3>
                    <form onSubmit={handleAddTask} className="flex gap-2 mb-4" style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Add new task..."
                            value={newTask}
                            onChange={(e) => setNewTask(e.target.value)}
                            style={{ flex: 1 }}
                        />
                        <select
                            className="form-select"
                            value={assignedTo}
                            onChange={(e) => setAssignedTo(e.target.value)}
                            style={{ width: '150px', padding: '0.5rem', background: '#1e293b', border: '1px solid #334155', color: 'white', borderRadius: '0.375rem' }}
                        >
                            <option value="">Assign to...</option>
                            {investigation.assigned_officers?.map(officer => (
                                <option key={officer} value={officer}>{officer}</option>
                            ))}
                        </select>
                        <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem' }}>
                            <Plus size={20} />
                        </button>
                    </form>

                    <div className="tasks-list">
                        {investigation.tasks?.map((task, idx) => (
                            <div key={idx} className={`task-item ${task.status === 'Completed' ? 'completed' : ''}`} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.5rem',
                                borderBottom: '1px solid #334155'
                            }}>
                                <input
                                    type="checkbox"
                                    checked={task.status === 'Completed'}
                                    onChange={() => handleTaskToggle(task)}
                                    style={{ width: '18px', height: '18px' }}
                                />
                                <span style={{
                                    textDecoration: task.status === 'Completed' ? 'line-through' : 'none',
                                    color: task.status === 'Completed' ? '#64748b' : '#f1f5f9',
                                    flex: 1
                                }}>
                                    {task.description}
                                </span>
                            </div>
                        ))}
                        {(!investigation.tasks || investigation.tasks.length === 0) && (
                            <p className="text-secondary" style={{ fontStyle: 'italic', color: '#64748b' }}>No tasks assigned.</p>
                        )}
                    </div>
                </div>

                {/* Notes Section */}
                <div className="card">
                    <h3><MessageSquare size={20} /> Case Notes</h3>
                    <form onSubmit={handleAddNote} className="flex gap-2 mb-4" style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Add a note..."
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                        />
                        <button type="submit" className="btn btn-secondary" style={{ padding: '0.5rem' }}>
                            <Plus size={20} />
                        </button>
                    </form>

                    <div className="notes-list" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                        {investigation.notes?.map((note, idx) => (
                            <div key={idx} className="note-item" style={{
                                background: 'rgba(255,255,255,0.03)',
                                padding: '1rem',
                                borderRadius: '6px',
                                marginBottom: '0.5rem'
                            }}>
                                <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.95rem' }}>{note.note || note.content}</p>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b' }}>
                                    <span>{note.officer || note.author}</span>
                                    <span>{new Date(note.timestamp || note.created_at).toLocaleString()}</span>
                                </div>
                            </div>
                        ))}
                        {(!investigation.notes || investigation.notes.length === 0) && (
                            <p className="text-secondary" style={{ fontStyle: 'italic', color: '#64748b' }}>No notes recorded.</p>
                        )}
                    </div>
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
                .info-row {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 1rem;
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
            `}</style>
        </div>
    );
};

export default InvestigationDetails;
