import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth APIs
export const authAPI = {
    login: (credentials) => api.post('/auth/login', credentials),
    register: (userData) => api.post('/auth/register', userData),
    getCurrentUser: () => api.get('/auth/me'),
    getAllUsers: () => api.get('/auth/users'),
};

// Cases APIs
export const casesAPI = {
    getAllCases: (params) => api.get('/cases', { params }),
    getCaseById: (caseId) => api.get(`/cases/${caseId}`),
    createCase: (caseData) => api.post('/cases', caseData),
    updateCase: (caseId, caseData) => api.put(`/cases/${caseId}`, caseData),
    deleteCase: (caseId) => api.delete(`/cases/${caseId}`),
    getCaseStats: () => api.get('/cases/stats'),
};

// Suspects APIs
export const suspectsAPI = {
    getAllSuspects: (params) => api.get('/suspects', { params }),
    getSuspectById: (suspectId) => api.get(`/suspects/${suspectId}`),
    createSuspect: (suspectData) => api.post('/suspects', suspectData),
    updateSuspect: (suspectId, suspectData) => api.put(`/suspects/${suspectId}`, suspectData),
    deleteSuspect: (suspectId) => api.delete(`/suspects/${suspectId}`),
};

// Evidence APIs
export const evidenceAPI = {
    getAllEvidence: (params) => api.get('/evidence', { params }),
    getEvidenceById: (evidenceId) => api.get(`/evidence/${evidenceId}`),
    createEvidence: (evidenceData) => api.post('/evidence', evidenceData),
    updateEvidence: (evidenceId, evidenceData) => api.put(`/evidence/${evidenceId}`, evidenceData),
    deleteEvidence: (evidenceId) => api.delete(`/evidence/${evidenceId}`),
    addChainOfCustody: (evidenceId, custodyData) =>
        api.post(`/evidence/${evidenceId}/chain-of-custody`, custodyData),
};

// Investigations APIs
export const investigationsAPI = {
    getAllInvestigations: (params) => api.get('/investigations', { params }),
    getInvestigationById: (investigationId) => api.get(`/investigations/${investigationId}`),
    createInvestigation: (investigationData) => api.post('/investigations', investigationData),
    updateInvestigation: (investigationId, investigationData) =>
        api.put(`/investigations/${investigationId}`, investigationData),
    addTask: (investigationId, taskData) =>
        api.post(`/investigations/${investigationId}/tasks`, taskData),
    updateTask: (investigationId, taskId, taskData) =>
        api.put(`/investigations/${investigationId}/tasks/${taskId}`, taskData),
    addNote: (investigationId, noteData) =>
        api.post(`/investigations/${investigationId}/notes`, noteData),
};

// Analytics APIs
export const analyticsAPI = {
    getDashboardAnalytics: (params) => api.get('/analytics/dashboard', { params }),
    getCrimeHeatmap: () => api.get('/analytics/heatmap'),
    getPredictions: () => api.get('/analytics/predictions'),
    getOfficerPerformance: () => api.get('/analytics/officer-performance'),
    getAuditLogs: (params) => api.get('/analytics/audit-logs', { params }),
};

// Reports APIs
export const reportsAPI = {
    downloadCasePDF: (caseId) => {
        const token = localStorage.getItem('token');
        // Direct download link with auth token in URL is tricky, so we use fetch/blob or axios
        return api.get(`/reports/case/${caseId}/pdf`, {
            responseType: 'blob'
        });
    },
    exportExcel: () => api.get('/reports/export/excel', { responseType: 'blob' }),
};

// File Upload API
export const uploadFile = async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(`${API_BASE_URL.replace('/api', '')}/api/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
    });

    return response.data;
};

export default api;
