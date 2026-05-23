from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
import bcrypt
from datetime import datetime
import uuid

# Create Flask app
app = Flask(__name__)
app.config['SECRET_KEY'] = 'dev-secret-key-change-in-production'
app.config['JWT_SECRET_KEY'] = 'jwt-secret-key-change-in-production'

# Initialize extensions
CORS(app, origins=['http://localhost:3000', 'http://localhost:5173'])
jwt = JWTManager(app)

# In-memory database (for demo without MongoDB)
users_db = [
    {
        'id': 'default-admin-id',
        'email': 'admin@police.gov',
        'password_hash': bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8'),
        'full_name': 'Chief Admin',
        'badge_number': 'ADMIN-001',
        'role': 'admin',
        'department': 'Cyber Crime',
        'phone': '123-456-7890',
        'created_at': datetime.utcnow().isoformat(),
        'is_active': True
    }
]
cases_db = []
suspects_db = []
evidence_db = []
investigations_db = []
audit_logs_db = []

# Helper functions
def find_user_by_email(email):
    return next((u for u in users_db if u['email'] == email), None)

def find_user_by_badge(badge_number):
    return next((u for u in users_db if u['badge_number'] == badge_number), None)

def generate_case_id():
    year = datetime.utcnow().year
    count = len([c for c in cases_db if c['case_id'].startswith(f'FIR-{year}')])
    return f"FIR-{year}-{str(count + 1).zfill(6)}"

# Auth Routes
@app.route('/api/auth/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['email', 'password', 'full_name', 'badge_number', 'role', 'department']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Check if user already exists
        if find_user_by_email(data['email']):
            return jsonify({'error': 'Email already registered'}), 400
        
        if find_user_by_badge(data['badge_number']):
            return jsonify({'error': 'Badge number already registered'}), 400
        
        # Validate role
        if data['role'] not in ['admin', 'officer']:
            return jsonify({'error': 'Invalid role. Must be admin or officer'}), 400
        
        # Hash password
        password_hash = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt())
        
        # Create user
        user = {
            'id': str(uuid.uuid4()),
            'email': data['email'],
            'password_hash': password_hash.decode('utf-8'),
            'full_name': data['full_name'],
            'badge_number': data['badge_number'],
            'role': data['role'],
            'department': data['department'],
            'phone': data.get('phone'),
            'created_at': datetime.utcnow().isoformat(),
            'is_active': True
        }
        
        users_db.append(user)
        
        return jsonify({
            'message': 'User registered successfully',
            'user_id': user['id']
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Registration failed', 'message': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if 'email' not in data or 'password' not in data:
            return jsonify({'error': 'Email and password required'}), 400
        
        # Find user
        user = find_user_by_email(data['email'])
        
        if not user:
            return jsonify({'error': 'Invalid credentials'}), 401
        
        if not user.get('is_active', True):
            return jsonify({'error': 'Account is deactivated'}), 401
        
        # Verify password
        if not bcrypt.checkpw(data['password'].encode('utf-8'), user['password_hash'].encode('utf-8')):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        # Create access token
        access_token = create_access_token(identity=user['email'])
        
        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
            'user': {
                'id': user['id'],
                'email': user['email'],
                'full_name': user['full_name'],
                'badge_number': user['badge_number'],
                'role': user['role'],
                'department': user['department']
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Login failed', 'message': str(e)}), 500

@app.route('/api/auth/me', methods=['GET'])
@jwt_required()
def get_current_user():
    try:
        current_user_email = get_jwt_identity()
        user = find_user_by_email(current_user_email)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({
            'user': {
                'id': user['id'],
                'email': user['email'],
                'full_name': user['full_name'],
                'badge_number': user['badge_number'],
                'role': user['role'],
                'department': user['department'],
                'phone': user.get('phone'),
                'created_at': user['created_at']
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch user', 'message': str(e)}), 500

# Cases Routes
@app.route('/api/cases', methods=['GET'])
@jwt_required()
def get_cases():
    try:
        return jsonify({'cases': cases_db, 'count': len(cases_db)}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch cases', 'message': str(e)}), 500

@app.route('/api/cases', methods=['POST'])
@jwt_required()
def create_case():
    try:
        data = request.get_json()
        
        case_id = generate_case_id()
        
        case = {
            'id': str(uuid.uuid4()),
            'case_id': case_id,
            'title': data['title'],
            'description': data['description'],
            'crime_type': data['crime_type'],
            'location': data['location'],
            'victim_details': data['victim_details'],
            'witness_details': data.get('witness_details', []),
            'filed_by': data['filed_by'],
            'status': data.get('status', 'Open'),
            'priority': data.get('priority', 'Medium'),
            'assigned_officers': data.get('assigned_officers', []),
            'created_at': datetime.utcnow().isoformat(),
            'updated_at': datetime.utcnow().isoformat()
        }
        
        cases_db.append(case)
        
        return jsonify({
            'message': 'Case created successfully',
            'case_id': case_id,
            'id': case['id']
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to create case', 'message': str(e)}), 500

@app.route('/api/cases/stats', methods=['GET'])
@jwt_required()
def get_case_stats():
    try:
        total_cases = len(cases_db)
        open_cases = len([c for c in cases_db if c['status'] == 'Open'])
        under_investigation = len([c for c in cases_db if c['status'] == 'Under Investigation'])
        closed_cases = len([c for c in cases_db if c['status'] == 'Closed'])
        
        # Crime type distribution
        crime_types = {}
        for case in cases_db:
            crime_type = case['crime_type']
            crime_types[crime_type] = crime_types.get(crime_type, 0) + 1
        
        crime_type_distribution = [{'_id': k, 'count': v} for k, v in crime_types.items()]
        
        return jsonify({
            'total_cases': total_cases,
            'open_cases': open_cases,
            'under_investigation': under_investigation,
            'closed_cases': closed_cases,
            'crime_type_distribution': crime_type_distribution
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch stats', 'message': str(e)}), 500

def generate_suspect_id():
    count = len(suspects_db)
    return f"SUS-{str(count + 1).zfill(6)}"

# Suspects Routes
@app.route('/api/suspects', methods=['GET'])
@jwt_required()
def get_suspects():
    try:
        return jsonify({'suspects': suspects_db, 'count': len(suspects_db)}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch suspects', 'message': str(e)}), 500

@app.route('/api/suspects', methods=['POST'])
@jwt_required()
def create_suspect():
    try:
        data = request.get_json()
        
        suspect_id = generate_suspect_id()
        
        suspect = {
            'id': str(uuid.uuid4()),
            'suspect_id': suspect_id,
            'name': data['name'],
            'aliases': data.get('aliases', ''),
            'dob': data.get('dob'),
            'gender': data.get('gender'),
            'nationality': data.get('nationality'),
            'address': data.get('address'),
            'contact_info': data.get('contact_info'),
            'physical_description': data.get('physical_description', {}),
            'biometric_data': data.get('biometric_data'),
            'criminal_history': data.get('criminal_history', []),
            'associated_cases': data.get('associated_cases', []),
            'status': data.get('status', 'Wanted'),
            'created_at': datetime.utcnow().isoformat(),
            'updated_at': datetime.utcnow().isoformat()
        }
        
        suspects_db.append(suspect)
        
        return jsonify({
            'message': 'Suspect profile created successfully',
            'suspect_id': suspect_id,
            'id': suspect['id']
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to create suspect', 'message': str(e)}), 500

@app.route('/api/suspects/<suspect_id>', methods=['GET'])
@jwt_required()
def get_suspect(suspect_id):
    try:
        suspect = next((s for s in suspects_db if s['suspect_id'] == suspect_id), None)
        
        if not suspect:
            return jsonify({'error': 'Suspect not found'}), 404
            
        return jsonify({'suspect': suspect}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch suspect', 'message': str(e)}), 500

@app.route('/api/suspects/<suspect_id>', methods=['PUT'])
@jwt_required()
def update_suspect(suspect_id):
    try:
        data = request.get_json()
        suspect = next((s for s in suspects_db if s['suspect_id'] == suspect_id), None)
        
        if not suspect:
            return jsonify({'error': 'Suspect not found'}), 404
            
        # Update fields
        updatable_fields = ['name', 'aliases', 'dob', 'gender', 'nationality', 'address', 
                           'contact_info', 'physical_description', 'status']
        
        for field in updatable_fields:
            if field in data:
                suspect[field] = data[field]
                
        suspect['updated_at'] = datetime.utcnow().isoformat()
        

        return jsonify({'message': 'Suspect updated successfully', 'suspect': suspect}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update suspect', 'message': str(e)}), 500

def generate_evidence_id():
    count = len(evidence_db)
    return f"EVD-{str(count + 1).zfill(6)}"

# Evidence Routes
@app.route('/api/evidence', methods=['GET'])
@jwt_required()
def get_all_evidence():
    try:
        case_id = request.args.get('case_id')
        if case_id:
            filtered_evidence = [e for e in evidence_db if e.get('case_id') == case_id]
            return jsonify({'evidence': filtered_evidence, 'count': len(filtered_evidence)}), 200
        
        return jsonify({'evidence': evidence_db, 'count': len(evidence_db)}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch evidence', 'message': str(e)}), 500

@app.route('/api/evidence', methods=['POST'])
@jwt_required()
def create_evidence():
    try:
        data = request.get_json()
        
        # Validate required fields
        if 'case_id' not in data or 'name' not in data:
            return jsonify({'error': 'Case ID and Name are required'}), 400
            
        evidence_id = generate_evidence_id()
        
        evidence = {
            'id': str(uuid.uuid4()),
            'evidence_id': evidence_id,
            'case_id': data['case_id'],
            'name': data['name'],
            'type': data.get('type', 'Other'),
            'description': data.get('description', ''),
            'storage_location': data.get('storage_location', ''),
            'collected_by': data.get('collected_by', ''),
            'collected_at': data.get('collected_at', datetime.utcnow().isoformat()),
            'status': data.get('status', 'Collected'),
            'chain_of_custody': [],
            'file_url': data.get('file_url'),
            'created_at': datetime.utcnow().isoformat(),
            'updated_at': datetime.utcnow().isoformat()
        }
        
        # Add initial chain of custody entry if collected_by is provided
        if data.get('collected_by'):
            evidence['chain_of_custody'].append({
                'id': str(uuid.uuid4()),
                'action': 'Collection',
                'handled_by': data['collected_by'],
                'timestamp': evidence['collected_at'],
                'notes': 'Initial collection'
            })
        
        evidence_db.append(evidence)
        
        return jsonify({
            'message': 'Evidence recorded successfully',
            'evidence_id': evidence_id,
            'id': evidence['id']
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to create evidence', 'message': str(e)}), 500

@app.route('/api/evidence/<evidence_id>', methods=['GET'])
@jwt_required()
def get_evidence(evidence_id):
    try:
        evidence = next((e for e in evidence_db if e['evidence_id'] == evidence_id), None)
        
        if not evidence:
            # Try searching by UUID if not found by ID (frontend might send either)
            evidence = next((e for e in evidence_db if e['id'] == evidence_id), None)
            
        if not evidence:
            return jsonify({'error': 'Evidence not found'}), 404
            
        return jsonify({'evidence': evidence}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch evidence', 'message': str(e)}), 500

@app.route('/api/evidence/<evidence_id>', methods=['PUT'])
@jwt_required()
def update_evidence(evidence_id):
    try:
        data = request.get_json()
        evidence = next((e for e in evidence_db if e['evidence_id'] == evidence_id), None)
        
        if not evidence:
            evidence = next((e for e in evidence_db if e['id'] == evidence_id), None)
            
        if not evidence:
            return jsonify({'error': 'Evidence not found'}), 404
            
        # Update fields
        updatable_fields = ['name', 'type', 'description', 'storage_location', 'status', 'file_url']
        
        for field in updatable_fields:
            if field in data:
                evidence[field] = data[field]
                
        evidence['updated_at'] = datetime.utcnow().isoformat()
        
        return jsonify({'message': 'Evidence updated successfully', 'evidence': evidence}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update evidence', 'message': str(e)}), 500

@app.route('/api/evidence/<evidence_id>', methods=['DELETE'])
@jwt_required()
def delete_evidence(evidence_id):
    try:
        global evidence_db
        evidence = next((e for e in evidence_db if e['evidence_id'] == evidence_id), None)
        
        if not evidence:
            evidence = next((e for e in evidence_db if e['id'] == evidence_id), None)

        if not evidence:
            return jsonify({'error': 'Evidence not found'}), 404
            
        evidence_db = [e for e in evidence_db if e['id'] != evidence['id']]
        
        return jsonify({'message': 'Evidence deleted successfully'}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to delete evidence', 'message': str(e)}), 500

@app.route('/api/evidence/<evidence_id>/chain-of-custody', methods=['POST'])
@jwt_required()
def add_chain_of_custody(evidence_id):
    try:
        data = request.get_json()
        evidence = next((e for e in evidence_db if e['evidence_id'] == evidence_id), None)
        
        if not evidence:
            evidence = next((e for e in evidence_db if e['id'] == evidence_id), None)
            
        if not evidence:
            return jsonify({'error': 'Evidence not found'}), 404
            
        if 'action' not in data or 'handled_by' not in data:
            return jsonify({'error': 'Action and Handler are required'}), 400
            
        entry = {
            'id': str(uuid.uuid4()),
            'action': data['action'],
            'handled_by': data['handled_by'],
            'timestamp': datetime.utcnow().isoformat(),
            'notes': data.get('notes', '')
        }
        
        if 'chain_of_custody' not in evidence:
            evidence['chain_of_custody'] = []
            
        evidence['chain_of_custody'].append(entry)
        evidence['updated_at'] = datetime.utcnow().isoformat()
        

        return jsonify({'message': 'Chain of custody updated', 'entry': entry}), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to add chain of custody', 'message': str(e)}), 500

def generate_investigation_id():
    count = len(investigations_db)
    return f"INV-{str(count + 1).zfill(6)}"

# Investigations Routes
@app.route('/api/investigations', methods=['GET'])
@jwt_required()
def get_all_investigations():
    try:
        case_id = request.args.get('case_id')
        if case_id:
            filtered = [i for i in investigations_db if i.get('case_id') == case_id]
            return jsonify({'investigations': filtered, 'count': len(filtered)}), 200
        
        return jsonify({'investigations': investigations_db, 'count': len(investigations_db)}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch investigations', 'message': str(e)}), 500

@app.route('/api/investigations', methods=['POST'])
@jwt_required()
def create_investigation():
    try:
        data = request.get_json()
        
        if 'case_id' not in data or 'lead_officer' not in data:
            return jsonify({'error': 'Case ID and Lead Officer are required'}), 400
            
        inv_id = generate_investigation_id()
        
        investigation = {
            'id': str(uuid.uuid4()),
            'investigation_id': inv_id,
            'case_id': data['case_id'],
            'title': data.get('title', f'Investigation for {data["case_id"]}'),
            'lead_officer': data['lead_officer'],
            'start_date': data.get('start_date', datetime.utcnow().isoformat()),
            'status': data.get('status', 'Active'),
            'notes': [],
            'tasks': [],
            'created_at': datetime.utcnow().isoformat(),
            'updated_at': datetime.utcnow().isoformat()
        }
        
        investigations_db.append(investigation)
        
        return jsonify({
            'message': 'Investigation started successfully',
            'investigation_id': inv_id,
            'id': investigation['id']
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to create investigation', 'message': str(e)}), 500

@app.route('/api/investigations/<inv_id>', methods=['GET'])
@jwt_required()
def get_investigation(inv_id):
    try:
        inv = next((i for i in investigations_db if i['investigation_id'] == inv_id), None)
        
        if not inv:
            inv = next((i for i in investigations_db if i['id'] == inv_id), None)
            
        if not inv:
            return jsonify({'error': 'Investigation not found'}), 404
            
        return jsonify({'investigation': inv}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch investigation', 'message': str(e)}), 500

@app.route('/api/investigations/<inv_id>', methods=['PUT'])
@jwt_required()
def update_investigation(inv_id):
    try:
        data = request.get_json()
        inv = next((i for i in investigations_db if i['investigation_id'] == inv_id), None)
        
        if not inv:
            inv = next((i for i in investigations_db if i['id'] == inv_id), None)
            
        if not inv:
            return jsonify({'error': 'Investigation not found'}), 404
            
        fields = ['title', 'lead_officer', 'status', 'end_date']
        for field in fields:
            if field in data:
                inv[field] = data[field]
                
        inv['updated_at'] = datetime.utcnow().isoformat()
        
        return jsonify({'message': 'Investigation updated', 'investigation': inv}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update investigation', 'message': str(e)}), 500

@app.route('/api/investigations/<inv_id>/notes', methods=['POST'])
@jwt_required()
def add_investigation_note(inv_id):
    try:
        data = request.get_json()
        inv = next((i for i in investigations_db if i['investigation_id'] == inv_id), None)
        
        if not inv:
             inv = next((i for i in investigations_db if i['id'] == inv_id), None)
            
        if not inv:
            return jsonify({'error': 'Investigation not found'}), 404
            
        if 'content' not in data or 'author' not in data:
            return jsonify({'error': 'Content and Author are required'}), 400
            
        note = {
            'id': str(uuid.uuid4()),
            'content': data['content'],
            'author': data['author'],
            'timestamp': datetime.utcnow().isoformat()
        }
        
        if 'notes' not in inv:
            inv['notes'] = []
            
        inv['notes'].append(note)
        inv['updated_at'] = datetime.utcnow().isoformat()
        
        return jsonify({'message': 'Note added', 'note': note}), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to add note', 'message': str(e)}), 500

# Analytics Routes
@app.route('/api/analytics/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard_analytics():
    try:
        # Status distribution
        status_counts = {}
        for c in cases_db:
            s = c.get('status', 'Open')
            status_counts[s] = status_counts.get(s, 0) + 1
        cases_by_status = [{'_id': k, 'count': v} for k, v in status_counts.items()]

        # Priority distribution
        priority_counts = {}
        for c in cases_db:
            p = c.get('priority', 'Medium')
            priority_counts[p] = priority_counts.get(p, 0) + 1
        cases_by_priority = [{'_id': k, 'count': v} for k, v in priority_counts.items()]

        # Crime type distribution
        type_counts = {}
        for c in cases_db:
            t = c.get('crime_type', 'Other')
            type_counts[t] = type_counts.get(t, 0) + 1
        crime_types = [{'_id': k, 'count': v} for k, v in type_counts.items()]

        # Trend (by date)
        trend_counts = {}
        for c in cases_db:
            d = c.get('created_at', '')[:10]  # YYYY-MM-DD
            if d:
                trend_counts[d] = trend_counts.get(d, 0) + 1
        cases_trend = sorted([{'_id': k, 'count': v} for k, v in trend_counts.items()], key=lambda x: x['_id'])

        # Location distribution
        loc_counts = {}
        for c in cases_db:
            city = c.get('location', {}).get('city', 'Unknown')
            loc_counts[city] = loc_counts.get(city, 0) + 1
        cases_by_location = [{'_id': k, 'count': v} for k, v in loc_counts.items()]

        return jsonify({
            'total_cases': len(cases_db),
            'total_suspects': len(suspects_db),
            'total_evidence': len(evidence_db),
            'cases_by_status': cases_by_status,
            'cases_by_priority': cases_by_priority,
            'crime_type_distribution': crime_types,
            'cases_trend': cases_trend,
            'cases_by_location': cases_by_location
        }), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch analytics', 'message': str(e)}), 500

@app.route('/api/analytics/heatmap', methods=['GET'])
@jwt_required()
def get_crime_heatmap():
    try:
        heatmap_data = []
        for c in cases_db:
            coords = c.get('location', {}).get('coordinates', {})
            if coords.get('lat') and coords.get('lon'):
                heatmap_data.append({
                    'lat': coords['lat'],
                    'lon': coords['lon'],
                    'crime_type': c.get('crime_type'),
                    'date': c.get('created_at')
                })
        return jsonify({'heatmap_data': heatmap_data, 'count': len(heatmap_data)}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to fetch heatmap data', 'message': str(e)}), 500

# Health check
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'message': 'Crime Record Manager API is running (Mock Mode - No MongoDB)',
        'users_count': len(users_db),
        'cases_count': len(cases_db)
    }), 200

# File upload route
@app.route('/api/upload', methods=['POST'])
@jwt_required()
def upload_file():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Mock file upload
        unique_filename = f"{uuid.uuid4()}_{file.filename}"
        file_url = f"/uploads/{unique_filename}"
        
        return jsonify({
            'message': 'File uploaded successfully (mock)',
            'file_url': file_url,
            'filename': unique_filename
        }), 201
    
    except Exception as e:
        return jsonify({'error': 'File upload failed', 'message': str(e)}), 500

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Resource not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    print("=" * 60)
    print("Crime Record Manager - Mock Mode")
    print("=" * 60)
    print("Running WITHOUT MongoDB (In-Memory Database)")
    print("Perfect for testing and demonstration")
    print("=" * 60)
    print("Backend API: http://localhost:5000")
    print("Frontend UI: http://localhost:3000")
    print("=" * 60)
    print("Note: Data will be lost when server restarts")
    print("=" * 60)
    app.run(host='0.0.0.0', port=5000, debug=True)
