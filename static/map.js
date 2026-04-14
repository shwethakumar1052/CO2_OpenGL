/**
 * Interactive Pollution Map - Leaflet.js Implementation
 * Real-time AQI visualization with hover/click interactions
 * Gas filter support for multi-parameter visualization
 */

// ===== CITY COORDINATES =====
const CITY_COORDINATES = {
    "Delhi": { lat: 28.7041, lng: 77.1025 },
    "Mumbai": { lat: 19.0760, lng: 72.8777 },
    "Bangalore": { lat: 12.9716, lng: 77.5946 },
    "Pune": { lat: 18.5204, lng: 73.8567 },
    "Hyderabad": { lat: 17.3850, lng: 78.4867 },
    "Chennai": { lat: 13.0827, lng: 80.2707 },
    "Kolkata": { lat: 22.5726, lng: 88.3639 },
    "Ahmedabad": { lat: 23.0225, lng: 72.5714 },
    "Jaipur": { lat: 26.9124, lng: 75.7873 },
    "Indore": { lat: 22.7196, lng: 75.8577 },
    "Lucknow": { lat: 26.8467, lng: 80.9462 },
    "Kanpur": { lat: 26.4499, lng: 80.3319 },
    "Surat": { lat: 21.1702, lng: 72.8311 },
    "Nashik": { lat: 19.9975, lng: 73.7898 },
    "Meerut": { lat: 29.0122, lng: 77.7064 },
    "Coimbatore": { lat: 11.0081, lng: 76.9124 }
};

// ===== CONFIGURATION =====
const MAP_CONFIG = {
    center: [20.5937, 78.9629], // India center
    zoom: 5,
    updateInterval: 4000, // 4 seconds
    animationDuration: 300 // ms
};

// ===== AQI COLOR MAPPING =====
const AQI_COLORS = {
    good: "#10B981",        // Green
    moderate: "#F59E0B",    // Orange
    poor: "#EF4444",        // Red
    verePoor: "#991B1B",    // Dark Red
    severe: "#7C2D12"       // Dark Brown
};

const GAS_THRESHOLDS = {
    aqi: { low: 100, high: 200, colors: [AQI_COLORS.good, AQI_COLORS.moderate, AQI_COLORS.poor, AQI_COLORS.severe] },
    co2: { low: 400, high: 600, colors: [AQI_COLORS.good, AQI_COLORS.moderate, AQI_COLORS.poor, AQI_COLORS.severe] },
    no2: { low: 50, high: 100, colors: [AQI_COLORS.good, AQI_COLORS.moderate, AQI_COLORS.poor, AQI_COLORS.severe] },
    pm25: { low: 50, high: 150, colors: [AQI_COLORS.good, AQI_COLORS.moderate, AQI_COLORS.poor, AQI_COLORS.severe] },
    pm10: { low: 100, high: 250, colors: [AQI_COLORS.good, AQI_COLORS.moderate, AQI_COLORS.poor, AQI_COLORS.severe] }
};

// ===== GLOBAL STATE =====
let map = null;
let markers = {};
let cityData = {};
let currentFilter = "aqi";
let selectedCity = null;

// ===== UTILITY FUNCTIONS =====

/**
 * Get color based on value and filter type
 * CG Concept: Color mapping for data visualization
 */
function getColorForValue(value, filterType = "aqi") {
    const threshold = GAS_THRESHOLDS[filterType];
    if (!threshold) return AQI_COLORS.good;

    const normalized = (value - 0) / (threshold.high - 0);
    
    if (normalized <= 0.25) return threshold.colors[0];
    if (normalized <= 0.5) return threshold.colors[1];
    if (normalized <= 0.75) return threshold.colors[2];
    return threshold.colors[3];
}

/**
 * Get marker radius based on value
 */
function getMarkerRadius(value) {
    const normalized = Math.min(value / 300, 1);
    return 15 + (normalized * 25); // 15 to 40 pixels
}

/**
 * Get AQI status text
 */
function getAQIStatus(aqi) {
    if (aqi <= 50) return "Good";
    if (aqi <= 100) return "Moderate";
    if (aqi <= 150) return "Poor";
    if (aqi <= 200) return "Very Poor";
    if (aqi <= 300) return "Severe";
    return "Critical";
}

/**
 * Format number for display
 */
function formatNumber(num, decimals = 1) {
    return typeof num === 'number' ? num.toFixed(decimals) : '--';
}

// ===== SIDE PANEL MODULE =====

class SidePanel {
    constructor() {
        this.panel = document.getElementById('city-details-panel');
        this.closeBtn = document.querySelector('.panel-close');
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.close());
        }
        this.setupOutsideClickClose();
    }

    setupOutsideClickClose() {
        document.addEventListener('click', (e) => {
            if (this.isOpen && !this.panel.contains(e.target) && e.target.tagName !== 'BUTTON') {
                if (!e.target.closest('.leaflet-marker-pane')) {
                    this.close();
                }
            }
        });
    }

    get isOpen() {
        return this.panel && this.panel.classList.contains('open');
    }

    show(cityData) {
        if (!this.panel) return;

        const html = `
            <div class="panel-header">
                <div class="panel-title">
                    <h2>${cityData.name}</h2>
                    <span class="panel-status ${this.getStatusClass(cityData.aqi)}">${getAQIStatus(cityData.aqi)}</span>
                </div>
                <button class="panel-close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div class="panel-content">
                <!-- AQI Section -->
                <div class="panel-section">
                    <h3>Air Quality Index</h3>
                    <div class="aqi-big-display">
                        <div class="aqi-circle" style="border-color: ${getColorForValue(cityData.aqi, 'aqi')};">
                            <span class="aqi-big-value">${cityData.aqi}</span>
                        </div>
                        <div class="aqi-text">
                            <p>${getAQIStatus(cityData.aqi)}</p>
                            <small>Last updated: ${new Date(cityData.last_updated).toLocaleTimeString()}</small>
                        </div>
                    </div>
                </div>

                <!-- Gas Levels -->
                <div class="panel-section">
                    <h3>Pollutant Levels</h3>
                    <div class="gas-grid">
                        <div class="gas-item">
                            <span class="gas-label">CO₂</span>
                            <span class="gas-value">${formatNumber(cityData.co2)}</span>
                            <small>ppm</small>
                        </div>
                        <div class="gas-item">
                            <span class="gas-label">NO₂</span>
                            <span class="gas-value">${formatNumber(cityData.no2)}</span>
                            <small>µg/m³</small>
                        </div>
                        <div class="gas-item">
                            <span class="gas-label">PM2.5</span>
                            <span class="gas-value">${formatNumber(cityData.pm25)}</span>
                            <small>µg/m³</small>
                        </div>
                        <div class="gas-item">
                            <span class="gas-label">PM10</span>
                            <span class="gas-value">${formatNumber(cityData.pm10)}</span>
                            <small>µg/m³</small>
                        </div>
                    </div>
                </div>

                <!-- Environmental Data -->
                <div class="panel-section">
                    <h3>Environmental Data</h3>
                    <div class="env-grid">
                        <div class="env-item">
                            <i class="fas fa-thermometer-half"></i>
                            <span>${formatNumber(cityData.temperature)}°C</span>
                            <small>Temperature</small>
                        </div>
                        <div class="env-item">
                            <i class="fas fa-droplet"></i>
                            <span>${formatNumber(cityData.humidity)}%</span>
                            <small>Humidity</small>
                        </div>
                    </div>
                </div>

                <!-- Mini Chart -->
                <div class="panel-section">
                    <h3>AQI Trend (This City)</h3>
                    <canvas id="city-mini-chart" width="100" height="50"></canvas>
                </div>
            </div>
        `;

        this.panel.innerHTML = html;
        this.panel.classList.add('open');
        this.closeBtn = this.panel.querySelector('.panel-close');
        this.closeBtn.addEventListener('click', () => this.close());
        
        // Draw mini chart
        this.drawMiniChart(cityData);
    }

    drawMiniChart(cityData) {
        const canvas = document.getElementById('city-mini-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;
        
        // Clear
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(0, 0, width, height);

        // Draw simple trend line (would be enhanced with real data)
        const data = [
            cityData.aqi * 0.95,
            cityData.aqi * 0.98,
            cityData.aqi,
            cityData.aqi * 1.02,
            cityData.aqi * 1.01
        ];

        ctx.strokeStyle = getColorForValue(cityData.aqi, 'aqi');
        ctx.lineWidth = 2;
        ctx.beginPath();

        data.forEach((value, i) => {
            const x = (i / (data.length - 1)) * width;
            const y = height - (value / 300) * height;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });

        ctx.stroke();
    }

    getStatusClass(aqi) {
        if (aqi <= 50) return 'status-good';
        if (aqi <= 100) return 'status-moderate';
        if (aqi <= 150) return 'status-poor';
        if (aqi <= 200) return 'status-very-poor';
        return 'status-severe';
    }

    close() {
        if (this.panel) {
            this.panel.classList.remove('open');
            selectedCity = null;
        }
    }
}

// ===== MARKER MANAGEMENT =====

/**
 * Create or update a marker for a city
 */
function createMarker(cityName, data) {
    const coords = CITY_COORDINATES[cityName];
    if (!coords) return;

    const color = getColorForValue(data[currentFilter], currentFilter);
    const radius = getMarkerRadius(data[currentFilter]);

    // Remove existing marker if present
    if (markers[cityName]) {
        map.removeLayer(markers[cityName]);
    }

    // Create circle marker
    const marker = L.circleMarker([coords.lat, coords.lng], {
        radius: radius / 10, // Convert pixels to Leaflet radius
        fillColor: color,
        color: color,
        weight: 2,
        opacity: 1,
        fillOpacity: 0.7,
        className: `city-marker city-marker-${cityName.toLowerCase().replace(/\s+/g, '-')}`
    });

    // Bind tooltip as HTML
    marker.bindTooltip(
        `<div class="marker-tooltip"><strong>${cityName}</strong><br/>${currentFilter.toUpperCase()}: ${formatNumber(data[currentFilter])}</div>`,
        { permanent: false, direction: 'top', offset: [0, -15] }
    );

    // Hover effects
    marker.on('mouseover', function() {
        this.setStyle({
            radius: radius / 8,
            weight: 3,
            opacity: 1,
            fillOpacity: 0.9
        });
        this.openTooltip();
    });

    marker.on('mouseout', function() {
        this.setStyle({
            radius: radius / 10,
            weight: 2,
            opacity: 1,
            fillOpacity: 0.7
        });
    });

    // Click to show details
    marker.on('click', function() {
        selectedCity = cityName;
        sidePanel.show(cityData[cityName]);
    });

    marker.addTo(map);
    markers[cityName] = marker;
}

/**
 * Update all markers with new data
 */
function updateMarkers(newData) {
    cityData = newData;
    
    for (const [cityName, data] of Object.entries(newData)) {
        createMarker(cityName, data);
    }
}

// ===== FILTER SYSTEM =====

/**
 * Change the visualization filter
 */
function setFilter(filterType) {
    currentFilter = filterType;
    
    // Update UI
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-filter="${filterType}"]`).classList.add('active');

    // Update legend
    updateLegend(filterType);

    // Re-render all markers
    updateMarkers(cityData);
}

/**
 * Update legend based on selected filter
 */
function updateLegend(filterType) {
    const legend = document.getElementById('map-legend');
    if (!legend) return;

    const threshold = GAS_THRESHOLDS[filterType];
    const labels = [`< ${threshold.low}`, `${threshold.low}-${threshold.high}`, `> ${threshold.high}`, 'Critical'];
    const colors = threshold.colors;

    let html = `<h4>${filterType.toUpperCase()} Levels</h4>`;
    colors.forEach((color, i) => {
        html += `
            <div class="legend-item">
                <span class="legend-color" style="background: ${color};"></span>
                <span>${labels[i]}</span>
            </div>
        `;
    });

    legend.innerHTML = html;
}

// ===== DATA FETCHING =====

/**
 * Fetch data from Flask API
 */
async function fetchData() {
    try {
        const response = await fetch('/api/data');
        if (!response.ok) throw new Error('API error');
        
        const data = await response.json();
        const zonesData = {};

        // Convert zones to city format
        for (const [zoneId, zone] of Object.entries(data.zones)) {
            zonesData[zone.city_name || zone.name] = {
                aqi: zone.aqi,
                co2: zone.co2,
                no2: zone.no2,
                pm25: zone.pm25,
                pm10: zone.pm10,
                temperature: zone.temperature,
                humidity: zone.humidity,
                name: zone.city_name || zone.name,
                last_updated: zone.last_updated
            };
        }

        updateMarkers(zonesData);
        updateConnectionStatus(true);
    } catch (error) {
        console.error('Failed to fetch data:', error);
        updateConnectionStatus(false);
    }
}

/**
 * Update connection status indicator
 */
function updateConnectionStatus(isConnected) {
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.getElementById('connection-status');
    
    if (statusDot) {
        statusDot.style.backgroundColor = isConnected ? '#10B981' : '#EF4444';
    }
    if (statusText) {
        statusText.textContent = isConnected ? 'Live' : 'Offline';
    }
}

// ===== MAP INITIALIZATION =====

let sidePanel = null;

function initializeMap() {
    // Create map
    map = L.map('map-container').setView(MAP_CONFIG.center, MAP_CONFIG.zoom);

    // Add tile layer (dark theme)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '© OpenStreetMap contributors © CARTO',
        maxZoom: 19,
        opacity: 0.95
    }).addTo(map);

    // Initialize side panel
    sidePanel = new SidePanel();

    // Fetch initial data
    fetchData();

    // Set up periodic updates
    setInterval(fetchData, MAP_CONFIG.updateInterval);

    // Set up filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const filterType = this.getAttribute('data-filter');
            setFilter(filterType);
        });
    });

    // Initialize legend
    updateLegend('aqi');

    // Add glow effect styles dynamically
    addGlowStyleSheet();
}

/**
 * Add CSS for pulsing glow effect on high pollution
 */
function addGlowStyleSheet() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes pulse-glow {
            0%, 100% {
                filter: drop-shadow(0 0 5px rgba(239, 68, 68, 0.6));
            }
            50% {
                filter: drop-shadow(0 0 15px rgba(239, 68, 68, 1));
            }
        }

        .city-marker.pulse {
            animation: pulse-glow 2s infinite;
        }

        /* High pollution pulsing effect */
        .map-container .leaflet-marker-pane .leaflet-marker-icon {
            transition: all 0.3s ease;
        }
    `;
    document.head.appendChild(style);
}

// ===== INITIALIZATION TRIGGER =====

document.addEventListener('DOMContentLoaded', function() {
    initializeMap();
});

// ===== EXPORT FUNCTIONS =====

window.pollutionMap = {
    setFilter,
    fetchData,
    initializeMap
};
