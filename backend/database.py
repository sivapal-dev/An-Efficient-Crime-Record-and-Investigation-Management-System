from tinydb import TinyDB, Query
import os
from redis import Redis
from elasticsearch import Elasticsearch
from config import Config

# Create data dir if not exists
if not os.path.exists('data'):
    os.makedirs('data')

# We will wrap TinyDB to look like PyMongo collection for compatibility
class MockCollection:
    def __init__(self, name):
        self.db = TinyDB(f'data/{name}.json')
        self.name = name

    def find_one(self, query):
        if not query:
            return None
        # Simple exact match for now
        from tinydb import Query
        User = Query()
        keys = list(query.keys())
        if not keys:
            return None
        
        # This is a basic mock, handles only single key queries effectively for now
        key = keys[0]
        val = query[key]
        
        res = self.db.search(getattr(User, key) == val)
        return res[0] if res else None

    def find(self, query=None, projection=None):
        if not query:
            return MockCursor(self.db.all())
        
        # Very basic filter
        results = self.db.all()
        filtered = []
        for item in results:
            match = True
            for k, v in query.items():
                # Handle nested query like location.coordinates
                # Simple implementation: skip complex queries
                if isinstance(v, dict):
                    continue
                if item.get(k) != v:
                    match = False
                    break
            if match:
                filtered.append(item)
        
        # Handle sort, limit etc by returning the list (which doesn't support .sort() chain like cursor but works for iteration)
        # To support sort/limit in chained calls we would need a MockCursor.
        # For now, let's keep it simple.
        return MockCursor(filtered)

    def insert_one(self, data):
        # Emulate _id
        if '_id' not in data:
            from bson import ObjectId
            data['_id'] = str(ObjectId())
        
        # Serialize datetime objects for JSON/TinyDB
        import datetime
        def serialize(obj):
            if isinstance(obj, dict):
                return {k: serialize(v) for k, v in obj.items()}
            elif isinstance(obj, list):
                return [serialize(i) for i in obj]
            elif isinstance(obj, datetime.datetime):
                return obj.isoformat()
            return obj
            
        clean_data = serialize(data)
        self.db.insert(clean_data)
        return type('obj', (object,), {'inserted_id': data['_id']})

    def update_one(self, filter, update):
        # Extract ID or key from filter
        if not filter:
            return
            
        from tinydb import Query
        User = Query()
        key = list(filter.keys())[0]
        val = filter[key]
        
        # Apply update
        if '$set' in update:
            changes = update['$set']
            # Serialize datetimes
            import datetime
            def serialize(obj):
                if isinstance(obj, dict):
                    return {k: serialize(v) for k, v in obj.items()}
                elif isinstance(obj, list):
                    return [serialize(i) for i in obj]
                elif isinstance(obj, datetime.datetime):
                    return obj.isoformat()
                return obj
                
            clean_changes = {k: serialize(v) for k, v in changes.items()}
            self.db.update(clean_changes, getattr(User, key) == val)

    def delete_one(self, filter):
        if not filter:
            return
            
        from tinydb import Query
        User = Query()
        key = list(filter.keys())[0]
        val = filter[key]
        self.db.remove(getattr(User, key) == val)
    
    def count_documents(self, filter):
        return len(self.find(filter))

    def aggregate(self, pipeline):
        data = self.db.all()
        
        # Helper to get value from dot notation
        def get_val(doc, field):
            if field.startswith('$'):
                field = field[1:]
            parts = field.split('.')
            res = doc
            for p in parts:
                if isinstance(res, dict):
                    res = res.get(p)
                else:
                    return None
            return res

        for stage in pipeline:
            op = list(stage.keys())[0]
            val = stage[op]
            
            if op == '$match':
                new_data = []
                for item in data:
                    match = True
                    for k, v in val.items():
                        item_val = item.get(k)
                        if isinstance(v, dict):
                            # Simple operator support
                            sub_op = list(v.keys())[0]
                            sub_val = v[sub_op]
                            
                            # Handle datetime comparison
                            import datetime
                            if isinstance(sub_val, datetime.datetime):
                                sub_val = sub_val.isoformat()
                                
                            if sub_op == '$gte':
                                # Handle string date comparison if safe
                                if item_val is None or item_val < sub_val:
                                    match = False
                            elif sub_op == '$gt':
                                if item_val is None or item_val <= sub_val:
                                    match = False
                        elif item_val != v:
                           match = False
                    if match:
                        new_data.append(item)
                data = new_data

            elif op == '$group':
                _id_expr = val['_id']
                groups = {}
                
                for item in data:
                    group_key = None
                    if isinstance(_id_expr, str):
                         group_key = get_val(item, _id_expr)
                    elif isinstance(_id_expr, dict):
                        # Handle $dateToString or similar - simplified
                        if '$dateToString' in _id_expr:
                            # Try to extract date
                            date_field = _id_expr['$dateToString'].get('date')
                            date_val = get_val(item, date_field)
                            if date_val and isinstance(date_val, str) and len(date_val) >= 10:
                                group_key = date_val[:10] # simple YYYY-MM-DD from iso
                        else:
                             # Try to make a composite key string
                             group_key = str(_id_expr) 
                    
                    if group_key is None:
                        group_key = "Unknown"
                        
                    # Handle accumulators (only $sum: 1 supported for now)
                    if group_key not in groups:
                        groups[group_key] = 0
                    groups[group_key] += 1
                
                # Reform
                data = [{'_id': k, 'count': v} for k, v in groups.items()]
            
            elif op == '$sort':
                sort_field = list(val.keys())[0]
                direction = val[sort_field]
                reverse = direction == -1
                date_copy = data[:]
                # Simple sort handling None
                def sort_key(x):
                    v = x.get(sort_field)
                    return v if v is not None else 0
                data.sort(key=sort_key, reverse=reverse)
            
            elif op == '$limit':
                data = data[:val]
            
            elif op == '$unwind':
                field = val
                if field.startswith('$'): field = field[1:]
                new_data = []
                for item in data:
                    lst = item.get(field)
                    if isinstance(lst, list):
                        for sub in lst:
                            new_item = item.copy()
                            new_item[field] = sub
                            new_data.append(new_item)
                data = new_data

        return data
        
    def create_index(self, key, unique=False):
        pass

class MockCursor(list):
    def sort(self, key, direction=1):
        return self # No-op for now
    def limit(self, n):
        return self[:n]

# Using Mock DB
db = {
    'users': MockCollection('users'),
    'cases': MockCollection('cases'),
    'suspects': MockCollection('suspects'),
    'evidence': MockCollection('evidence'),
    'investigations': MockCollection('investigations'),
    'audit_logs': MockCollection('audit_logs')
}

# Collections
users_collection = db['users']
cases_collection = db['cases']
suspects_collection = db['suspects']
evidence_collection = db['evidence']
investigations_collection = db['investigations']
audit_logs_collection = db['audit_logs']

# Create indexes
users_collection.create_index('email', unique=True)
users_collection.create_index('badge_number', unique=True)
cases_collection.create_index('case_id', unique=True)
cases_collection.create_index('status')
cases_collection.create_index('crime_type')
suspects_collection.create_index('suspect_id', unique=True)
evidence_collection.create_index('case_id')
investigations_collection.create_index('case_id')
audit_logs_collection.create_index('timestamp')
audit_logs_collection.create_index('user_id')

# Redis Connection
try:
    redis_client = Redis(
        host=Config.REDIS_HOST,
        port=Config.REDIS_PORT,
        db=Config.REDIS_DB,
        decode_responses=True
    )
    # Check
    redis_client.ping()
except Exception as e:
    print(f"Redis connection failed: {e}")
    redis_client = None

# Mock redis if None
if not redis_client:
    class MockRedis:
        def get(self, key): return None
        def set(self, key, val, ex=None): pass
        def delete(self, key): pass
    redis_client = MockRedis()

# Elasticsearch Connection
try:
    es_client = Elasticsearch([{
        'host': Config.ELASTICSEARCH_HOST,
        'port': Config.ELASTICSEARCH_PORT,
        'scheme': 'http'
    }])
    
    # Create indices if they don't exist
    if not es_client.indices.exists(index='cases'):
        es_client.indices.create(index='cases', body={
            'mappings': {
                'properties': {
                    'case_id': {'type': 'keyword'},
                    'title': {'type': 'text'},
                    'description': {'type': 'text'},
                    'crime_type': {'type': 'keyword'},
                    'location': {'type': 'geo_point'},
                    'status': {'type': 'keyword'},
                    'created_at': {'type': 'date'}
                }
            }
        })
    
    if not es_client.indices.exists(index='suspects'):
        es_client.indices.create(index='suspects', body={
            'mappings': {
                'properties': {
                    'suspect_id': {'type': 'keyword'},
                    'name': {'type': 'text'},
                    'aliases': {'type': 'text'},
                    'criminal_history': {'type': 'text'},
                    'description': {'type': 'text'}
                }
            }
        })
except Exception as e:
    print(f"Elasticsearch connection failed: {e}")
    es_client = None

def get_db():
    return db

def get_redis():
    return redis_client

def get_elasticsearch():
    return es_client
