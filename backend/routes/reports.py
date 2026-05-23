from flask import Blueprint, make_response, send_file, request, jsonify
from database import cases_collection, suspects_collection, evidence_collection
from utils import token_required, log_audit
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
import pandas as pd
import io
from datetime import datetime
from bson import ObjectId

reports_bp = Blueprint('reports', __name__)

@reports_bp.route('/reports/case/<case_id>/pdf', methods=['GET'])
@token_required
def generate_case_pdf(case_id):
    try:
        # Fetch case data
        case = cases_collection.find_one({'case_id': case_id})
        if not case:
            return jsonify({'error': 'Case not found'}), 404

        # Fetch related data
        evidence = list(evidence_collection.find({'case_id': case_id}))
        
        # Create PDF buffer
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        styles = getSampleStyleSheet()
        story = []

        # Title
        story.append(Paragraph(f"CASE REPORT: {case.get('case_id')}", styles['Title']))
        story.append(Spacer(1, 12))

        # Case Details Section
        story.append(Paragraph("Case Details", styles['Heading2']))
        
        # Create data for table
        data = [
            ["Title", case.get('title', 'N/A')],
            ["Status", case.get('status', 'N/A')],
            ["Priority", case.get('priority', 'N/A')],
            ["Crime Type", case.get('crime_type', 'N/A')],
            ["Date Filed", case.get('created_at').strftime('%Y-%m-%d %H:%M')],
            ["Filed By", case.get('filed_by', 'N/A')],
        ]
        
        t = Table(data, colWidths=[100, 350])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
            ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
            ('BACKGROUND', (0, 0), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        story.append(t)
        story.append(Spacer(1, 20))

        # Description
        story.append(Paragraph("Description", styles['Heading2']))
        story.append(Paragraph(case.get('description', 'No description provided.'), styles['Normal']))
        story.append(Spacer(1, 20))

        # Location
        loc = case.get('location', {})
        loc_str = f"{loc.get('address', '')}, {loc.get('city', '')}, {loc.get('state', '')}"
        story.append(Paragraph("Location: " + loc_str, styles['Normal']))
        story.append(Spacer(1, 20))

        # Evidence Section
        story.append(Paragraph("Evidence Log", styles['Heading2']))
        if evidence:
            ev_data = [["ID", "Type", "Description", "Status"]]
            for ev in evidence:
                ev_data.append([
                    ev.get('evidence_id', ''),
                    ev.get('evidence_type', ''),
                    ev.get('description', '')[:50] + '...',
                    ev.get('status', '')
                ])
            
            ev_table = Table(ev_data, colWidths=[80, 80, 200, 80])
            ev_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('GRID', (0, 0), (-1, -1), 1, colors.black)
            ]))
            story.append(ev_table)
        else:
            story.append(Paragraph("No evidence recorded.", styles['Normal']))

        # Build PDF
        doc.build(story)
        buffer.seek(0)
        
        # Log audit
        log_audit('READ', 'report', case_id, f"Generated PDF report for case {case_id}")

        return send_file(
            buffer,
            as_attachment=True,
            download_name=f"Case_Report_{case_id}.pdf",
            mimetype='application/pdf'
        )

    except Exception as e:
        return jsonify({'error': 'Failed to generate PDF', 'message': str(e)}), 500

@reports_bp.route('/reports/export/excel', methods=['GET'])
@token_required
def export_excel():
    try:
        # Fetch all cases (can add filtering later)
        cases = list(cases_collection.find({}))
        
        # Transform data for DataFrame
        export_data = []
        for case in cases:
            export_data.append({
                'Case ID': case.get('case_id'),
                'Title': case.get('title'),
                'Status': case.get('status'),
                'Priority': case.get('priority'),
                'Crime Type': case.get('crime_type'),
                'City': case.get('location', {}).get('city', ''),
                'State': case.get('location', {}).get('state', ''),
                'Date Filed': case.get('created_at'),
                'Filed By': case.get('filed_by')
            })
            
        df = pd.DataFrame(export_data)
        
        # Create Excel buffer
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Cases')
            
        output.seek(0)
        
        log_audit('READ', 'report', 'all', "Exported cases to Excel")
        
        return send_file(
            output,
            as_attachment=True,
            download_name=f"Crime_Records_Export_{datetime.now().strftime('%Y%m%d')}.xlsx",
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )

    except Exception as e:
        return jsonify({'error': 'Failed to export Excel', 'message': str(e)}), 500
