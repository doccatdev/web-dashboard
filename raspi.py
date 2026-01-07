import time
import json
import spidev
import RPi.GPIO as GPIO
import paho.mqtt.client as mqtt

# ===============================
# MQTT CONFIG (TCP - STABLE)
# ===============================
BROKER = "broker.mqtt.cool"
PORT   = 1883

TOPIC_SENSOR  = "agrimoist/sensor/moisture"

# ===============================
# THRESHOLD / TIMING (adjust after testing)
# ===============================
# this level depends on your specific setup, replace after testing
DRY = 600
# amount of time to pump water to plant, in seconds; depends on planter size
WATERING_TIME = 15
# time between moisture checks, in seconds
MOISTURE_CHECK_INTERVAL = 60
# delay after watering before we check moisture level again, in seconds
SOAK_TIME = 600

# ===============================
# RELAY SETUP
# ===============================
RELAY_PIN = 17
GPIO.setmode(GPIO.BCM)
GPIO.setup(RELAY_PIN, GPIO.OUT)
GPIO.output(RELAY_PIN, GPIO.LOW)

pump_state = "OFF"

# ===============================
# MCP3008 SETUP
# ===============================
spi = spidev.SpiDev()
spi.open(0, 0)
spi.max_speed_hz = 1350000

def read_mcp3008(ch=0):
    adc = spi.xfer2([1, (8 + ch) << 4, 0])
    return ((adc[1] & 3) << 8) + adc[2]

# ===============================
# MQTT CALLBACKS
# ===============================
def on_connect(client, userdata, flags, reason_code, properties):
    print("[MQTT] Connected:", reason_code)
    client.subscribe(TOPIC_CONTROL)

def on_message(client, userdata, msg):
    global pump_state

    try:
        data = json.loads(msg.payload.decode())
    except:
        return

    if data.get("state") == "on":
        GPIO.output(RELAY_PIN, GPIO.HIGH)
        pump_state = "ON"
        print("[RELAY] Pump ON")

    elif data.get("state") == "off":
        GPIO.output(RELAY_PIN, GPIO.LOW)
        pump_state = "OFF"
        print("[RELAY] Pump OFF")

    status = {
        "pump": pump_state,
        "timestamp": time.time()
    }
    client.publish(TOPIC_STATUS, json.dumps(status), qos=1)

# ===============================
# MQTT CLIENT
# ===============================
client = mqtt.Client(
    client_id="raspi-controller",
    callback_api_version=mqtt.CallbackAPIVersion.VERSION2
)

client.on_connect = on_connect
client.on_message = on_message

client.connect(BROKER, PORT, 60)
client.loop_start()

print("MQTT controller started")

# ===============================
# MAIN LOOP
# ===============================
try:
    while True:
        moisture = read_mcp3008()

        payload = {
            "moisture": moisture,
            "pump": pump_state,
            "timestamp": time.time()
        }

        client.publish(TOPIC_SENSOR, json.dumps(payload), qos=1)
        print("[SENSOR]", payload)

        time.sleep(2)

except KeyboardInterrupt:
    pass

finally:
    GPIO.cleanup()
    spi.close()
    client.loop_stop()
    client.disconnect()
