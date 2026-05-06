from flask import Flask, jsonify, request
from flask_cors import CORS
from sofascore import SofascoreAPI
import logging

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize SofaScore API
api = SofascoreAPI()

@app.route('/api/search-team', methods=['GET'])
def search_team():
    """Search for a soccer team by name"""
    try:
        team_name = request.args.get('name', '')
        if not team_name:
            return jsonify({'error': 'Team name is required'}), 400
        
        # Search for teams
        teams = api.search_team(team_name)
        
        # Filter only soccer teams
        soccer_teams = [
            {
                'id': team.id,
                'name': team.name,
                'country': team.country.name if hasattr(team, 'country') else 'Unknown',
                'logo': f"https://api.sofascore.com/api/v1/team/{team.id}/image"
            }
            for team in teams if hasattr(team, 'sport') and team.sport.name.lower() == 'football'
        ]
        
        return jsonify({'teams': soccer_teams})
    except Exception as e:
        logger.error(f"Error searching team: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/team/<int:team_id>/matches', methods=['GET'])
def get_team_matches(team_id):
    """Get last matches for a team with detailed statistics"""
    try:
        # Get team details
        team = api.get_team(team_id)
        
        # Get last matches (last 20 matches)
        last_matches = api.get_team_last_matches(team_id, page=0)
        
        matches_data = []
        
        for match in last_matches[:10]:  # Limit to last 10 matches for performance
            try:
                match_id = match.id
                
                # Get match statistics
                statistics = api.get_match_statistics(match_id)
                
                # Extract relevant data
                match_info = {
                    'id': match_id,
                    'date': match.start_timestamp,
                    'home_team': {
                        'id': match.home_team.id,
                        'name': match.home_team.name,
                        'logo': f"https://api.sofascore.com/api/v1/team/{match.home_team.id}/image"
                    },
                    'away_team': {
                        'id': match.away_team.id,
                        'name': match.away_team.name,
                        'logo': f"https://api.sofascore.com/api/v1/team/{match.away_team.id}/image"
                    },
                    'score': {
                        'home': match.home_score.current if hasattr(match, 'home_score') else 0,
                        'away': match.away_score.current if hasattr(match, 'away_score') else 0
                    },
                    'status': match.status.description if hasattr(match, 'status') else 'Unknown',
                    'statistics': parse_statistics(statistics, team_id, match)
                }
                
                matches_data.append(match_info)
            except Exception as e:
                logger.warning(f"Error processing match {match.id}: {str(e)}")
                continue
        
        return jsonify({
            'team': {
                'id': team.id,
                'name': team.name,
                'logo': f"https://api.sofascore.com/api/v1/team/{team.id}/image"
            },
            'matches': matches_data
        })
    except Exception as e:
        logger.error(f"Error getting team matches: {str(e)}")
        return jsonify({'error': str(e)}), 500

def parse_statistics(statistics, team_id, match):
    """Parse match statistics focusing on corners and cards"""
    stats = {
        'corners': {'team': 0, 'opponent': 0},
        'yellow_cards': {'team': 0, 'opponent': 0},
        'red_cards': {'team': 0, 'opponent': 0},
        'possession': {'team': 0, 'opponent': 0},
        'shots': {'team': 0, 'opponent': 0},
        'shots_on_target': {'team': 0, 'opponent': 0},
        'fouls': {'team': 0, 'opponent': 0},
        'offsides': {'team': 0, 'opponent': 0}
    }
    
    try:
        is_home = match.home_team.id == team_id
        
        for period in statistics:
            for group in period.groups:
                for stat in group.statistics_items:
                    stat_name = stat.name.lower()
                    
                    # Corners
                    if 'corner' in stat_name:
                        if is_home:
                            stats['corners']['team'] += int(stat.home or 0)
                            stats['corners']['opponent'] += int(stat.away or 0)
                        else:
                            stats['corners']['team'] += int(stat.away or 0)
                            stats['corners']['opponent'] += int(stat.home or 0)
                    
                    # Yellow cards
                    elif 'yellow card' in stat_name:
                        if is_home:
                            stats['yellow_cards']['team'] += int(stat.home or 0)
                            stats['yellow_cards']['opponent'] += int(stat.away or 0)
                        else:
                            stats['yellow_cards']['team'] += int(stat.away or 0)
                            stats['yellow_cards']['opponent'] += int(stat.home or 0)
                    
                    # Red cards
                    elif 'red card' in stat_name:
                        if is_home:
                            stats['red_cards']['team'] += int(stat.home or 0)
                            stats['red_cards']['opponent'] += int(stat.away or 0)
                        else:
                            stats['red_cards']['team'] += int(stat.away or 0)
                            stats['red_cards']['opponent'] += int(stat.home or 0)
                    
                    # Ball possession
                    elif 'possession' in stat_name:
                        if is_home:
                            stats['possession']['team'] = int(stat.home or 0)
                            stats['possession']['opponent'] = int(stat.away or 0)
                        else:
                            stats['possession']['team'] = int(stat.away or 0)
                            stats['possession']['opponent'] = int(stat.home or 0)
                    
                    # Total shots
                    elif stat_name == 'total shots':
                        if is_home:
                            stats['shots']['team'] += int(stat.home or 0)
                            stats['shots']['opponent'] += int(stat.away or 0)
                        else:
                            stats['shots']['team'] += int(stat.away or 0)
                            stats['shots']['opponent'] += int(stat.home or 0)
                    
                    # Shots on target
                    elif 'shots on target' in stat_name:
                        if is_home:
                            stats['shots_on_target']['team'] += int(stat.home or 0)
                            stats['shots_on_target']['opponent'] += int(stat.away or 0)
                        else:
                            stats['shots_on_target']['team'] += int(stat.away or 0)
                            stats['shots_on_target']['opponent'] += int(stat.home or 0)
                    
                    # Fouls
                    elif 'foul' in stat_name:
                        if is_home:
                            stats['fouls']['team'] += int(stat.home or 0)
                            stats['fouls']['opponent'] += int(stat.away or 0)
                        else:
                            stats['fouls']['team'] += int(stat.away or 0)
                            stats['fouls']['opponent'] += int(stat.home or 0)
                    
                    # Offsides
                    elif 'offside' in stat_name:
                        if is_home:
                            stats['offsides']['team'] += int(stat.home or 0)
                            stats['offsides']['opponent'] += int(stat.away or 0)
                        else:
                            stats['offsides']['team'] += int(stat.away or 0)
                            stats['offsides']['opponent'] += int(stat.home or 0)
    except Exception as e:
        logger.warning(f"Error parsing statistics: {str(e)}")
    
    return stats

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy'})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)