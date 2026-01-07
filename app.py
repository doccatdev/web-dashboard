import time
import json
import threading
from flask import Flask, render_template, jsonify
import paho.mqtt.client as mqtt

BROKER = "broker.mqtt.cool"
PORT = 1883
TOPIC_SENSOR = "agrimoist/sensor/moisture"
TOPIC_STATUS = "agrimoist/status/relay"

app = Flask(__name__, static_folder="static", template_folder="templates")

# In-memory storage for latest values
latest = {
    "moisture": None,
    "pump": None,
    "sensor_ts": None,
    "status_ts": None
}

# MQTT callbacks
def on_connect(client, userdata, flags, rc):
    client.subscribe([(TOPIC_SENSOR, 1), (TOPIC_STATUS, 1)])

def on_message(client, userdata, msg):
    try:
        data = json.loads(msg.payload.decode())
    except Exception:
        return

    if msg.topic == TOPIC_SENSOR:
        latest["moisture"] = data.get("moisture")
        latest["pump"] = data.get("pump", latest.get("pump"))
        latest["sensor_ts"] = data.get("timestamp", time.time())
    elif msg.topic == TOPIC_STATUS:
        latest["pump"] = data.get("pump", latest.get("pump"))
        latest["status_ts"] = data.get("timestamp", time.time())

# Start MQTT client in background thread
def start_mqtt():
    client = mqtt.Client(client_id="flask-dashboard")
    client.on_connect = on_connect
    client.on_message = on_message
    client.connect(BROKER, PORT, 60)
    client.loop_start()
    return client

mqtt_client = start_mqtt()

# HTTP routes
@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/data")
def api_data():
    return jsonify({
        "moisture": latest["moisture"],
        "pump": latest["pump"],
        "sensor_ts": latest["sensor_ts"],
        "status_ts": latest["status_ts"],
        "server_ts": time.time()
    })

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)