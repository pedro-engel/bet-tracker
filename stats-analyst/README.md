# Soccer Team Statistics Dashboard

A comprehensive web application for analyzing soccer team statistics using the SofaScore API. The application features a Python Flask backend and a SAP UI5 frontend, with a focus on corners and cards statistics.

## Features

- **Team Search**: Search for any soccer team by name
- **Match Statistics**: View detailed statistics for the last 10 matches
- **Key Metrics Dashboard**: 
  - Total Corners (highlighted as most valuable)
  - Total Yellow Cards
  - Total Red Cards
  - Average Possession
- **Detailed Match View**: Complete breakdown of each match including:
  - Match date and teams
  - Final score
  - Corners (team vs opponent)
  - Yellow and Red cards
  - Possession percentage
  - Shots and shots on target
  - Fouls and offsides
- **Filtering**: Filter matches by Home, Away, or All matches

## Project Structure

```
stats-analyst/
├── backend/
│   ├── app.py              # Flask backend with API endpoints
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Main HTML file
│   ├── index.js            # UI5 bootstrap
│   ├── view/
│   │   └── App.view.xml    # UI5 view definition
│   └── controller/
│       └── App.controller.js # UI5 controller logic
└── README.md
```

## Prerequisites

- Python 3.8 or higher
- pip (Python package manager)
- Modern web browser (Chrome, Firefox, Safari, Edge)

## Installation

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install Python dependencies:
```bash
pip install -r requirements.txt
```

### Frontend Setup

The frontend uses SAP UI5 from CDN, so no installation is required. Just ensure you have a web browser.

## Running the Application

### Step 1: Start the Backend Server

1. Navigate to the backend directory:
```bash
cd backend
```

2. Run the Flask server:
```bash
python app.py
```

The backend server will start on `http://localhost:5000`

### Step 2: Open the Frontend

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Open `index.html` in your web browser:
   - **Option 1**: Double-click the `index.html` file
   - **Option 2**: Use a local web server (recommended):
     ```bash
     # Using Python's built-in server
     python -m http.server 8080
     ```
     Then open `http://localhost:8080` in your browser

## Usage

1. **Search for a Team**:
   - Enter a soccer team name in the search field (e.g., "Barcelona", "Real Madrid", "Manchester United")
   - Click the "Search" button
   - Select your team from the results list

2. **View Statistics**:
   - The dashboard will display aggregated statistics for the last 10 matches
   - Scroll down to see detailed match-by-match breakdown
   - Use the filter buttons (All/Home/Away) to filter matches

3. **Analyze Data**:
   - **Corners**: Highlighted as the most valuable statistic
   - **Cards**: Yellow and red cards are prominently displayed
   - **Match Details**: Each row shows comprehensive statistics comparing team vs opponent

## API Endpoints

### Backend API

- `GET /api/health` - Health check endpoint
- `GET /api/search-team?name={team_name}` - Search for soccer teams
- `GET /api/team/{team_id}/matches` - Get team statistics and last matches

## Technologies Used

### Backend
- **Flask**: Python web framework
- **Flask-CORS**: Cross-Origin Resource Sharing support
- **sofascore-wrapper**: Python wrapper for SofaScore API

### Frontend
- **SAP UI5**: Enterprise-grade UI framework
- **OpenUI5**: Open-source version of SAP UI5
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Key Statistics Tracked

### Primary Focus (Most Valuable)
- **Corners**: Total corners won by the team

### Secondary Focus
- **Yellow Cards**: Disciplinary record
- **Red Cards**: Serious disciplinary issues

### Additional Metrics
- Possession percentage
- Total shots and shots on target
- Fouls committed
- Offsides

## Troubleshooting

### Backend Issues

**Error: Module not found**
```bash
pip install -r requirements.txt
```

**Error: Port 5000 already in use**
- Change the port in `backend/app.py`:
```python
app.run(debug=True, host='0.0.0.0', port=5001)
```
- Update the API_URL in `frontend/controller/App.controller.js`

### Frontend Issues

**CORS Error**
- Ensure the backend server is running
- Check that Flask-CORS is installed

**No teams found**
- Try different search terms
- Ensure you're searching for soccer/football teams only
- Check backend logs for API errors

**Statistics not loading**
- Check browser console for errors
- Verify backend server is running on port 5000
- Some teams may have limited match data available

## Notes

- The application fetches the last 10 matches for performance reasons
- Only soccer (football) teams are supported
- Match statistics depend on data availability from SofaScore
- The application requires an active internet connection to fetch data

## Future Enhancements

- Add charts and graphs for visual statistics
- Export statistics to CSV/PDF
- Compare multiple teams
- Historical data analysis
- Player-level statistics
- Live match tracking

## License

This project is for educational purposes.

## Support

For issues or questions, please check:
- SofaScore API documentation: https://pypi.org/project/sofascore-wrapper/
- SAP UI5 documentation: https://sdk.openui5.org/