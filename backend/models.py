from datetime import datetime
from bson import ObjectId

class User:
    def __init__(self, email, password_hash, full_name, badge_number, role, department, phone=None):
        self.email = email
        self.password_hash = password_hash
        self.full_name = full_name
        self.badge_number = badge_number
        self.role = role  # 'admin' or 'officer'
        self.department = department
        self.phone = phone
        self.created_at = datetime.utcnow()
        self.is_active = True
    
    def to_dict(self):
        return {
            'email': self.email,
            'password_hash': self.password_hash,
            'full_name': self.full_name,
            'badge_number': self.badge_number,
            'role': self.role,
            'department': self.department,
            'phone': self.phone,
            'created_at': self.created_at,
            'is_active': self.is_active
        }

class Case:
    def __init__(self, case_id, title, description, crime_type, location, 
                 victim_details, witness_details, filed_by, status='Open'):
        self.case_id = case_id
        self.title = title
        self.description = description
        self.crime_type = crime_type
        self.location = location  # {address, city, state, coordinates: {lat, lon}}
        self.victim_details = victim_details  # {name, age, gender, contact, statement}
        self.witness_details = witness_details  # [{name, contact, statement}]
        self.filed_by = filed_by  # officer badge number
        self.status = status  # Open, Under Investigation, Closed, Cold Case
        self.priority = 'Medium'  # Low, Medium, High, Critical
        self.assigned_officers = []
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
    
    def to_dict(self):
        return {
            'case_id': self.case_id,
            'title': self.title,
            'description': self.description,
            'crime_type': self.crime_type,
            'location': self.location,
            'victim_details': self.victim_details,
            'witness_details': self.witness_details,
            'filed_by': self.filed_by,
            'status': self.status,
            'priority': self.priority,
            'assigned_officers': self.assigned_officers,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

class Suspect:
    def __init__(self, suspect_id, name, aliases, age, gender, physical_description,
                 address, criminal_history, case_ids):
        self.suspect_id = suspect_id
        self.name = name
        self.aliases = aliases  # list of aliases
        self.age = age
        self.gender = gender
        self.physical_description = physical_description
        self.address = address
        self.criminal_history = criminal_history  # list of past crimes
        self.case_ids = case_ids  # list of associated case IDs
        self.photo_url = None
        self.fingerprint_data = None
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
    
    def to_dict(self):
        return {
            'suspect_id': self.suspect_id,
            'name': self.name,
            'aliases': self.aliases,
            'age': self.age,
            'gender': self.gender,
            'physical_description': self.physical_description,
            'address': self.address,
            'criminal_history': self.criminal_history,
            'case_ids': self.case_ids,
            'photo_url': self.photo_url,
            'fingerprint_data': self.fingerprint_data,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

class Evidence:
    def __init__(self, evidence_id, case_id, evidence_type, description, 
                 collected_by, collected_at_location=None, name=None, storage_location=None):
        self.evidence_id = evidence_id
        self.case_id = case_id
        self.name = name
        self.evidence_type = evidence_type  # Physical, Digital, Documentary, Testimonial
        self.description = description
        self.collected_by = collected_by  # officer badge number
        self.collected_at_location = collected_at_location
        self.storage_location = storage_location
        self.collection_date = datetime.utcnow()
        self.chain_of_custody = []  # [{officer, action, timestamp}]
        self.file_urls = []  # URLs to uploaded files
        self.status = 'Collected'  # Collected, In Analysis, Stored, Presented
        self.created_at = datetime.utcnow()
    
    def to_dict(self):
        return {
            'evidence_id': self.evidence_id,
            'case_id': self.case_id,
            'name': self.name,
            'evidence_type': self.evidence_type,
            'description': self.description,
            'collected_by': self.collected_by,
            'collected_at_location': self.collected_at_location,
            'storage_location': self.storage_location,
            'collection_date': self.collection_date,
            'chain_of_custody': self.chain_of_custody,
            'file_urls': self.file_urls,
            'status': self.status,
            'created_at': self.created_at
        }

class Investigation:
    def __init__(self, investigation_id, title, case_id, assigned_officers, tasks, lead_officer=None, status='Active', priority='Medium'):
        self.investigation_id = investigation_id
        self.title = title
        self.case_id = case_id
        self.lead_officer = lead_officer
        self.assigned_officers = assigned_officers  # list of badge numbers
        self.tasks = tasks  # [{task_id, description, assigned_to, status, due_date}]
        self.notes = []  # [{officer, note, timestamp}]
        self.status = status  # Active, Completed, Suspended
        self.priority = priority
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
    
    def to_dict(self):
        return {
            'investigation_id': self.investigation_id,
            'title': self.title,
            'case_id': self.case_id,
            'lead_officer': self.lead_officer,
            'assigned_officers': self.assigned_officers,
            'tasks': self.tasks,
            'notes': self.notes,
            'status': self.status,
            'priority': self.priority,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

class AuditLog:
    def __init__(self, user_id, action, resource_type, resource_id, details):
        self.user_id = user_id
        self.action = action  # CREATE, READ, UPDATE, DELETE
        self.resource_type = resource_type  # case, suspect, evidence, etc.
        self.resource_id = resource_id
        self.details = details
        self.timestamp = datetime.utcnow()
        self.ip_address = None
    
    def to_dict(self):
        return {
            'user_id': self.user_id,
            'action': self.action,
            'resource_type': self.resource_type,
            'resource_id': self.resource_id,
            'details': self.details,
            'timestamp': self.timestamp,
            'ip_address': self.ip_address
        }
