import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Mail, Lock, User, Phone, Hash, Building } from 'lucide-react';
import './Auth.css';

const Register = () => {
    const navigate = useNavigate();
    const { register } = useAuth();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        full_name: '',
        badge_number: '',
        role: 'officer',
        department: '',
        phone: '',
    });
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        setLoading(true);

        const { confirmPassword, ...registerData } = formData;
        const result = await register(registerData);

        setLoading(false);

        if (result.success) {
            navigate('/login');
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-background">
                <div className="auth-overlay"></div>
            </div>

            <div className="auth-content">
                <div className="auth-card register-card fade-in">
                    <div className="auth-header">
                        <div className="auth-logo">
                            <Shield size={48} className="logo-icon" />
                        </div>
                        <h1 className="auth-title">Officer Registration</h1>
                        <p className="auth-subtitle">Create Your Account</p>
                    </div>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">
                                    <User size={16} />
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    name="full_name"
                                    className="form-input"
                                    placeholder="John Doe"
                                    value={formData.full_name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">
                                    <Hash size={16} />
                                    Badge Number
                                </label>
                                <input
                                    type="text"
                                    name="badge_number"
                                    className="form-input"
                                    placeholder="BADGE-12345"
                                    value={formData.badge_number}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">
                                <Mail size={16} />
                                Email Address
                            </label>
                            <input
                                type="email"
                                name="email"
                                className="form-input"
                                placeholder="officer@police.gov"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">
                                    <Building size={16} />
                                    Department
                                </label>
                                <select
                                    name="department"
                                    className="form-select"
                                    value={formData.department}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Department</option>
                                    <option value="Criminal Investigation">Criminal Investigation</option>
                                    <option value="Cyber Crime">Cyber Crime</option>
                                    <option value="Narcotics">Narcotics</option>
                                    <option value="Homicide">Homicide</option>
                                    <option value="Forensics">Forensics</option>
                                    <option value="Traffic">Traffic</option>
                                    <option value="Special Operations">Special Operations</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label">
                                    <Phone size={16} />
                                    Phone Number
                                </label>
                                <input
                                    type="tel"
                                    name="phone"
                                    className="form-input"
                                    placeholder="+1 234 567 8900"
                                    value={formData.phone}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Role</label>
                            <select
                                name="role"
                                className="form-select"
                                value={formData.role}
                                onChange={handleChange}
                                required
                            >
                                <option value="officer">Officer</option>
                                <option value="admin">Administrator</option>
                            </select>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">
                                    <Lock size={16} />
                                    Password
                                </label>
                                <input
                                    type="password"
                                    name="password"
                                    className="form-input"
                                    placeholder="Create password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    minLength={6}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">
                                    <Lock size={16} />
                                    Confirm Password
                                </label>
                                <input
                                    type="password"
                                    name="confirmPassword"
                                    className="form-input"
                                    placeholder="Confirm password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    required
                                    minLength={6}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary btn-block"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <div className="spinner-small"></div>
                                    Creating Account...
                                </>
                            ) : (
                                'Create Account'
                            )}
                        </button>
                    </form>

                    <div className="auth-footer">
                        <p>Already have an account? <Link to="/login">Sign in here</Link></p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
