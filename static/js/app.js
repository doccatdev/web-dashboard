// ===================================
// CHART CONFIGURATION
// ===================================
const ctx = document.getElementById('moistureChart').getContext('2d');
const maxPoints = 30;
let labels = [];
let dataPoints = [];
let chartType = 'line';

// Chart.js Configuration
const chartConfig = {
  type: chartType,
  data: {
    labels: labels,
    datasets: [{
      label: 'Moisture Level',
      data: dataPoints,
      borderColor: '#3b82f6',
      backgroundColor: function (context) {
        const chart = context.chart;
        const { ctx, chartArea } = chart;
        if (!chartArea) return null;

        const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.0)');
        gradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.2)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0.4)');
        return gradient;
      },
      fill: true,
      tension: 0.4,
      borderWidth: 3,
      pointRadius: 4,
      pointHoverRadius: 6,
      pointBackgroundColor: '#3b82f6',
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointHoverBackgroundColor: '#3b82f6',
      pointHoverBorderColor: '#fff',
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 750,
      easing: 'easeInOutQuart'
    },
    interaction: {
      intersect: false,
      mode: 'index'
    },
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        titleColor: '#f1f5f9',
        bodyColor: '#cbd5e1',
        borderColor: 'rgba(59, 130, 246, 0.5)',
        borderWidth: 1,
        padding: 12,
        displayColors: false,
        callbacks: {
          label: function (context) {
            return 'Moisture: ' + context.parsed.y + ' units';
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(255, 255, 255, 0.05)',
          drawBorder: false
        },
        ticks: {
          color: '#94a3b8',
          font: {
            size: 12
          }
        }
      },
      x: {
        grid: {
          display: false,
          drawBorder: false
        },
        ticks: {
          color: '#94a3b8',
          font: {
            size: 11
          },
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 10
        }
      }
    }
  }
};

const chart = new Chart(ctx, chartConfig);

// ===================================
// ACTIVITY LOG
// ===================================
const activityList = document.getElementById('activityList');
const maxActivities = 10;
let activities = [];

function addActivity(message, type = 'info') {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const activity = {
    message,
    type,
    time: timeStr,
    timestamp: now.getTime()
  };

  activities.unshift(activity);
  if (activities.length > maxActivities) {
    activities.pop();
  }

  renderActivities();
  updateActivityBadge();
}

function renderActivities() {
  activityList.innerHTML = '';

  activities.forEach(activity => {
    const item = document.createElement('div');
    item.className = 'activity-item';

    let iconClass = 'fa-circle-info';
    let iconColor = '#3b82f6';

    if (activity.type === 'success') {
      iconClass = 'fa-circle-check';
      iconColor = '#10b981';
    } else if (activity.type === 'warning') {
      iconClass = 'fa-triangle-exclamation';
      iconColor = '#f59e0b';
    } else if (activity.type === 'error') {
      iconClass = 'fa-circle-xmark';
      iconColor = '#ef4444';
    }

    item.innerHTML = `
      <div class="activity-icon" style="background: linear-gradient(135deg, ${iconColor}, ${iconColor}dd);">
        <i class="fas ${iconClass}"></i>
      </div>
      <div class="activity-content">
        <p>${activity.message}</p>
        <span class="activity-time">${activity.time}</span>
      </div>
    `;

    activityList.appendChild(item);
  });
}

// Clear log button
document.getElementById('clearLog').addEventListener('click', () => {
  activities = [];
  renderActivities();
  addActivity('Activity log cleared', 'info');
});

// ===================================
// UI UPDATE FUNCTIONS
// ===================================
function updateUI(payload) {
  const moistureEl = document.getElementById('moistureValue');
  const pumpEl = document.getElementById('pumpValue');
  const headerLastUpdate = document.getElementById('headerLastUpdate');
  const dataPointsEl = document.getElementById('dataPoints');

  const moisture = payload.moisture;
  const pump = payload.pump;
  const ts = payload.sensor_ts || payload.status_ts || payload.server_ts;

  // Update moisture value
  if (moisture !== null && moisture !== undefined) {
    moistureEl.textContent = moisture;
    updateMoistureBar(moisture);
    updateMoistureStatus(moisture);
  } else {
    moistureEl.textContent = '—';
  }

  // Update pump status
  if (pump !== null && pump !== undefined) {
    pumpEl.textContent = pump;
    updatePumpIndicator(pump);
    updatePumpInfo(pump);
  } else {
    pumpEl.textContent = '—';
  }

  // Update timestamp
  if (ts) {
    const date = new Date(ts * 1000);
    headerLastUpdate.textContent = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  // Update chart
  if (moisture !== null && moisture !== undefined) {
    const label = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    labels.push(label);
    dataPoints.push(moisture);

    if (labels.length > maxPoints) {
      labels.shift();
      dataPoints.shift();
    }

    chart.update('none'); // Update without animation for smooth real-time

    // Update data points counter
    dataPointsEl.textContent = dataPoints.length;
  }
}

function updateMoistureBar(moisture) {
  const moistureFill = document.getElementById('moistureFill');
  const maxMoisture = 1023; // MCP3008 max value
  const percentage = Math.min((moisture / maxMoisture) * 100, 100);
  moistureFill.style.width = percentage + '%';
}

function updateMoistureStatus(moisture) {
  const moistureStatus = document.getElementById('moistureStatus');
  const DRY_THRESHOLD = 600; // From raspi.py

  let statusText = '';
  let iconClass = 'fa-circle-info';

  if (moisture < 300) {
    statusText = 'Very Wet - Optimal moisture';
    iconClass = 'fa-circle-check';
  } else if (moisture < DRY_THRESHOLD) {
    statusText = 'Good - Moisture level normal';
    iconClass = 'fa-circle-check';
  } else if (moisture < 800) {
    statusText = 'Dry - Watering may be needed';
    iconClass = 'fa-triangle-exclamation';
  } else {
    statusText = 'Very Dry - Watering required!';
    iconClass = 'fa-circle-xmark';
  }

  moistureStatus.innerHTML = `
    <i class="fas ${iconClass}"></i>
    <span>${statusText}</span>
  `;
}

function updatePumpIndicator(pump) {
  const pumpIndicator = document.getElementById('pumpIndicator');

  if (pump === 'ON') {
    pumpIndicator.classList.add('active');
    pumpIndicator.innerHTML = '<i class="fas fa-fan"></i>';
  } else {
    pumpIndicator.classList.remove('active');
    pumpIndicator.innerHTML = '<i class="fas fa-power-off"></i>';
  }
}

function updatePumpInfo(pump) {
  const pumpInfo = document.getElementById('pumpInfo');

  if (pump === 'ON') {
    pumpInfo.innerHTML = `
      <i class="fas fa-circle-check"></i>
      <span>Pump is actively watering</span>
    `;
  } else {
    pumpInfo.innerHTML = `
      <i class="fas fa-circle-info"></i>
      <span>Pump is in standby mode</span>
    `;
  }
}

// ===================================
// CONNECTION STATUS
// ===================================
let lastSuccessfulPoll = Date.now();
let isConnected = true;

function updateConnectionStatus() {
  const connectionStatus = document.getElementById('connectionStatus');
  const timeSinceLastPoll = Date.now() - lastSuccessfulPoll;

  // If no successful poll in 10 seconds, mark as disconnected
  if (timeSinceLastPoll > 10000) {
    if (isConnected) {
      isConnected = false;
      connectionStatus.classList.add('disconnected');
      connectionStatus.innerHTML = `
        <div class="status-dot"></div>
        <span>Disconnected</span>
      `;
      addActivity('Connection lost to server', 'error');
    }
  } else {
    if (!isConnected) {
      isConnected = true;
      connectionStatus.classList.remove('disconnected');
      connectionStatus.innerHTML = `
        <div class="status-dot"></div>
        <span>Connected</span>
      `;
      addActivity('Connection restored', 'success');
    }
  }
}

// Check connection status every 5 seconds
setInterval(updateConnectionStatus, 5000);

// ===================================
// DATA POLLING
// ===================================
let previousMoisture = null;
let previousPump = null;

async function poll() {
  try {
    const res = await fetch('/api/data');
    if (!res.ok) {
      throw new Error('HTTP error! status: ' + res.status);
    }

    const json = await res.json();
    updateUI(json);

    // Track changes for activity log
    if (json.moisture !== null && json.moisture !== previousMoisture && previousMoisture !== null) {
      const diff = json.moisture - previousMoisture;
      if (Math.abs(diff) > 50) { // Significant change
        if (diff > 0) {
          addActivity(`Moisture increased by ${diff} units`, 'info');
        } else {
          addActivity(`Moisture decreased by ${Math.abs(diff)} units`, 'info');
        }
      }
    }

    if (json.pump !== null && json.pump !== previousPump && previousPump !== null) {
      if (json.pump === 'ON') {
        addActivity('Pump started watering', 'success');
      } else {
        addActivity('Pump stopped', 'info');
      }
    }

    previousMoisture = json.moisture;
    previousPump = json.pump;
    lastSuccessfulPoll = Date.now();

  } catch (e) {
    console.error('Poll error:', e);
    if (isConnected) {
      addActivity('Failed to fetch data from server', 'error');
    }
  }
}

// Poll every 2 seconds
setInterval(poll, 2000);
poll(); // Initial poll

// ===================================
// CHART TYPE TOGGLE
// ===================================
document.getElementById('btnLine').addEventListener('click', function () {
  if (chart.config.type !== 'line') {
    chart.config.type = 'line';
    chart.data.datasets[0].fill = true;
    chart.update();

    document.getElementById('btnLine').classList.add('active');
    document.getElementById('btnArea').classList.remove('active');
  }
});

document.getElementById('btnArea').addEventListener('click', function () {
  if (chart.config.type !== 'bar') {
    chart.config.type = 'bar';
    chart.data.datasets[0].fill = false;
    chart.data.datasets[0].backgroundColor = '#3b82f6';
    chart.update();

    document.getElementById('btnArea').classList.add('active');
    document.getElementById('btnLine').classList.remove('active');
  }
});

// ===================================
// FLOATING ACTIVITY LOG POPUP
// ===================================
const activityLogBtn = document.getElementById('activityLogBtn');
const activityLogPopup = document.getElementById('activityLogPopup');
const popupOverlay = document.getElementById('popupOverlay');
const closePopupBtn = document.getElementById('closePopup');
const activityBadge = document.getElementById('activityBadge');

function openActivityLog() {
  activityLogPopup.classList.add('active');
  popupOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Reset badge when opened
  activityBadge.textContent = '0';
  activityBadge.style.display = 'none';
}

function closeActivityLog() {
  activityLogPopup.classList.remove('active');
  popupOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

// Event listeners
activityLogBtn.addEventListener('click', openActivityLog);
closePopupBtn.addEventListener('click', closeActivityLog);
popupOverlay.addEventListener('click', closeActivityLog);

// Close on ESC key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activityLogPopup.classList.contains('active')) {
    closeActivityLog();
  }
});

// Update badge counter
function updateActivityBadge() {
  const count = activities.length;
  if (count > 0 && !activityLogPopup.classList.contains('active')) {
    activityBadge.textContent = count > 99 ? '99+' : count;
    activityBadge.style.display = 'flex';
  } else {
    activityBadge.style.display = 'none';
  }
}

// ===================================
// INITIALIZATION
// ===================================
console.log('🌱 Agrimoist Dashboard initialized');
addActivity('Dashboard initialized successfully', 'success');
updateActivityBadge();
