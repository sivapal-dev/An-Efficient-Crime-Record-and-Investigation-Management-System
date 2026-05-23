from flask import Blueprint, request, jsonify
from database import suspects_collection, get_elasticsearch
from models import Suspect
from utils import token_required, log_audit, generate_suspect_id
from datetime import datetime

suspects_bp = Blueprint('suspects', __name__)

@suspects_bp.route('/suspects', methods=['POST'])
@token_required
def create_suspect():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'age', 'gender', 'physical_description']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Generate unique suspect ID
        suspect_id = generate_suspect_id()
        
        # Create suspect
        suspect = Suspect(
            suspect_id=suspect_id,
            name=data['name'],
            aliases=data.get('aliases', []),
            age=data['age'],
            gender=data['gender'],
            physical_description=data['physical_description'],
            address=data.get('address', ''),
            criminal_history=data.get('criminal_history', []),
            case_ids=data.get('case_ids', [])
        )
        
        if 'photo_url' in data:
            suspect.photo_url = data['photo_url']
        
        if 'fingerprint_data' in data:
            suspect.fingerprint_data = data['fingerprint_data']
        
        result = suspects_collection.insert_one(suspect.to_dict())
        
        # Index in Elasticsearch
        es = get_elasticsearch()
        if es:
            try:
                es.index(index='suspects', id=str(result.inserted_id), document={
                    'suspect_id': suspect.suspect_id,
                    'name': suspect.name,
                    'aliases': suspect.aliases,
                    'criminal_history': suspect.criminal_history,
                    'description': suspect.physical_description
                })
            except Exception as e:
                print(f"Elasticsearch indexing failed: {e}")
        
        # Log audit
        log_audit('CREATE', 'suspect', suspect_id, f"Created suspect: {suspect.name}")
        
        return jsonify({
            'message': 'Suspect created successfully',
            'suspect_id': suspect_id,
            'id': str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to create suspect', 'message': str(e)}), 500

@suspects_bp.route('/suspects', methods=['GET'])
@token_required
def get_suspects():
    try:
        search = request.args.get('search')
        case_id = request.args.get('case_id')
        
        query = {}
        if search:
            query['$or'] = [
                {'suspect_id': {'$regex': search, '$options': 'i'}},
                {'name': {'$regex': search, '$options': 'i'}},
                {'aliases': {'$regex': search, '$options': 'i'}}
            ]
        if case_id:
            query['case_ids'] = case_id
        
        suspects = list(suspects_collection.find(query).sort('created_at', -1))
        
        suspects_list = []
        for suspect in suspects:
            suspect['_id'] = str(suspect['_id'])
            suspect['created_at'] = suspect['created_at'].isoformat() if hasattr(suspect['created_at'], 'isoformat') else suspect['created_at']
            suspect['updated_at'] = suspect['updated_at'].isoformat() if hasattr(suspect['updated_at'], 'isoformat') else suspect['updated_at']
            suspects_list.append(suspect)
        
        return jsonify({'suspects': suspects_list, 'count': len(suspects_list)}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch suspects', 'message': str(e)}), 500

@suspects_bp.route('/suspects/<suspect_id>', methods=['GET'])
@token_required
def get_suspect(suspect_id):
    try:
        suspect = suspects_collection.find_one({'suspect_id': suspect_id})
        
        if not suspect:
            return jsonify({'error': 'Suspect not found'}), 404
        
        suspect['_id'] = str(suspect['_id'])
        suspect['created_at'] = suspect['created_at'].isoformat() if hasattr(suspect['created_at'], 'isoformat') else suspect['created_at']
        suspect['updated_at'] = suspect['updated_at'].isoformat() if hasattr(suspect['updated_at'], 'isoformat') else suspect['updated_at']
        
        # Log audit
        log_audit('READ', 'suspect', suspect_id, f"Viewed suspect: {suspect['name']}")
        
        return jsonify({'suspect': suspect}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch suspect', 'message': str(e)}), 500

@suspects_bp.route('/suspects/<suspect_id>', methods=['PUT'])
@token_required
def update_suspect(suspect_id):
    try:
        data = request.get_json()
        
        suspect = suspects_collection.find_one({'suspect_id': suspect_id})
        if not suspect:
            return jsonify({'error': 'Suspect not found'}), 404
        
        # Update fields
        update_data = {}
        allowed_fields = ['name', 'aliases', 'age', 'gender', 'physical_description', 
                         'address', 'criminal_history', 'case_ids', 'photo_url', 'fingerprint_data']
        
        for field in allowed_fields:
            if field in data:
                update_data[field] = data[field]
        
        update_data['updated_at'] = datetime.utcnow()
        
        suspects_collection.update_one(
            {'suspect_id': suspect_id},
            {'$set': update_data}
        )
        
        # Update Elasticsearch
        es = get_elasticsearch()
        if es:
            try:
                es.update(index='suspects', id=str(suspect['_id']), doc=update_data)
            except Exception as e:
                print(f"Elasticsearch update failed: {e}")
        
        # Log audit
        log_audit('UPDATE', 'suspect', suspect_id, f"Updated suspect: {suspect['name']}")
        
        return jsonify({'message': 'Suspect updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update suspect', 'message': str(e)}), 500

@suspects_bp.route('/suspects/<suspect_id>', methods=['DELETE'])
@token_required
def delete_suspect(suspect_id):
    try:
        suspect = suspects_collection.find_one({'suspect_id': suspect_id})
        if not suspect:
            return jsonify({'error': 'Suspect not found'}), 404
        
        suspects_collection.delete_one({'suspect_id': suspect_id})
        
        # Delete from Elasticsearch
        es = get_elasticsearch()
        if es:
            try:
                es.delete(index='suspects', id=str(suspect['_id']))
            except Exception as e:
                print(f"Elasticsearch deletion failed: {e}")
        
        # Log audit
        log_audit('DELETE', 'suspect', suspect_id, f"Deleted suspect: {suspect['name']}")
        
        return jsonify({'message': 'Suspect deleted successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to delete suspect', 'message': str(e)}), 500
