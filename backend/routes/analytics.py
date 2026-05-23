from flask import Blueprint, request, jsonify, send_file
from database import cases_collection, suspects_collection, evidence_collection, audit_logs_collection
from utils import token_required
from datetime import datetime, timedelta
import io
from collections import defaultdict

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('/analytics/dashboard', methods=['GET'])
@token_required
def get_dashboard_analytics():
    try:
        # Time range filter
        days = int(request.args.get('days', 30))
        start_date = datetime.utcnow() - timedelta(days=days)
        
        # Total counts
        total_cases = cases_collection.count_documents({})
        total_suspects = suspects_collection.count_documents({})
        total_evidence = evidence_collection.count_documents({})
        
        # Cases by status
        status_pipeline = [
            {'$group': {'_id': '$status', 'count': {'$sum': 1}}}
        ]
        cases_by_status = list(cases_collection.aggregate(status_pipeline))
        
        # Cases by priority
        priority_pipeline = [
            {'$group': {'_id': '$priority', 'count': {'$sum': 1}}}
        ]
        cases_by_priority = list(cases_collection.aggregate(priority_pipeline))
        
        # Crime type distribution
        crime_type_pipeline = [
            {'$group': {'_id': '$crime_type', 'count': {'$sum': 1}}},
            {'$sort': {'count': -1}},
            {'$limit': 10}
        ]
        crime_types = list(cases_collection.aggregate(crime_type_pipeline))
        
        # Recent cases trend (last 30 days)
        trend_pipeline = [
            {
                '$match': {
                    'created_at': {'$gte': start_date}
                }
            },
            {
                '$group': {
                    '_id': {
                        '$dateToString': {
                            'format': '%Y-%m-%d',
                            'date': '$created_at'
                        }
                    },
                    'count': {'$sum': 1}
                }
            },
            {'$sort': {'_id': 1}}
        ]
        cases_trend = list(cases_collection.aggregate(trend_pipeline))
        
        # Cases by location (top 10 cities)
        location_pipeline = [
            {'$group': {'_id': '$location.city', 'count': {'$sum': 1}}},
            {'$sort': {'count': -1}},
            {'$limit': 10}
        ]
        cases_by_location = list(cases_collection.aggregate(location_pipeline))
        
        return jsonify({
            'total_cases': total_cases,
            'total_suspects': total_suspects,
            'total_evidence': total_evidence,
            'cases_by_status': cases_by_status,
            'cases_by_priority': cases_by_priority,
            'crime_type_distribution': crime_types,
            'cases_trend': cases_trend,
            'cases_by_location': cases_by_location
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch analytics', 'message': str(e)}), 500

@analytics_bp.route('/analytics/heatmap', methods=['GET'])
@token_required
def get_crime_heatmap():
    try:
        # Get all cases with coordinates
        cases = list(cases_collection.find(
            {'location.coordinates': {'$exists': True}},
            {'location': 1, 'crime_type': 1, 'created_at': 1}
        ))
        
        heatmap_data = []
        for case in cases:
            if 'coordinates' in case.get('location', {}):
                coords = case['location']['coordinates']
                heatmap_data.append({
                    'lat': coords.get('lat'),
                    'lon': coords.get('lon'),
                    'crime_type': case.get('crime_type'),
                    'date': case['created_at'].isoformat() if hasattr(case['created_at'], 'isoformat') else case['created_at']
                })
        
        return jsonify({'heatmap_data': heatmap_data, 'count': len(heatmap_data)}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch heatmap data', 'message': str(e)}), 500

@analytics_bp.route('/analytics/predictions', methods=['GET'])
@token_required
def get_crime_predictions():
    try:
        # Simple predictive analytics based on historical data
        # Get crime trends by type and location
        
        # Crime type trends
        type_trend_pipeline = [
            {
                '$group': {
                    '_id': {
                        'crime_type': '$crime_type',
                        'month': {'$month': '$created_at'},
                        'year': {'$year': '$created_at'}
                    },
                    'count': {'$sum': 1}
                }
            },
            {'$sort': {'_id.year': -1, '_id.month': -1}}
        ]
        type_trends = list(cases_collection.aggregate(type_trend_pipeline))
        
        # Location-based trends
        location_trend_pipeline = [
            {
                '$group': {
                    '_id': {
                        'city': '$location.city',
                        'crime_type': '$crime_type'
                    },
                    'count': {'$sum': 1}
                }
            },
            {'$sort': {'count': -1}},
            {'$limit': 20}
        ]
        location_trends = list(cases_collection.aggregate(location_trend_pipeline))
        
        # Calculate hotspots (areas with high crime density)
        hotspots = []
        city_crime_count = defaultdict(int)
        
        for trend in location_trends:
            city = trend['_id'].get('city')
            if city:
                city_crime_count[city] += trend['count']
        
        for city, count in sorted(city_crime_count.items(), key=lambda x: x[1], reverse=True)[:10]:
            hotspots.append({
                'location': city,
                'crime_count': count,
                'risk_level': 'High' if count > 50 else 'Medium' if count > 20 else 'Low'
            })
        
        return jsonify({
            'type_trends': type_trends[:20],
            'location_trends': location_trends,
            'hotspots': hotspots
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch predictions', 'message': str(e)}), 500

@analytics_bp.route('/analytics/officer-performance', methods=['GET'])
@token_required
def get_officer_performance():
    try:
        # Cases filed by officer
        filed_pipeline = [
            {'$group': {'_id': '$filed_by', 'cases_filed': {'$sum': 1}}},
            {'$sort': {'cases_filed': -1}}
        ]
        cases_filed = list(cases_collection.aggregate(filed_pipeline))
        
        # Cases solved (closed) by assigned officers
        solved_pipeline = [
            {
                '$match': {'status': 'Closed'}
            },
            {
                '$unwind': '$assigned_officers'
            },
            {
                '$group': {
                    '_id': '$assigned_officers',
                    'cases_solved': {'$sum': 1}
                }
            },
            {'$sort': {'cases_solved': -1}}
        ]
        cases_solved = list(cases_collection.aggregate(solved_pipeline))
        
        # Evidence collected by officer
        evidence_pipeline = [
            {'$group': {'_id': '$collected_by', 'evidence_collected': {'$sum': 1}}},
            {'$sort': {'evidence_collected': -1}}
        ]
        evidence_collected = list(evidence_collection.aggregate(evidence_pipeline))
        
        return jsonify({
            'cases_filed': cases_filed,
            'cases_solved': cases_solved,
            'evidence_collected': evidence_collected
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch officer performance', 'message': str(e)}), 500

@analytics_bp.route('/analytics/audit-logs', methods=['GET'])
@token_required
def get_audit_logs():
    try:
        # Query parameters
        user_id = request.args.get('user_id')
        action = request.args.get('action')
        resource_type = request.args.get('resource_type')
        limit = int(request.args.get('limit', 100))
        
        query = {}
        if user_id:
            query['user_id'] = user_id
        if action:
            query['action'] = action
        if resource_type:
            query['resource_type'] = resource_type
        
        logs = list(audit_logs_collection.find(query).sort('timestamp', -1).limit(limit))
        
        logs_list = []
        for log in logs:
            log['_id'] = str(log['_id'])
            log['timestamp'] = log['timestamp'].isoformat() if hasattr(log['timestamp'], 'isoformat') else log['timestamp']
            logs_list.append(log)
        
        return jsonify({'audit_logs': logs_list, 'count': len(logs_list)}), 200
        
    except Exception as e:
        return jsonify({'error': 'Failed to fetch audit logs', 'message': str(e)}), 500
