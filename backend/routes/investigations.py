from flask import Blueprint, request, jsonify
from database import investigations_collection
from models import Investigation
from utils import token_required, log_audit, generate_investigation_id
from datetime import datetime
import uuid

investigations_bp = Blueprint('investigations', __name__)

@investigations_bp.route('/investigations', methods=['POST'])
@token_required
def create_investigation():
    try:
        data = request.get_json()
        
        # Validate required fields
        # Validate required fields
        required_fields = ['case_id', 'title']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Handle lead_officer or assigned_officers
        assigned_officers = data.get('assigned_officers', [])
        if 'lead_officer' in data and data['lead_officer']:
             if data['lead_officer'] not in assigned_officers:
                 assigned_officers.append(data['lead_officer'])
                 
        if not assigned_officers:
             return jsonify({'error': 'At least one officer (lead or assigned) is required'}), 400

        # Generate unique investigation ID
        investigation_id = generate_investigation_id()
        
        # Create investigation
        investigation = Investigation(
            investigation_id=investigation_id,
            title=data['title'],
            case_id=data['case_id'],
            lead_officer=data.get('lead_officer'),
            assigned_officers=assigned_officers,
            tasks=data.get('tasks', []),
            status=data.get('status', 'Active'),
            priority=data.get('priority', 'Medium')
        )
        
        result = investigations_collection.insert_one(investigation.to_dict())
        
        # Log audit
        log_audit('CREATE', 'investigation', investigation_id, 
                 f"Created investigation for case: {data['case_id']}")
        
        return jsonify({
            'message': 'Investigation created successfully',
            'investigation_id': investigation_id,
            'id': str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to create investigation', 'message': str(e)}), 500

@investigations_bp.route('/investigations', methods=['GET'])
@token_required
def get_investigations():
    try:
        case_id = request.args.get('case_id')
        status = request.args.get('status')
        officer = request.args.get('officer')
        
        query = {}
        if case_id:
            query['case_id'] = case_id
        if status:
            query['status'] = status
        if officer:
            query['assigned_officers'] = officer
        
        investigations = list(investigations_collection.find(query).sort('created_at', -1))
        
        result = []
        for investigation in investigations:
            investigation['_id'] = str(investigation['_id'])
            investigation['created_at'] = investigation['created_at'].isoformat() if hasattr(investigation['created_at'], 'isoformat') else investigation['created_at']
            investigation['updated_at'] = investigation['updated_at'].isoformat() if hasattr(investigation['updated_at'], 'isoformat') else investigation['updated_at']
            
            # Convert note timestamps
            for note in investigation.get('notes', []):
                if 'timestamp' in note:
                    note['timestamp'] = note['timestamp'].isoformat() if hasattr(note['timestamp'], 'isoformat') else note['timestamp']
            
            result.append(investigation)
        
        return jsonify({'investigations': result, 'count': len(result)}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch investigations', 'message': str(e)}), 500

@investigations_bp.route('/investigations/<investigation_id>', methods=['GET'])
@token_required
def get_investigation(investigation_id):
    try:
        investigation = investigations_collection.find_one({'investigation_id': investigation_id})
        
        if not investigation:
            return jsonify({'error': 'Investigation not found'}), 404
        
        investigation['_id'] = str(investigation['_id'])
        investigation['created_at'] = investigation['created_at'].isoformat() if hasattr(investigation['created_at'], 'isoformat') else investigation['created_at']
        investigation['updated_at'] = investigation['updated_at'].isoformat() if hasattr(investigation['updated_at'], 'isoformat') else investigation['updated_at']
        
        # Convert note timestamps
        for note in investigation.get('notes', []):
            if 'timestamp' in note:
                note['timestamp'] = note['timestamp'].isoformat() if hasattr(note['timestamp'], 'isoformat') else note['timestamp']
        
        # Log audit
        log_audit('READ', 'investigation', investigation_id, f"Viewed investigation: {investigation_id}")
        
        return jsonify({'investigation': investigation}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch investigation', 'message': str(e)}), 500

@investigations_bp.route('/investigations/<investigation_id>/tasks', methods=['POST'])
@token_required
def add_task(investigation_id):
    try:
        data = request.get_json()
        
        required_fields = ['description', 'assigned_to']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        investigation = investigations_collection.find_one({'investigation_id': investigation_id})
        if not investigation:
            return jsonify({'error': 'Investigation not found'}), 404
        
        # Create task
        task = {
            'task_id': str(uuid.uuid4()),
            'description': data['description'],
            'assigned_to': data['assigned_to'],
            'status': data.get('status', 'Pending'),
            'due_date': data.get('due_date'),
            'created_at': datetime.utcnow()
        }
        
        investigations_collection.update_one(
            {'investigation_id': investigation_id},
            {
                '$push': {'tasks': task},
                '$set': {'updated_at': datetime.utcnow()}
            }
        )
        
        # Log audit
        log_audit('UPDATE', 'investigation', investigation_id, 
                 f"Added task: {data['description']}")
        
        return jsonify({'message': 'Task added successfully', 'task_id': task['task_id']}), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to add task', 'message': str(e)}), 500

@investigations_bp.route('/investigations/<investigation_id>/tasks/<task_id>', methods=['PUT'])
@token_required
def update_task(investigation_id, task_id):
    try:
        data = request.get_json()
        
        investigation = investigations_collection.find_one({'investigation_id': investigation_id})
        if not investigation:
            return jsonify({'error': 'Investigation not found'}), 404
        
        # Find and update task
        tasks = investigation.get('tasks', [])
        task_found = False
        
        for task in tasks:
            if task['task_id'] == task_id:
                if 'status' in data:
                    task['status'] = data['status']
                if 'description' in data:
                    task['description'] = data['description']
                if 'due_date' in data:
                    task['due_date'] = data['due_date']
                task_found = True
                break
        
        if not task_found:
            return jsonify({'error': 'Task not found'}), 404
        
        investigations_collection.update_one(
            {'investigation_id': investigation_id},
            {
                '$set': {
                    'tasks': tasks,
                    'updated_at': datetime.utcnow()
                }
            }
        )
        
        # Log audit
        log_audit('UPDATE', 'investigation', investigation_id, f"Updated task: {task_id}")
        
        return jsonify({'message': 'Task updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update task', 'message': str(e)}), 500

@investigations_bp.route('/investigations/<investigation_id>/notes', methods=['POST'])
@token_required
def add_note(investigation_id):
    try:
        data = request.get_json()
        
        if 'officer' not in data or 'note' not in data:
            return jsonify({'error': 'Officer and note required'}), 400
        
        investigation = investigations_collection.find_one({'investigation_id': investigation_id})
        if not investigation:
            return jsonify({'error': 'Investigation not found'}), 404
        
        # Create note
        note = {
            'officer': data['officer'],
            'note': data['note'],
            'timestamp': datetime.utcnow()
        }
        
        investigations_collection.update_one(
            {'investigation_id': investigation_id},
            {
                '$push': {'notes': note},
                '$set': {'updated_at': datetime.utcnow()}
            }
        )
        
        # Log audit
        log_audit('UPDATE', 'investigation', investigation_id, 
                 f"Added note by {data['officer']}")
        
        return jsonify({'message': 'Note added successfully'}), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to add note', 'message': str(e)}), 500

@investigations_bp.route('/investigations/<investigation_id>', methods=['PUT'])
@token_required
def update_investigation(investigation_id):
    try:
        data = request.get_json()
        
        investigation = investigations_collection.find_one({'investigation_id': investigation_id})
        if not investigation:
            return jsonify({'error': 'Investigation not found'}), 404
        
        # Update fields
        update_data = {}
        allowed_fields = ['status', 'assigned_officers', 'title', 'priority']
        
        for field in allowed_fields:
            if field in data:
                update_data[field] = data[field]
        
        update_data['updated_at'] = datetime.utcnow()
        
        investigations_collection.update_one(
            {'investigation_id': investigation_id},
            {'$set': update_data}
        )
        
        # Log audit
        log_audit('UPDATE', 'investigation', investigation_id, f"Updated investigation: {investigation_id}")
        
        return jsonify({'message': 'Investigation updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update investigation', 'message': str(e)}), 500
