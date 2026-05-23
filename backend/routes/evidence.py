from flask import Blueprint, request, jsonify
from database import evidence_collection
from models import Evidence
from utils import token_required, log_audit, generate_evidence_id
from datetime import datetime

evidence_bp = Blueprint('evidence', __name__)

@evidence_bp.route('/evidence', methods=['POST'])
@token_required
def create_evidence():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['case_id', 'description', 'collected_by']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Mapping frontend fields
        evidence_type = data.get('type') or data.get('evidence_type') or 'Physical'
        name = data.get('name')
        storage_location = data.get('storage_location')
        collected_at_location = data.get('collected_at_location') # Might be missing from frontend
        
        # Generate unique evidence ID
        evidence_id = generate_evidence_id()
        
        # Create evidence
        evidence = Evidence(
            evidence_id=evidence_id,
            case_id=data['case_id'],
            name=name,
            evidence_type=evidence_type,
            description=data['description'],
            collected_by=data['collected_by'],
            collected_at_location=collected_at_location,
            storage_location=storage_location
        )
        
        if 'file_urls' in data:
            evidence.file_urls = data['file_urls']
        
        # Initialize chain of custody
        evidence.chain_of_custody.append({
            'officer': data['collected_by'],
            'action': 'Collected',
            'timestamp': datetime.utcnow()
        })
        
        result = evidence_collection.insert_one(evidence.to_dict())
        
        # Log audit
        log_audit('CREATE', 'evidence', evidence_id, f"Created evidence for case: {data['case_id']}")
        
        return jsonify({
            'message': 'Evidence created successfully',
            'evidence_id': evidence_id,
            'id': str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Failed to create evidence', 'message': str(e)}), 500

@evidence_bp.route('/evidence', methods=['GET'])
@token_required
def get_evidence():
    try:
        case_id = request.args.get('case_id')
        evidence_type = request.args.get('evidence_type')
        status = request.args.get('status')
        
        query = {}
        if case_id:
            query['case_id'] = case_id
        if evidence_type:
            query['evidence_type'] = evidence_type
        if status:
            query['status'] = status
        
        evidence_list = list(evidence_collection.find(query).sort('collection_date', -1))
        
        result = []
        for evidence in evidence_list:
            evidence['_id'] = str(evidence['_id'])
            evidence['collection_date'] = evidence['collection_date'].isoformat() if hasattr(evidence['collection_date'], 'isoformat') else evidence['collection_date']
            evidence['created_at'] = evidence['created_at'].isoformat() if hasattr(evidence['created_at'], 'isoformat') else evidence['created_at']
            
            # Convert chain of custody timestamps
            for entry in evidence['chain_of_custody']:
                entry['timestamp'] = entry['timestamp'].isoformat() if hasattr(entry['timestamp'], 'isoformat') else entry['timestamp']
            
            result.append(evidence)
        
        return jsonify({'evidence': result, 'count': len(result)}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch evidence', 'message': str(e)}), 500

@evidence_bp.route('/evidence/<evidence_id>', methods=['GET'])
@token_required
def get_evidence_by_id(evidence_id):
    try:
        evidence = evidence_collection.find_one({'evidence_id': evidence_id})
        
        if not evidence:
            return jsonify({'error': 'Evidence not found'}), 404
        
        evidence['_id'] = str(evidence['_id'])
        evidence['collection_date'] = evidence['collection_date'].isoformat() if hasattr(evidence['collection_date'], 'isoformat') else evidence['collection_date']
        evidence['created_at'] = evidence['created_at'].isoformat() if hasattr(evidence['created_at'], 'isoformat') else evidence['created_at']
        
        # Convert chain of custody timestamps
        for entry in evidence['chain_of_custody']:
            entry['timestamp'] = entry['timestamp'].isoformat() if hasattr(entry['timestamp'], 'isoformat') else entry['timestamp']
        
        # Log audit
        log_audit('READ', 'evidence', evidence_id, f"Viewed evidence: {evidence_id}")
        
        return jsonify({'evidence': evidence}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch evidence', 'message': str(e)}), 500

@evidence_bp.route('/evidence/<evidence_id>/chain-of-custody', methods=['POST'])
@token_required
def add_chain_of_custody(evidence_id):
    try:
        data = request.get_json()
        
        if 'officer' not in data or 'action' not in data:
            return jsonify({'error': 'Officer and action required'}), 400
        
        evidence = evidence_collection.find_one({'evidence_id': evidence_id})
        if not evidence:
            return jsonify({'error': 'Evidence not found'}), 404
        
        # Add chain of custody entry
        custody_entry = {
            'officer': data['officer'],
            'action': data['action'],
            'timestamp': datetime.utcnow()
        }
        
        evidence_collection.update_one(
            {'evidence_id': evidence_id},
            {'$push': {'chain_of_custody': custody_entry}}
        )
        
        # Log audit
        log_audit('UPDATE', 'evidence', evidence_id, 
                 f"Added chain of custody: {data['action']} by {data['officer']}")
        
        return jsonify({'message': 'Chain of custody updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update chain of custody', 'message': str(e)}), 500

@evidence_bp.route('/evidence/<evidence_id>', methods=['PUT'])
@token_required
def update_evidence(evidence_id):
    try:
        data = request.get_json()
        
        evidence = evidence_collection.find_one({'evidence_id': evidence_id})
        if not evidence:
            return jsonify({'error': 'Evidence not found'}), 404
        
        # Update fields
        update_data = {}
        allowed_fields = ['description', 'status', 'file_urls', 'name', 'storage_location', 'evidence_type']
        
        for field in allowed_fields:
            if field in data:
                update_data[field] = data[field]
        
        evidence_collection.update_one(
            {'evidence_id': evidence_id},
            {'$set': update_data}
        )
        
        # Log audit
        log_audit('UPDATE', 'evidence', evidence_id, f"Updated evidence: {evidence_id}")
        
        return jsonify({'message': 'Evidence updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to update evidence', 'message': str(e)}), 500

@evidence_bp.route('/evidence/<evidence_id>', methods=['DELETE'])
@token_required
def delete_evidence(evidence_id):
    try:
        evidence = evidence_collection.find_one({'evidence_id': evidence_id})
        if not evidence:
            return jsonify({'error': 'Evidence not found'}), 404
        
        evidence_collection.delete_one({'evidence_id': evidence_id})
        
        # Log audit
        log_audit('DELETE', 'evidence', evidence_id, f"Deleted evidence: {evidence_id}")
        
        return jsonify({'message': 'Evidence deleted successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to delete evidence', 'message': str(e)}), 500
