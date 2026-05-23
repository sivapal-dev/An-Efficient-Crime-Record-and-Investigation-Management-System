from langchain.llms import OpenAI
from langchain.prompts import PromptTemplate
from langchain.chains import LLMChain
from config import Config
import re

class FIRAnalyzer:
    def __init__(self):
        if Config.OPENAI_API_KEY:
            self.llm = OpenAI(
                api_key=Config.OPENAI_API_KEY,
                temperature=0.3
            )
        else:
            self.llm = None
    
    def extract_fir_data(self, fir_text):
        """Extract structured data from FIR text using NLP"""
        if not self.llm:
            return self._fallback_extraction(fir_text)
        
        try:
            prompt = PromptTemplate(
                input_variables=["fir_text"],
                template="""
                Extract the following information from this FIR (First Information Report):
                
                FIR Text: {fir_text}
                
                Please extract and format as JSON:
                - Crime Type
                - Location (address, city, state)
                - Date and Time of Incident
                - Victim Name and Details
                - Suspect Description (if mentioned)
                - Witness Information (if mentioned)
                - Brief Description of Incident
                
                Return only valid JSON.
                """
            )
            
            chain = LLMChain(llm=self.llm, prompt=prompt)
            result = chain.run(fir_text=fir_text)
            
            return result
        
        except Exception as e:
            print(f"AI extraction failed: {e}")
            return self._fallback_extraction(fir_text)
    
    def _fallback_extraction(self, fir_text):
        """Fallback extraction using regex patterns"""
        extracted = {
            'crime_type': 'Unknown',
            'location': {},
            'victim_details': {},
            'description': fir_text[:500]
        }
        
        # Simple pattern matching
        crime_types = ['theft', 'robbery', 'assault', 'murder', 'burglary', 'fraud', 'kidnapping']
        for crime in crime_types:
            if crime.lower() in fir_text.lower():
                extracted['crime_type'] = crime.capitalize()
                break
        
        # Extract dates (simple pattern)
        date_pattern = r'\d{1,2}[/-]\d{1,2}[/-]\d{2,4}'
        dates = re.findall(date_pattern, fir_text)
        if dates:
            extracted['incident_date'] = dates[0]
        
        return extracted

class CrimePredictor:
    def __init__(self):
        if Config.OPENAI_API_KEY:
            self.llm = OpenAI(
                api_key=Config.OPENAI_API_KEY,
                temperature=0.5
            )
        else:
            self.llm = None
    
    def predict_crime_hotspots(self, historical_data):
        """Predict potential crime hotspots based on historical data"""
        if not self.llm:
            return self._simple_hotspot_analysis(historical_data)
        
        try:
            prompt = PromptTemplate(
                input_variables=["data"],
                template="""
                Based on this historical crime data, identify potential crime hotspots 
                and predict areas that might see increased criminal activity:
                
                Data: {data}
                
                Provide:
                1. Top 5 high-risk locations
                2. Crime types most likely to occur
                3. Recommended preventive measures
                
                Format as JSON.
                """
            )
            
            chain = LLMChain(llm=self.llm, prompt=prompt)
            result = chain.run(data=str(historical_data))
            
            return result
        
        except Exception as e:
            print(f"Prediction failed: {e}")
            return self._simple_hotspot_analysis(historical_data)
    
    def _simple_hotspot_analysis(self, historical_data):
        """Simple statistical analysis for hotspots"""
        from collections import Counter
        
        locations = [item.get('location', {}).get('city', 'Unknown') 
                    for item in historical_data]
        location_counts = Counter(locations)
        
        hotspots = [
            {'location': loc, 'crime_count': count, 'risk_level': 'High' if count > 10 else 'Medium'}
            for loc, count in location_counts.most_common(5)
        ]
        
        return {'hotspots': hotspots}

class SuspectMatcher:
    def __init__(self):
        if Config.OPENAI_API_KEY:
            self.llm = OpenAI(
                api_key=Config.OPENAI_API_KEY,
                temperature=0.2
            )
        else:
            self.llm = None
    
    def match_suspects(self, case_description, suspect_database):
        """Match suspects to a case based on description and criminal history"""
        if not self.llm:
            return self._simple_matching(case_description, suspect_database)
        
        try:
            prompt = PromptTemplate(
                input_variables=["case", "suspects"],
                template="""
                Given this case description and list of known suspects, 
                identify the most likely suspects:
                
                Case: {case}
                
                Known Suspects: {suspects}
                
                Rank suspects by likelihood and provide reasoning.
                Format as JSON with suspect_id, match_score (0-100), and reasoning.
                """
            )
            
            chain = LLMChain(llm=self.llm, prompt=prompt)
            result = chain.run(case=case_description, suspects=str(suspect_database))
            
            return result
        
        except Exception as e:
            print(f"Suspect matching failed: {e}")
            return self._simple_matching(case_description, suspect_database)
    
    def _simple_matching(self, case_description, suspect_database):
        """Simple keyword-based matching"""
        matches = []
        
        case_words = set(case_description.lower().split())
        
        for suspect in suspect_database:
            suspect_text = f"{suspect.get('name', '')} {suspect.get('physical_description', '')}".lower()
            suspect_words = set(suspect_text.split())
            
            # Calculate simple overlap score
            overlap = len(case_words & suspect_words)
            if overlap > 2:
                matches.append({
                    'suspect_id': suspect.get('suspect_id'),
                    'name': suspect.get('name'),
                    'match_score': min(overlap * 10, 100)
                })
        
        return sorted(matches, key=lambda x: x['match_score'], reverse=True)[:5]

# Initialize analyzers
fir_analyzer = FIRAnalyzer()
crime_predictor = CrimePredictor()
suspect_matcher = SuspectMatcher()
