/**
 * ENHANCED DASHBOARD ENHANCEMENTS
 * Premium animations, gradient classes, and advanced effects
 */

// Extend existing functions with premium enhancements

// ===== ENHANCED AQI GRADIENT CLASS MAPPING =====
function getAQIGradientClass(aqi) {
    if (aqi <= 50) return 'zone-aqi-good';
    if (aqi <= 100) return 'zone-aqi-moderate';
    if (aqi <= 150) return 'zone-aqi-poor';
    if (aqi <= 200) return 'zone-aqi-very-poor';
    return 'zone-aqi-severe';
}

// ===== ENHANCED NUMBER ANIMATION WITH EASING =====
function animateNumberPremium(element, from, to, decimals = 0, duration = 600) {
    const start = Date.now();
    const difference = to - from;

    // Cubic ease-out function for smooth animation
    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    function update() {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeOutCubic(progress);
        const current = from + difference * eased;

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

// ===== OVERRIDE updateCityGrid WITH GRADIENT CLASSES =====
const originalUpdateCityGrid = window.updateCityGrid;
window.updateCityGrid = function(zones) {
    Object.entries(zones).forEach(([zoneId, zone]) => {
        const zoneCard = document.getElementById(`zone-${zone.id}`);
        if (zoneCard) {
            // Remove old gradient classes
            zoneCard.classList.remove(
                'zone-aqi-good',
                'zone-aqi-moderate',
                'zone-aqi-poor',
                'zone-aqi-very-poor',
                'zone-aqi-severe'
            );

            // Add new gradient class
            const gradientClass = getAQIGradientClass(zone.aqi);
            zoneCard.classList.add(gradientClass);

            // Update values with city name
            const nameElement = zoneCard.querySelector('.zone-name');
            const aqiElement = zoneCard.querySelector('.zone-aqi');
            const statusElement = zoneCard.querySelector('.zone-status');

            if (nameElement) {
                nameElement.textContent = zone.city_name || zone.name || `Zone ${zone.id}`;
            }
            if (aqiElement) {
                // Animate the AQI number
                const currentAQI = parseInt(aqiElement.textContent) || 0;
                animateNumberPremium(aqiElement, currentAQI, zone.aqi, 0, 400);
            }
            if (statusElement) {
                statusElement.textContent = getAQIStatusShort(zone.aqi);
            }
        }
    });
};

// ===== ENHANCED CHART STYLING WITH GRADIENTS =====
function createGradientChartData(labels, values, color) {
    return {
        labels: labels,
        datasets: [
            {
                label: 'AQI Trend',
                data: values,
                borderColor: color,
                backgroundColor: `${color}20`, // 20% opacity
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: color,
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointHoverRadius: 6,
                pointHoverBackgroundColor: `${color}`,
                pointHoverBorderColor: '#ffffff',
                pointHoverBorderWidth: 3,
            },
        ],
    };
}

// ===== ENHANCED ALERT DISPLAY WITH ICONS =====
function createAlertElement(alert) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert-item ${alert.level}`;
    alertDiv.innerHTML = `
        <div class="alert-message">
            <div class="alert-icon">${alert.icon}</div>
            <div class="alert-content">
                <div class="alert-text">${alert.message}</div>
                <div class="alert-time">${new Date(alert.timestamp).toLocaleTimeString()}</div>
            </div>
        </div>
    `;
    return alertDiv;
}

// ===== OVERRIDE updateAlertsPanel WITH ENHANCED STYLING =====
const originalUpdateAlertsPanel = window.updateAlertsPanel;
window.updateAlertsPanel = function(alerts) {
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

    alertsContainer.innerHTML = '';
    alerts.forEach((alert, index) => {
        const alertElement = createAlertElement(alert);
        alertElement.style.animation = `slideInLeft 0.3s ease-out ${index * 0.1}s both`;
        alertsContainer.appendChild(alertElement);
    });
};

// ===== ENHANCED PREDICTION CARDS WITH GLOW =====
function updatePredictionsPremium(predictions) {
    const container = document.getElementById('prediction-cards');
    if (!container) return;

    container.innerHTML = '';
    predictions.forEach((pred, index) => {
        const card = document.createElement('div');
        card.className = 'prediction-card glow-hover';
        card.style.animation = `slideInUp 0.5s ease-out ${index * 0.1}s both`;
        card.innerHTML = `
            <div class="prediction-time">${pred.time}</div>
            <div class="prediction-value">${pred.aqi}</div>
            <div class="prediction-status">${getAQIStatusShort(pred.aqi)}</div>
        `;
        container.appendChild(card);
    });
}

// ===== SMOOTH PAGE TRANSITIONS =====
function applyPageTransition() {
    const dashboard = document.querySelector('.dashboard');
    if (dashboard) {
        dashboard.classList.add('page-transition');
    }
}

// ===== ENHANCED LOADING STATE =====
function showLoadingAnimation() {
    const loader = document.getElementById('aqi-loader');
    if (loader) {
        loader.classList.add('refresh-loader');
    }
}

function hideLoadingAnimation() {
    const loader = document.getElementById('aqi-loader');
    if (loader) {
        loader.classList.remove('refresh-loader');
    }
}

// ===== ENHANCED CHART INITIALIZATION WITH GRADIENTS =====
function initializeChartsEnhanced() {
    // Ensure Chart.js defaults are set for premium styling
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js not loaded yet');
        return;
    }

    // Set default chart options for premium look
    Chart.defaults.color = 'rgba(241, 245, 249, 0.7)';
    Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';
    Chart.defaults.font.family = "'Segoe UI', 'Roboto', sans-serif";
    Chart.defaults.font.weight = '500';

    // Charts are initialized in script.js with proper configurations
    // This function just ensures Chart defaults are set globally
}

// ===== INITIALIZE PREMIUM FEATURES ON LOAD =====
document.addEventListener('DOMContentLoaded', () => {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyPageTransition);
    } else {
        applyPageTransition();
    }

    // Initialize enhanced charts after a short delay
    setTimeout(() => {
        initializeChartsEnhanced();
    }, 100);
});

// ===== EXPORT FUNCTIONS FOR USE IN MAIN SCRIPT =====
window.getAQIGradientClass = getAQIGradientClass;
window.animateNumberPremium = animateNumberPremium;
window.createAlertElement = createAlertElement;
window.updatePredictionsPremium = updatePredictionsPremium;
window.showLoadingAnimation = showLoadingAnimation;
window.hideLoadingAnimation = hideLoadingAnimation;
