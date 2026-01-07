const ctx = document.getElementById('moistureChart').getContext('2d');
const maxPoints = 30;
let labels = [];
let dataPoints = [];

const chart = new Chart(ctx, {
  type: 'line',
  data: {
    labels: labels,
    datasets: [{
      label: 'Moisture',
      data: dataPoints,
      borderColor: 'rgba(54,162,235,1)',
      backgroundColor: 'rgba(54,162,235,0.2)',
      fill: true,
      tension: 0.2
    }]
  },
  options: {
    animation: false,
    scales: { y: { beginAtZero: true } }
  }
});

function updateUI(payload) {
  const moistureEl = document.getElementById('moisture');
  const pumpEl = document.getElementById('pump');
  const lastEl = document.getElementById('last');

  const moisture = payload.moisture;
  const pump = payload.pump;
  const ts = payload.sensor_ts || payload.status_ts || payload.server_ts;

  moistureEl.textContent = moisture !== null ? moisture : '—';
  pumpEl.textContent = pump !== undefined ? pump : '—';
  lastEl.textContent = new Date(ts * 1000).toLocaleString();

  if (moisture !== null && moisture !== undefined) {
    const label = new Date().toLocaleTimeString();
    labels.push(label);
    dataPoints.push(moisture);
    if (labels.length > maxPoints) {
      labels.shift();
      dataPoints.shift();
    }
    chart.update();
  }
}

async function poll() {
  try {
    const res = await fetch('/api/data');
    if (!res.ok) return;
    const json = await res.json();
    updateUI(json);
  } catch (e) {
    console.error('poll error', e);
  }
}

setInterval(poll, 2000);
poll();