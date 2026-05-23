from functools import wraps
from flask import request, jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from database import users_collection, audit_logs_collection
from models import AuditLog
from datetime import datetime

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            verify_jwt_in_request()
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({'error': 'Invalid or missing token', 'message': str(e)}), 401
    return decorated

def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            verify_jwt_in_request()
            current_user_email = get_jwt_identity()
            user = users_collection.find_one({'email': current_user_email})
            
            if not user or user.get('role') != 'admin':
                return jsonify({'error': 'Admin access required'}), 403
            
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({'error': 'Authorization failed', 'message': str(e)}), 401
    return decorated

def log_audit(action, resource_type, resource_id, details):
    """Log user actions for audit trail"""
    try:
        current_user_email = get_jwt_identity()
        user = users_collection.find_one({'email': current_user_email})
        
        audit_log = AuditLog(
            user_id=str(user['_id']),
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details=details
        )
        
        audit_log.ip_address = request.remote_addr
        audit_logs_collection.insert_one(audit_log.to_dict())
    except Exception as e:
        print(f"Audit logging failed: {e}")

def allowed_file(filename, allowed_extensions):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in allowed_extensions

def generate_case_id():
    """Generate unique case ID in format: FIR-YYYY-XXXXXX"""
    year = datetime.utcnow().year
    from database import cases_collection
    
    # Count cases this year
    count = cases_collection.count_documents({
        'case_id': {'$regex': f'^FIR-{year}-'}
    })
    
    return f"FIR-{year}-{str(count + 1).zfill(6)}"

def generate_suspect_id():
    """Generate unique suspect ID in format: SUS-XXXXXX"""
    from database import suspects_collection
    count = suspects_collection.count_documents({})
    return f"SUS-{str(count + 1).zfill(6)}"

def generate_evidence_id():
    """Generate unique evidence ID in format: EVD-XXXXXX"""
    from database import evidence_collection
    count = evidence_collection.count_documents({})
    return f"EVD-{str(count + 1).zfill(6)}"

def generate_investigation_id():
    """Generate unique investigation ID in format: INV-XXXXXX"""
    from database import investigations_collection
    count = investigations_collection.count_documents({})
    return f"INV-{str(count + 1).zfill(6)}"
