from flask import Blueprint, request, jsonify
from database import cases_collection, get_elasticsearch
from models import Case
from utils import token_required, log_audit, generate_case_id
from datetime import datetime
from bson import ObjectId

cases_bp = Blueprint('cases', __name__)

@cases_bp.route('/cases', methods=['POST'])
@token_required
def create_case():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['title', 'description', 'crime_type', 'location', 'victim_details', 'filed_by']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Generate unique case ID
        case_id = generate_case_id()
        
        # Create case
        case = Case(
            case_id=case_id,
            title=data['title'],
            description=data['description'],
            crime_type=data['crime_type'],
            location=data['location'],
            victim_details=data['victim_details'],
            witness_details=data.get('witness_details', []),
            filed_by=data['filed_by'],
            status=data.get('status', 'Open')
        )
        
        if 'priority' in data:
            case.priority = data['priority']
        
        if 'assigned_officers' in data:
            case.assigned_officers = data['assigned_officers']
        
        result = cases_collection.insert_one(case.to_dict())
        
        # Index in Elasticsearch
        es = get_elasticsearch()
        if es:
            try:
                es.index(index='cases', id=str(result.inserted_id), document={
                    'case_id': case.case_id,
                    'title': case.title,
                    'description': case.description,
                    'crime_type': case.crime_type,
                    'location': case.location.get('coordinates') if case.location else None,
                    'status': case.status,
                    'created_at': case.created_at.isoformat()
                })
            except Exception as e:
                print(f"Elasticsearch indexing failed: {e}")
        
        # Log audit
        log_audit('CREATE', 'case', case_id, f"Created case: {case.title}")
        
        return jsonify({
            'message': 'Case created successfully',
            'case_id': case_id,
            'id': str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to create case', 'message': str(e)}), 500

@cases_bp.route('/cases', methods=['GET'])
@token_required
def get_cases():
    try:
        # Query parameters for filtering
        status = request.args.get('status')
        crime_type = request.args.get('crime_type')
        priority = request.args.get('priority')
        search = request.args.get('search')
        
        query = {}
        if status:
            query['status'] = status
        if crime_type:
            query['crime_type'] = crime_type
        if priority:
            query['priority'] = priority
        if search:
            query['$or'] = [
                {'case_id': {'$regex': search, '$options': 'i'}},
                {'title': {'$regex': search, '$options': 'i'}},
                {'description': {'$regex': search, '$options': 'i'}}
            ]
        
        cases = list(cases_collection.find(query).sort('created_at', -1))
        
        cases_list = []
        for case in cases:
            case['_id'] = str(case['_id'])
            case['created_at'] = case['created_at'].isoformat() if hasattr(case['created_at'], 'isoformat') else case['created_at']
            case['updated_at'] = case['updated_at'].isoformat() if hasattr(case['updated_at'], 'isoformat') else case['updated_at']
            cases_list.append(case)
        
        return jsonify({'cases': cases_list, 'count': len(cases_list)}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch cases', 'message': str(e)}), 500

@cases_bp.route('/cases/<case_id>', methods=['GET'])
@token_required
def get_case(case_id):
    try:
        case = cases_collection.find_one({'case_id': case_id})
        
        if not case:
            return jsonify({'error': 'Case not found'}), 404
        
        case['_id'] = str(case['_id'])
        case['created_at'] = case['created_at'].isoformat() if hasattr(case['created_at'], 'isoformat') else case['created_at']
        case['updated_at'] = case['updated_at'].isoformat() if hasattr(case['updated_at'], 'isoformat') else case['updated_at']
        
        # Log audit
        log_audit('READ', 'case', case_id, f"Viewed case: {case['title']}")
        
        return jsonify({'case': case}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch case', 'message': str(e)}), 500

@cases_bp.route('/cases/<case_id>', methods=['PUT'])
@token_required
def update_case(case_id):
    try:
        data = request.get_json()
        
        case = cases_collection.find_one({'case_id': case_id})
        if not case:
            return jsonify({'error': 'Case not found'}), 404
        
        # Update fields
        update_data = {}
        allowed_fields = ['title', 'description', 'status', 'priority', 'assigned_officers', 
                         'location', 'victim_details', 'witness_details']
        
        for field in allowed_fields:
            if field in data:
                update_data[field] = data[field]
        
        update_data['updated_at'] = datetime.utcnow()
        
        cases_collection.update_one(
            {'case_id': case_id},
            {'$set': update_data}
        )
        
        # Update Elasticsearch
        es = get_elasticsearch()
        if es:
            try:
                es.update(index='cases', id=str(case['_id']), doc=update_data)
            except Exception as e:
                print(f"Elasticsearch update failed: {e}")
        
        # Log audit
        log_audit('UPDATE', 'case', case_id, f"Updated case: {case['title']}")
        
        return jsonify({'message': 'Case updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update case', 'message': str(e)}), 500

@cases_bp.route('/cases/<case_id>', methods=['DELETE'])
@token_required
def delete_case(case_id):
    try:
        case = cases_collection.find_one({'case_id': case_id})
        if not case:
            return jsonify({'error': 'Case not found'}), 404
        
        cases_collection.delete_one({'case_id': case_id})
        
        # Delete from Elasticsearch
        es = get_elasticsearch()
        if es:
            try:
                es.delete(index='cases', id=str(case['_id']))
            except Exception as e:
                print(f"Elasticsearch deletion failed: {e}")
        
        # Log audit
        log_audit('DELETE', 'case', case_id, f"Deleted case: {case['title']}")
        
        return jsonify({'message': 'Case deleted successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to delete case', 'message': str(e)}), 500

@cases_bp.route('/cases/stats', methods=['GET'])
@token_required
def get_case_stats():
    try:
        total_cases = cases_collection.count_documents({})
        open_cases = cases_collection.count_documents({'status': 'Open'})
        under_investigation = cases_collection.count_documents({'status': 'Under Investigation'})
        closed_cases = cases_collection.count_documents({'status': 'Closed'})
        
        # Crime type distribution
        pipeline = [
            {'$group': {'_id': '$crime_type', 'count': {'$sum': 1}}},
            {'$sort': {'count': -1}}
        ]
        crime_types = list(cases_collection.aggregate(pipeline))
        
        return jsonify({
            'total_cases': total_cases,
            'open_cases': open_cases,
            'under_investigation': under_investigation,
            'closed_cases': closed_cases,
            'crime_type_distribution': crime_types
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch stats', 'message': str(e)}), 500
