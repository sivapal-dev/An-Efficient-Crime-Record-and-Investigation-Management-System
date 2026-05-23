from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
import os

# Create Flask app
app = Flask(__name__)
app.config.from_object(Config)

# Initialize extensions
CORS(app, origins=Config.CORS_ORIGINS)
jwt = JWTManager(app)

# Create upload folder
os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)

# Import and register blueprints
from routes.auth import auth_bp
from routes.cases import cases_bp
from routes.suspects import suspects_bp
from routes.evidence import evidence_bp
from routes.investigations import investigations_bp
from routes.analytics import analytics_bp
from routes.reports import reports_bp

app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(cases_bp, url_prefix='/api')
app.register_blueprint(suspects_bp, url_prefix='/api')
app.register_blueprint(evidence_bp, url_prefix='/api')
app.register_blueprint(investigations_bp, url_prefix='/api')
app.register_blueprint(analytics_bp, url_prefix='/api')
app.register_blueprint(reports_bp, url_prefix='/api')

# File upload route
@app.route('/api/upload', methods=['POST'])
def upload_file():
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if file:
            from werkzeug.utils import secure_filename
            import uuid
            
            filename = secure_filename(file.filename)
            unique_filename = f"{uuid.uuid4()}_{filename}"
            filepath = os.path.join(Config.UPLOAD_FOLDER, unique_filename)
            
            file.save(filepath)
            
            file_url = f"/uploads/{unique_filename}"
            
            return jsonify({
                'message': 'File uploaded successfully',
                'file_url': file_url,
                'filename': unique_filename
            }), 201
    
    except Exception as e:
        return jsonify({'error': 'File upload failed', 'message': str(e)}), 500

# Serve uploaded files
@app.route('/uploads/<filename>')
def uploaded_file(filename):
    from flask import send_from_directory
    return send_from_directory(Config.UPLOAD_FOLDER, filename)

# Health check
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'message': 'Crime Record & Investigation Manager API is running'
    }), 200

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Resource not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=Config.DEBUG)
