/**
 * SMART CITY POLLUTION DASHBOARD - JavaScript
 * Handles API calls, data visualization, and real-time updates
 */

// Configuration
const CONFIG = {
    API_URL: 'http://localhost:5000',
    UPDATE_INTERVAL: 4000, // 4 seconds
    CHART_UPDATE_INTERVAL: 5000, // 5 seconds
    CITY_GRID_SIZE: 4, // 4x4 grid
};

// Global state
let dashboardState = {
    currentAQI: 0,
    currentData: null,
    isDarkMode: true,
    trendChart: null,
    gasChart: null,
    updateTimer: null,
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('🌍 Initializing Smart City Pollution Dashboard...');
    initializeTheme();
    setupEventListeners();
    createCityGrid();
    initializeCharts();
    fetchAndUpdateDashboard();
    startAutoUpdate();
});

// ===== THEME MANAGEMENT =====
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    dashboardState.isDarkMode = savedTheme === 'dark';
    applyTheme();
}

function applyTheme() {
    const body = document.body;
    if (dashboardState.isDarkMode) {
        body.classList.remove('light-mode');
        document.getElementById('theme-toggle').innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        body.classList.add('light-mode');
        document.getElementById('theme-toggle').innerHTML = '<i class="fas fa-moon"></i>';
    }
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

    // Window resize for responsive
    window.addEventListener('resize', debounce(() => {
        if (dashboardState.trendChart) {
            dashboardState.trendChart.resize();
        }
        if (dashboardState.gasChart) {
            dashboardState.gasChart.resize();
        }
    }, 300));
}

function toggleTheme() {
    dashboardState.isDarkMode = !dashboardState.isDarkMode;
    localStorage.setItem('theme', dashboardState.isDarkMode ? 'dark' : 'light');
    applyTheme();
}

// ===== API CALLS =====
async function fetchDashboardData() {
    try {
        const response = await fetch(`${CONFIG.API_URL}/api/data`);
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('❌ Error fetching dashboard data:', error);
        updateConnectionStatus(false);
        return null;
    }
}

async function fetchZonesData() {
    try {
        const response = await fetch(`${CONFIG.API_URL}/api/zones`);
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('❌ Error fetching zones data:', error);
        return null;
    }
}

// ===== MAIN UPDATE FUNCTION =====
async function fetchAndUpdateDashboard() {
    const data = await fetchDashboardData();
    
    if (!data) {
        console.warn('⚠️ No data received');
        return;
    }

    dashboardState.currentData = data;
    updateConnectionStatus(true);
    hideLoading();

    // Update all components
    updateAQICard(data.overall_aqi);
    updateGasCards(data.summary);
    updateTemperatureHumidity(data.summary);
    updateCityGrid(data.zones);
    updateAlertsPanel(data.alerts);
    updateCharts(data.history);
    updatePredictions();
}

// ===== AQI CARD UPDATE =====
function updateAQICard(aqi) {
    const aqi_value = document.getElementById('aqi-value');
    const aqi_status = document.getElementById('aqi-status');
    const aqi_description = document.getElementById('aqi-description');
    
    // Animate number
    animateNumber(aqi_value, dashboardState.currentAQI, aqi);
    dashboardState.currentAQI = aqi;

    // Determine status
    let status = '';
    let description = '';
    
    if (aqi <= 50) {
        status = 'Good';
        description = '✅ Air quality is satisfactory';
    } else if (aqi <= 100) {
        status = 'Satisfactory';
        description = '👍 Air quality is acceptable';
    } else if (aqi <= 150) {
        status = 'Moderate';
        description = '⚠️ Members of vulnerable groups affected';
    } else if (aqi <= 200) {
        status = 'Poor';
        description = '🚨 General public has effects';
    } else if (aqi <= 300) {
        status = 'Very Poor';
        description = '❌ Widespread health effects';
    } else {
        status = 'Severe';
        description = '🛑 Emergency conditions';
    }

    aqi_status.textContent = status;
    aqi_description.textContent = description;

    // Change color based on AQI
    const circle = document.querySelector('.aqi-circle');
    if (circle) {
        const color = getAQIColor(aqi);
        circle.style.borderColor = color;
    }
}

// ===== GAS AND ENVIRONMENTAL CARDS UPDATE =====
function updateGasCards(summary) {
    updateCard('co2', summary.avg_co2, 800, 'ppm');
    updateCard('no2', summary.avg_no2, 150, 'µg/m³');
    updateCard('pm25', summary.avg_pm25, 200, 'µg/m³');
    updateCard('pm10', summary.avg_pm10, 300, 'µg/m³');
}

function updateTemperatureHumidity(summary) {
    const tempValue = document.getElementById('temp-value');
    const humidityValue = document.getElementById('humidity-value');

    animateNumber(tempValue, parseFloat(tempValue.textContent) || 0, summary.avg_temp);
    animateNumber(humidityValue, parseFloat(humidityValue.textContent) || 0, summary.avg_humidity);

    // Update progress bars
    const humidityProgress = document.getElementById('humidity-progress');
    if (humidityProgress) {
        const progressPercent = (summary.avg_humidity / 100) * 100;
        humidityProgress.style.setProperty('--progress', `${progressPercent}%`);
    }
}

function updateCard(id, value, max, unit) {
    const cardValue = document.getElementById(`${id}-value`);
    const progressBar = document.getElementById(`${id}-progress`);

    if (cardValue) {
        animateNumber(cardValue, parseFloat(cardValue.textContent) || 0, value, 1);
    }

    if (progressBar) {
        const progressPercent = (value / max) * 100;
        progressBar.style.setProperty('--progress', `${Math.min(progressPercent, 100)}%`);
    }
}

// ===== CITY GRID =====
function createCityGrid() {
    const gridElement = document.getElementById('city-grid');
    gridElement.innerHTML = '';

    for (let i = 1; i <= 16; i++) {
        const zoneCard = document.createElement('div');
        zoneCard.className = 'zone-card';
        zoneCard.id = `zone-${i}`;
        zoneCard.innerHTML = `
            <div class="zone-name">Zone ${i}</div>
            <div class="zone-aqi">--</div>
            <div class="zone-status">--</div>
        `;
        gridElement.appendChild(zoneCard);
    }
}

function updateCityGrid(zones) {
    Object.entries(zones).forEach(([zoneId, zone]) => {
        const zoneCard = document.getElementById(`zone-${zone.id}`);
        if (zoneCard) {
            const color = getAQIColor(zone.aqi);
            zoneCard.style.backgroundColor = color;
            zoneCard.style.boxShadow = `0 0 20px ${color}80`;

            // Update values with city name
            const nameElement = zoneCard.querySelector('.zone-name');
            const aqiElement = zoneCard.querySelector('.zone-aqi');
            const statusElement = zoneCard.querySelector('.zone-status');

            if (nameElement) {
                nameElement.textContent = zone.city_name || zone.name || `Zone ${zone.id}`;
            }
            if (aqiElement) {
                aqiElement.textContent = zone.aqi;
            }
            if (statusElement) {
                statusElement.textContent = getAQIStatusShort(zone.aqi);
            }
        }
    });
}

// ===== ALERTS PANEL =====
function updateAlertsPanel(alerts) {
    const alertsContainer = document.getElementById('alerts-container');
    const alertCount = document.getElementById('alert-count');

    alertCount.textContent = alerts.length;

    if (alerts.length === 0) {
        alertsContainer.innerHTML = `
            <div class="no-alerts">
                <i class="fas fa-check-circle"></i>
                <p>No critical alerts at the moment</p>
            </div>
        `;
        return;
    }

    alertsContainer.innerHTML = alerts.map(alert => {
        const icon = getAlertIcon(alert.level);
        const time = new Date(alert.timestamp).toLocaleTimeString();

        return `
            <div class="alert-item ${alert.level}">
                <div class="alert-message">
                    <div class="alert-icon">${alert.icon}</div>
                    <div class="alert-content">
                        <div class="alert-text">${alert.message}</div>
                        <div class="alert-time">${time}</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ===== CHARTS =====
function initializeCharts() {
    // AQI Trend Chart
    const trendElement = document.getElementById('aqi-trend-chart');
    if (!trendElement) {
        console.warn('Trend chart canvas not found');
        return;
    }
    const trendCtx = trendElement.getContext('2d');
    dashboardState.trendChart = new Chart(trendCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Average AQI',
                data: [],
                borderColor: '#06B6D4',
                backgroundColor: 'rgba(6, 182, 212, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointBackgroundColor: '#06B6D4',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointHoverRadius: 7,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false,
                },
                filler: {
                    propagate: true,
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 400,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false,
                    },
                    ticks: {
                        color: '#CBD5E1',
                    }
                },
                x: {
                    grid: {
                        display: false,
                    },
                    ticks: {
                        color: '#CBD5E1',
                    }
                }
            }
        }
    });

    // Gas Levels Chart
    const gasElement = document.getElementById('gas-levels-chart');
    if (!gasElement) {
        console.warn('Gas levels chart canvas not found');
        return;
    }
    const gasCtx = gasElement.getContext('2d');
    dashboardState.gasChart = new Chart(gasCtx, {
        type: 'bar',
        data: {
            labels: ['CO₂', 'NO₂', 'PM2.5', 'PM10'],
            datasets: [{
                label: 'Current Levels',
                data: [0, 0, 0, 0],
                backgroundColor: [
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(245, 158, 11, 0.8)',
                    'rgba(239, 68, 68, 0.8)',
                    'rgba(168, 85, 247, 0.8)',
                ],
                borderRadius: 8,
                borderSkipped: false,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false,
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        drawBorder: false,
                    },
                    ticks: {
                        color: '#CBD5E1',
                    }
                },
                x: {
                    grid: {
                        display: false,
                    },
                    ticks: {
                        color: '#CBD5E1',
                    }
                }
            }
        }
    });
}

function updateCharts(history) {
    if (!dashboardState.trendChart || !dashboardState.gasChart) return;

    // Update trend chart
    dashboardState.trendChart.data.labels = history.timestamps || [];
    dashboardState.trendChart.data.datasets[0].data = history.values || [];
    dashboardState.trendChart.update();

    // Update gas levels chart
    if (dashboardState.currentData && dashboardState.currentData.summary) {
        const summary = dashboardState.currentData.summary;
        dashboardState.gasChart.data.datasets[0].data = [
            summary.avg_co2,
            summary.avg_no2,
            summary.avg_pm25,
            summary.avg_pm10,
        ];
        dashboardState.gasChart.update();
    }
}

// ===== PREDICTIONS =====
function updatePredictions() {
    // Generate dummy predictions based on current AQI
    const currentAQI = dashboardState.currentAQI;
    const predictions = generatePredictions(currentAQI);

    for (let i = 1; i <= 4; i++) {
        const valueElement = document.getElementById(`pred-${i}h`);
        const statusElement = document.getElementById(`pred-${i}h-status`);

        if (valueElement && predictions[i - 1]) {
            const predValue = predictions[i - 1];
            valueElement.textContent = Math.round(predValue);
            statusElement.textContent = getAQIStatusShort(predValue);
        }
    }
}

function generatePredictions(currentAQI) {
    // Simple prediction logic: AQI might increase or decrease slightly
    const predictions = [];
    let trend = currentAQI > 150 ? -5 : 2; // Try to improve if high, worsen if ok

    for (let i = 0; i < 4; i++) {
        let predicted = currentAQI + trend * (i + 1);
        predicted = Math.max(0, Math.min(400, predicted)); // Clamp between 0-400
        predictions.push(predicted + (Math.random() - 0.5) * 30); // Add some randomness
    }

    return predictions;
}

// ===== UTILITY FUNCTIONS =====
function getAQIColor(aqi) {
    if (aqi <= 50) return '#10B981'; // Green - Good
    if (aqi <= 100) return '#3B82F6'; // Blue - Fair
    if (aqi <= 150) return '#F59E0B'; // Amber - Moderate
    if (aqi <= 200) return '#EF4444'; // Red - Poor
    if (aqi <= 300) return '#DC2626'; // Dark Red - Very Poor
    return '#7C2D12'; // Brown - Severe
}

function getAQIStatus(aqi) {
    if (aqi <= 50) return 'Good ✅';
    if (aqi <= 100) return 'Satisfactory 👍';
    if (aqi <= 150) return 'Moderately Polluted ⚠️';
    if (aqi <= 200) return 'Poor 🚨';
    if (aqi <= 300) return 'Very Poor ❌';
    return 'Severe 🛑';
}

function getAQIStatusShort(aqi) {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Fair';
    if (aqi <= 150) return 'Moderate';
    if (aqi <= 200) return 'Poor';
    if (aqi <= 300) return 'V.Poor';
    return 'Severe';
}

function getAlertIcon(level) {
    const icons = {
        'critical': '⛔',
        'severe': '🔴',
        'unhealthy': '🟠',
        'moderate': '🟡',
    };
    return icons[level] || '⚠️';
}

function animateNumber(element, from, to, decimals = 0) {
    const duration = 600;
    const start = Date.now();

    function update() {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const current = from + (to - from) * progress;

        if (decimals === 0) {
            element.textContent = Math.round(current);
        } else {
            element.textContent = current.toFixed(decimals);
        }

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    update();
}

function updateConnectionStatus(connected) {
    const statusDot = document.querySelector('.status-dot');
    const connectionStatus = document.getElementById('connection-status');

    if (connected) {
        statusDot.style.background = '#10B981';
        connectionStatus.textContent = 'Live';
    } else {
        statusDot.style.background = '#EF4444';
        connectionStatus.textContent = 'Offline';
    }
}

function hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    overlay.classList.add('hidden');
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===== AUTO UPDATE =====
function startAutoUpdate() {
    // Initial update
    fetchAndUpdateDashboard();

    // Set up interval
    dashboardState.updateTimer = setInterval(() => {
        fetchAndUpdateDashboard();
    }, CONFIG.UPDATE_INTERVAL);
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (dashboardState.updateTimer) {
        clearInterval(dashboardState.updateTimer);
    }
});

console.log('✅ Dashboard initialized successfully!');
