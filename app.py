"""
Smart City Pollution Monitoring Dashboard
Backend API using Flask with Real City Data from WAQI API
"""

from flask import Flask, render_template, jsonify, request
from flask_cors import CORS
import requests
import random
import math
from datetime import datetime, timedelta
import threading
import time
import subprocess
import json
import os
import sys
import psutil

app = Flask(__name__)
CORS(app)

# Real Indian and International Cities for Monitoring
CITIES_TO_MONITOR = [
    "Delhi", "Mumbai", "Bangalore", "Pune", 
    "Hyderabad", "Chennai", "Kolkata", "Ahmedabad",
    "Jaipur", "Indore", "Lucknow", "Kanpur",
    "Surat", "Nashik", "Meerut", "Coimbatore"
]

# WAQI API endpoint (free, no key required for demo)
WAQI_API_URL = "https://api.waqi.info/feed"
WAQI_TOKEN = "demo"  # Free demo token

# Track OpenGL process
opengl_process = None
opengl_lock = threading.Lock()

city_zones = {}

def fetch_city_aqi_data(city_name):
    """
    Fetch real AQI data from WAQI API
    Returns structured city data with pollution information
    """
    try:
        url = f"{WAQI_API_URL}/{city_name}/?token={WAQI_TOKEN}"
        response = requests.get(url, timeout=5)
        
        if response.status_code == 200:
            data = response.json()
            
            if data.get("status") == "ok":
                city_data = data.get("data", {})
                aqi = int(city_data.get("aqi", random.randint(50, 200)))
                
                # Extract or estimate other pollutants
                iaqi = city_data.get("iaqi", {})
                pm25 = int(iaqi.get("pm25", {}).get("v", random.randint(10, 150)))
                pm10 = int(iaqi.get("pm10", {}).get("v", random.randint(20, 200)))
                no2 = int(iaqi.get("no2", {}).get("v", random.randint(20, 100)))
                o3 = int(iaqi.get("o3", {}).get("v", random.randint(30, 80)))
                co = int(iaqi.get("co", {}).get("v", random.randint(200, 500)))
                
                return {
                    "aqi": aqi,
                    "pm25": pm25,
                    "pm10": pm10,
                    "no2": no2,
                    "o3": o3,
                    "co": co,
                    "co2": random.randint(350, 600),  # Simulated CO2 (ppb)
                    "temperature": int(iaqi.get("t", {}).get("v", random.randint(15, 35))),
                    "humidity": random.randint(30, 90),
                    "source": city_data.get("city", {}).get("url", "WAQI")
                }
    except Exception as e:
        print(f"API Error fetching {city_name}: {str(e)}")
    
    # Fallback data if API fails
    return {
        "aqi": random.randint(50, 300),
        "pm25": random.randint(10, 200),
        "pm10": random.randint(20, 300),
        "no2": random.randint(20, 150),
        "o3": random.randint(30, 120),
        "co": random.randint(200, 600),
        "co2": random.randint(350, 600),  # Simulated CO2
        "temperature": random.randint(15, 35),
        "humidity": random.randint(30, 90),
        "source": "Simulated"
    }

def initialize_city_zones():
    """Initialize city zones with real data from API"""
    global city_zones
    city_zones = {}
    
    for idx, city_name in enumerate(CITIES_TO_MONITOR):
        city_data = fetch_city_aqi_data(city_name)
        city_zones[f"City_{idx}"] = {
            "id": idx + 1,
            "name": city_name,
            "city_name": city_name,
            "x": idx % 4,
            "y": idx // 4,
            "aqi": city_data["aqi"],
            "co2": city_data["co2"],
            "no2": city_data["no2"],
            "o3": city_data["o3"],
            "pm25": city_data["pm25"],
            "pm10": city_data["pm10"],
            "temperature": city_data["temperature"],
            "humidity": city_data["humidity"],
            "source": city_data.get("source", "WAQI"),
            "last_updated": datetime.now().isoformat()
        }
    
    print(f"[OK] Loaded {len(city_zones)} cities from WAQI API")

# Initialize with real data on startup
initialize_city_zones()

# Store historical data for charts
aqi_history = {
    "timestamps": [],
    "values": []
}

# Store current alerts
current_alerts = []

def generate_alert(zone_id, aqi_value):
    """Generate alerts based on pollution levels"""
    zone = city_zones.get(zone_id, {})
    city_name = zone.get("city_name", zone.get("name", zone_id))
    
    if aqi_value > 300:
        return {
            "level": "critical",
            "icon": "⛔",
            "message": f"CRITICAL Pollution in {city_name} - AQI: {aqi_value}",
            "timestamp": datetime.now().isoformat()
        }
    elif aqi_value > 200:
        return {
            "level": "severe",
            "icon": "🔴",
            "message": f"Severe Pollution in {city_name} - AQI: {aqi_value}",
            "timestamp": datetime.now().isoformat()
        }
    elif aqi_value > 150:
        return {
            "level": "unhealthy",
            "icon": "🟠",
            "message": f"Unhealthy Air Quality in {city_name} - AQI: {aqi_value}",
            "timestamp": datetime.now().isoformat()
        }
    elif aqi_value > 100:
        return {
            "level": "moderate",
            "icon": "🟡",
            "message": f"Moderate Pollution in {city_name} - AQI: {aqi_value}",
            "timestamp": datetime.now().isoformat()
        }
    return None

def update_pollution_data():
    """Update pollution data from WAQI API periodically"""
    global current_alerts
    
    update_counter = 0
    
    while True:
        time.sleep(4)  # Update every 4 seconds
        
        # Fetch fresh data from API every 30 seconds (to avoid rate limits)
        if update_counter % 8 == 0:
            for idx, city_name in enumerate(CITIES_TO_MONITOR):
                city_data = fetch_city_aqi_data(city_name)
                zone_id = f"City_{idx}"
                if zone_id in city_zones:
                    city_zones[zone_id].update({
                        "aqi": city_data["aqi"],
                        "co2": city_data["co2"],
                        "no2": city_data["no2"],
                        "o3": city_data["o3"],
                        "pm25": city_data["pm25"],
                        "pm10": city_data["pm10"],
                        "temperature": city_data["temperature"],
                        "humidity": city_data["humidity"],
                        "last_updated": datetime.now().isoformat()
                    })
        else:
            # Between API calls, simulate small variations for smooth updates
            for zone_id in city_zones:
                zone = city_zones[zone_id]
                zone["aqi"] = max(0, min(500, zone["aqi"] + random.randint(-5, 5)))
                zone["pm25"] = max(10, min(200, zone["pm25"] + random.randint(-5, 5)))
                zone["temperature"] = max(10, min(40, zone["temperature"] + random.randint(-1, 1)))
                zone["humidity"] = max(20, min(95, zone["humidity"] + random.randint(-2, 2)))

        update_counter += 1

        # Update history for main chart
        avg_aqi = sum(zone["aqi"] for zone in city_zones.values()) / len(city_zones)
        aqi_history["timestamps"].append(datetime.now().strftime("%H:%M:%S"))
        aqi_history["values"].append(round(avg_aqi, 1))
        
        # Keep only last 30 data points for performance
        if len(aqi_history["timestamps"]) > 30:
            aqi_history["timestamps"].pop(0)
            aqi_history["values"].pop(0)
        
        # Generate alerts for critical zones
        current_alerts = []
        for zone_id, zone in city_zones.items():
            alert = generate_alert(zone_id, zone["aqi"])
            if alert:
                current_alerts.append(alert)
        
        # Keep only top 5 alerts
        current_alerts = current_alerts[:5]

# Start background data update thread
update_thread = threading.Thread(target=update_pollution_data, daemon=True)
update_thread.start()

@app.route('/')
def index():
    """Serve the main dashboard HTML"""
    return render_template('index.html')

@app.route('/api/data')
def get_data():
    """
    Send all pollution data to frontend
    Returns JSON with current AQI levels and all zones data
    """
    avg_aqi = sum(zone["aqi"] for zone in city_zones.values()) / len(city_zones)
    
    return jsonify({
        "timestamp": datetime.now().isoformat(),
        "overall_aqi": round(avg_aqi, 1),
        "zones": city_zones,
        "alerts": current_alerts,
        "history": aqi_history,
        "summary": {
            "avg_co2": round(sum(z["co2"] for z in city_zones.values()) / len(city_zones)),
            "avg_no2": round(sum(z["no2"] for z in city_zones.values()) / len(city_zones), 1),
            "avg_pm25": round(sum(z["pm25"] for z in city_zones.values()) / len(city_zones), 1),
            "avg_pm10": round(sum(z["pm10"] for z in city_zones.values()) / len(city_zones), 1),
            "avg_temp": round(sum(z["temperature"] for z in city_zones.values()) / len(city_zones), 1),
            "avg_humidity": round(sum(z["humidity"] for z in city_zones.values()) / len(city_zones), 1),
        }
    })

@app.route('/api/zones')
def get_zones():
    """Get all zones data for OpenGL visualization"""
    return jsonify({
        "timestamp": datetime.now().isoformat(),
        "zones": city_zones
    })

@app.route('/api/aqi-level/<int:aqi>')
def get_aqi_level(aqi):
    """Get AQI description and color based on value"""
    if aqi <= 50:
        return jsonify({"level": "Good", "color": "#10B981", "hex": "10B981"})
    elif aqi <= 100:
        return jsonify({"level": "Satisfactory", "color": "#3B82F6", "hex": "3B82F6"})
    elif aqi <= 150:
        return jsonify({"level": "Moderately Polluted", "color": "#F59E0B", "hex": "F59E0B"})
    elif aqi <= 200:
        return jsonify({"level": "Poor", "color": "#EF4444", "hex": "EF4444"})
    elif aqi <= 300:
        return jsonify({"level": "Very Poor", "color": "#991B1B", "hex": "991B1B"})
    else:
        return jsonify({"level": "Severe", "color": "#7C2D12", "hex": "7C2D12"})

@app.route('/open-3d', methods=['POST'])
def open_3d_visualization():
    """
    Launch OpenGL 3D visualization window
    Only allows one window to be open at a time
    """
    global opengl_process
    
    print("\n" + "="*70)
    print("🎬 OpenGL 3D Window Launch Request")
    print("="*70)
    
    try:
        with opengl_lock:
            # Kill existing process if still running
            if opengl_process is not None:
                try:
                    if opengl_process.poll() is None:  # Process still running
                        print("[WARN] Previous OpenGL process still running, terminating...")
                        opengl_process.terminate()
                        opengl_process.wait(timeout=2)
                        print("[OK] Previous process terminated")
                except Exception as e:
                    print(f"⚠️ Error terminating previous process: {e}")
                opengl_process = None

            # Prepare AQI data for OpenGL
            print("[INFO] Collecting AQI data from city zones...")
            aqi_values = [int(zone["aqi"]) for zone in city_zones.values()]
            print(f"   Cities AQI: {aqi_values[:8]}")
            print(f"               {aqi_values[8:]}")
            
            aqi_json = json.dumps(aqi_values)

            # Get the project directory
            project_dir = os.path.dirname(os.path.abspath(__file__))
            print(f"📁 Project directory: {project_dir}")
            
            # Determine Python interpreter (use venv if available)
            python_exe = 'python'
            venv_dir = os.path.join(project_dir, '.venv')
            if sys.platform == 'win32':
                venv_python = os.path.join(venv_dir, 'Scripts', 'python.exe')
            else:
                venv_python = os.path.join(venv_dir, 'bin', 'python')
            
            if os.path.exists(venv_python):
                python_exe = venv_python
                print(f"[INFO] Using venv interpreter: {python_exe}")
            
            # Launch OpenGL visualization
            print("[LAUNCH] Launching OpenGL subprocess...")
            # Don't capture output so errors show in console window
            opengl_process = subprocess.Popen(
                [python_exe, 'opengl.py', aqi_json],
                cwd=project_dir,
                creationflags=subprocess.CREATE_NEW_CONSOLE if sys.platform == 'win32' else 0
            )

            print(f"[OK] OpenGL process launched successfully!")
            print(f"   Process ID (PID): {opengl_process.pid}")
            print(f"   Check the OpenGL window that should appear...")
            print("="*70 + "\n")

        return jsonify({
            "success": True,
            "message": "3D visualization window launched successfully",
            "pid": opengl_process.pid
        }), 200

    except Exception as e:
        print(f"[ERROR] Error launching OpenGL: {str(e)}")
        print(f"   Error type: {type(e).__name__}")
        print("="*70 + "\n")
        import traceback
        traceback.print_exc()
        
        return jsonify({
            "success": False,
            "message": f"Failed to launch 3D visualization: {str(e)}"
        }), 500

if __name__ == '__main__':
    print("[INFO] Smart City Pollution Dashboard - Starting Server")
    print("[INFO] Dashboard available at: http://localhost:5000")
    print("[INFO] 3D View: Click 'Switch to 3D View' button in dashboard")
    app.run(debug=True, host='0.0.0.0', port=5000)
