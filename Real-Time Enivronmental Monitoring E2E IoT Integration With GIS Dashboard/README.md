# Real-Time Environmental Monitoring – E2E IoT Integration with GIS Dashboard

End-to-end IoT pipeline for environmental (garden/soil) monitoring with a GIS web dashboard: simulated sensors → MQTT → PostgreSQL → REST API → map and charts.

## Features

- **GIS dashboard**: Leaflet map with sensor locations, clustering, and layers (trees, lights, sprinklers, buildings)
- **Real-time data**: Soil moisture, temperature, humidity, battery from simulated sensors
- **Data flow**: Sensor data file → MQTT broker → PostgreSQL → Flask API → dashboard
- **Windows-friendly**: Batch scripts to start services and check system status

## Project structure

```
├── README.md
├── .gitignore
└── miniweb-win32-20130309/
    └── miniweb/
        ├── miniweb.exe          # Not in repo; add locally if using miniweb server
        └── htdocs/              # Main application
            ├── config.py        # Config from env / .env (no secrets in repo)
            ├── .env.example     # Copy to .env and set your credentials
            ├── api_server.py    # Flask API + serves dashboard
            ├── mqtt_to_db.py    # MQTT → PostgreSQL
            ├── file_to_mqtt_publisher.py
            ├── sensor_simulator.py
            ├── generate_sensor_data_file.py
            ├── create_garden_db.py
            ├── requirements.txt
            ├── index.html, app.js, style.css
            ├── *.json           # GeoJSON and config (sensor_data.json is generated, gitignored)
            ├── START_EVERYTHING.bat
            ├── CHECK_SYSTEM_STATUS.bat
            └── ...
```

## Prerequisites

- **Python 3.11** (or 3.9+)
- **PostgreSQL** (for `garden_db`)
- **Mosquitto** MQTT broker (optional path: `C:\Program Files\mosquitto\mosquitto.exe`)

## Setup

1. **Clone the repo** (or copy the project folder).

2. **Create a virtual environment** (recommended):
   ```bash
   cd "miniweb-win32-20130309\miniweb\htdocs"
   python -m venv .venv
   .venv\Scripts\activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure credentials** (no passwords are stored in the repo):
   - Copy `.env.example` to `.env` in the `htdocs` folder.
   - Set `PG_PASSWORD` (and optionally `PG_HOST`, `PG_USER`, `PG_DATABASE`) to match your PostgreSQL setup.

5. **Database**:
   - Ensure PostgreSQL is running and the `postgres` user can create databases.
   - If you have a schema file `setup_database_complete.sql`, place it in `htdocs` and run:
     ```bash
     python create_garden_db.py
     ```
   - Otherwise create the `garden_db` database and the `sensors` table (e.g. via pgAdmin or your SQL tool). The `mqtt_to_db.py` script can create the `sensors` table if it does not exist.

6. **Optional – miniweb**: The included batch scripts use the Flask API server to serve the dashboard. If you prefer the miniweb executable, add `miniweb.exe` locally (it is not in the repo).

## Running the system

From `miniweb-win32-20130309\miniweb\htdocs`:

- **Start everything** (MQTT broker, sensor generator, file→MQTT, MQTT→DB, API):
  ```bash
  START_EVERYTHING.bat
  ```
- **Check status** of services and DB:
  ```bash
  CHECK_SYSTEM_STATUS.bat
  ```
- **Manual runs** (with venv activated):
  - API (and dashboard): `python api_server.py` → open http://localhost:5000
  - MQTT → DB: `python mqtt_to_db.py`
  - File → MQTT: `python file_to_mqtt_publisher.py`
  - Generate sensor file: `python generate_sensor_data_file.py` or `--continuous`

## Data flow

1. `generate_sensor_data_file.py` produces/updates `sensor_data.json` (gitignored).
2. `file_to_mqtt_publisher.py` reads that file and publishes to MQTT topic `garden/sensors/soil_moisture/#`.
3. `mqtt_to_db.py` subscribes to MQTT and writes readings into PostgreSQL `sensors` table.
4. `api_server.py` exposes `/api/sensors`, `/api/stats`, etc., and serves the dashboard at `/`.

## Security

- **Do not commit** `.env` or any file containing real passwords or API keys.
- All database and optional MQTT settings are read from environment variables (and `.env` via `python-dotenv`). See `.env.example` for the list of variables.

## License

Use and modify as needed for your environment. Credit to the project authors is appreciated.
