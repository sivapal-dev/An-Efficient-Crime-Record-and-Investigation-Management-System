from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, get_jwt_identity
from database import users_collection
from models import User
from utils import token_required, log_audit
import bcrypt

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['email', 'password', 'full_name', 'badge_number', 'role', 'department']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Check if user already exists
        if users_collection.find_one({'email': data['email']}):
            return jsonify({'error': 'Email already registered'}), 400
        
        if users_collection.find_one({'badge_number': data['badge_number']}):
            return jsonify({'error': 'Badge number already registered'}), 400
        
        # Validate role
        if data['role'] not in ['admin', 'officer']:
            return jsonify({'error': 'Invalid role. Must be admin or officer'}), 400
        
        # Hash password
        password_hash = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt())
        
        # Create user
        user = User(
            email=data['email'],
            password_hash=password_hash.decode('utf-8'),
            full_name=data['full_name'],
            badge_number=data['badge_number'],
            role=data['role'],
            department=data['department'],
            phone=data.get('phone')
        )
        
        result = users_collection.insert_one(user.to_dict())
        
        return jsonify({
            'message': 'User registered successfully',
            'user_id': str(result.inserted_id)
        }), 201
        
    except Exception as e:
        return jsonify({'error': 'Registration failed', 'message': str(e)}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if 'email' not in data or 'password' not in data:
            return jsonify({'error': 'Email and password required'}), 400
        
        # Find user
        user = users_collection.find_one({'email': data['email']})
        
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
                'id': str(user['_id']),
                'email': user['email'],
                'full_name': user['full_name'],
                'badge_number': user['badge_number'],
                'role': user['role'],
                'department': user['department']
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Login failed', 'message': str(e)}), 500

@auth_bp.route('/me', methods=['GET'])
@token_required
def get_current_user():
    try:
        current_user_email = get_jwt_identity()
        user = users_collection.find_one({'email': current_user_email})
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({
            'user': {
                'id': str(user['_id']),
                'email': user['email'],
                'full_name': user['full_name'],
                'badge_number': user['badge_number'],
                'role': user['role'],
                'department': user['department'],
                'phone': user.get('phone'),
                'created_at': user['created_at'].isoformat() if hasattr(user['created_at'], 'isoformat') else user['created_at']
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch user', 'message': str(e)}), 500

@auth_bp.route('/users', methods=['GET'])
@token_required
def get_all_users():
    try:
        users = list(users_collection.find({}, {'password_hash': 0}))
        
        users_list = []
        for user in users:
            users_list.append({
                'id': str(user['_id']),
                'email': user['email'],
                'full_name': user['full_name'],
                'badge_number': user['badge_number'],
                'role': user['role'],
                'department': user['department'],
                'is_active': user.get('is_active', True)
            })
        
        return jsonify({'users': users_list}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch users', 'message': str(e)}), 500
