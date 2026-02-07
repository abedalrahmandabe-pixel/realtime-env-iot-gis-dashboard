// ===== KING ABDULLAH GARDEN ADVANCED GIS DASHBOARD =====
// Developed by: Eng. Abedalrahman Dabe

// Global Variables
var map;
var treesLayer, grassLayer, buildingsLayer, sprinklersLayer, sensorsLayer, lightsLayer;
var sensorMarkers = {};
var sensorLayer = null;
var lightsMarkers = {};
var markerCluster = null;
var allLayers = {};
var autoRefreshInterval = null;
var lastUpdateTime = null;
var drawnItems = null;
var drawControl = null;
var currentMapTheme = 'street';
var layerPresets = {};
var chartMoisture = null;
var chartDistribution = null;
var currentPage = 1;
var pageSize = 10;
var totalRecords = 0;
var currentTableData = [];
var currentSortColumn = null;
var currentSortDirection = 'asc';
var alerts = [];
var liveUpdateInterval = null;
var isLiveUpdates = false;
var mapLayers = {};

// Map Themes Configuration
const mapThemes = {
    'street': {
        name: 'OpenStreetMap',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '© OpenStreetMap contributors'
    },
    'satellite': {
        name: 'Satellite',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: '© Esri'
    },
    'terrain': {
        name: 'Terrain',
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attribution: '© OpenTopoMap'
    },
    'dark': {
        name: 'Dark',
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        attribution: '© CartoDB'
    }
};

// Layer Presets Configuration
const defaultPresets = {
    'daytime': {
        name: 'Daytime View',
        layers: {
            'trees': true,
            'grass': true,
            'buildings': true,
            'sprinklers': true,
            'lights': false
        },
        theme: 'street'
    },
    'night': {
        name: 'Night View',
        layers: {
            'trees': false,
            'grass': false,
            'buildings': true,
            'sprinklers': false,
            'lights': true
        },
        theme: 'dark'
    },
    'maintenance': {
        name: 'Maintenance View',
        layers: {
            'trees': false,
            'grass': false,
            'buildings': true,
            'sprinklers': true,
            'lights': true
        },
        theme: 'satellite'
    }
};

// Icons Configuration
const icons = {
    tree: L.icon({ 
        iconUrl: 'icons/tree.png', 
        iconSize: [32, 32],
        iconAnchor: [16, 32]
    }),
    sprinkler: L.icon({ 
        iconUrl: 'icons/sprinkler.png', 
        iconSize: [28, 28],
        iconAnchor: [14, 14]
    }),
    light: L.icon({ 
        iconUrl: 'icons/light.png', 
        iconSize: [30, 30],
        iconAnchor: [15, 30]
    }),
    lightOff: L.icon({ 
        iconUrl: 'icons/light_off.png', 
        iconSize: [30, 30],
        iconAnchor: [15, 30]
    }),
    lightFaulty: L.icon({ 
        iconUrl: 'icons/light_faulty.png', 
        iconSize: [30, 30],
        iconAnchor: [15, 30]
    }),
    sensor: L.icon({ 
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41]
    })
};

// ===== INITIALIZATION =====

function initApp() {
    console.log("🚀 Initializing King Abdullah Garden GIS Dashboard...");
    
    // Initialize map
    initMap();
    
    // Initialize UI components
    initUI();
    
    // Initialize dark mode
    initDarkMode();
    
    // Initialize layer presets
    initLayerPresets();
    
    // Load layers
    loadLayers();
    
    // Initialize statistics
    initStatistics();
    
    // Initialize charts
    initCharts();
    
    // Initialize drawing tools
    initDrawingTools();
    
    // Initialize time controls
    initTimeControls();
    
    // Initialize alert system
    initAlertSystem();
    
    // Start periodic updates
    startPeriodicUpdates();
    
    console.log("✅ King Abdullah Garden GIS Dashboard initialized successfully!");
    addAlert('info', 'Welcome to King Abdullah Garden GIS Dashboard');
}

function initMap() {
    console.log("🗺️ Initializing map...");
    
    // Create map with default theme
    map = L.map('map').setView([24.6666, 46.7369], 15);
    
    // Add default basemap
    changeMapTheme('street');
    
    // Set initial active theme button after a short delay
    setTimeout(() => {
        const streetBtn = document.querySelector('.theme-preset-btn[onclick*="street"]');
        if (streetBtn) streetBtn.classList.add('active');
    }, 200);
    
    // Initialize drawn items layer
    drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);
}

function initUI() {
    console.log("🎨 Initializing UI components...");
    
    // Add notification styles
    addNotificationStyles();
    
    // Setup event listeners
    setupEventListeners();
    
    // Update time display every minute
    setInterval(updateTimeDisplay, 60000);
    
    // Set initial update time
    lastUpdateTime = new Date();
    updateTimeDisplay();
}

function setupEventListeners() {
    // Search on Enter key
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') runSearch();
        });
    }
    
    // Table search
    const tableSearch = document.getElementById('attr-search');
    if (tableSearch) {
        tableSearch.addEventListener('keyup', debounce(searchTable, 300));
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
    
    // Window resize handling
    window.addEventListener('resize', debounce(handleResize, 250));
}

function handleKeyboardShortcuts(e) {
    if (e.ctrlKey || e.metaKey) {
        switch(e.key.toLowerCase()) {
            case 'f': e.preventDefault(); document.getElementById('search-input').focus(); break;
            case 'd': e.preventDefault(); toggleDarkMode(); break;
            case 'a': e.preventDefault(); showAttributeTablePanel(); break;
            case 's': e.preventDefault(); showStatsPanel(); break;
            case 'e': e.preventDefault(); showExportPanel(); break;
            case 'z': e.preventDefault(); zoomToAll(); break;
        }
    } else {
        switch(e.key) {
            case 'Escape': closeAllPanels(); break;
            case 'F1': e.preventDefault(); showHelp(); break;
        }
    }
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

// ===== MAP THEMES =====

function changeMapTheme(theme) {
    console.log(`🎨 Changing map theme to: ${theme}`);
    
    if (mapThemes[theme]) {
        // Remove existing tile layer
        if (mapLayers.baseMap) {
            map.removeLayer(mapLayers.baseMap);
        }
        
        // Add new tile layer
        mapLayers.baseMap = L.tileLayer(mapThemes[theme].url, {
            attribution: mapThemes[theme].attribution,
            maxZoom: 19
        }).addTo(map);
        
        currentMapTheme = theme;
        
        // Update theme preset buttons
        const themeButtons = document.querySelectorAll('.theme-preset-btn');
        themeButtons.forEach(btn => {
            btn.classList.remove('active');
            const themeValue = btn.getAttribute('onclick');
            if (themeValue && themeValue.includes(`'${theme}'`)) {
                btn.classList.add('active');
            }
        });
        
        // Update old dropdown if it exists
        const select = document.getElementById('map-theme-select');
        if (select) select.value = theme;
        
        showNotification(`Map theme changed to ${mapThemes[theme].name}`, 'info');
    }
}

// ===== LAYER MANAGEMENT =====

async function loadLayers() {
    console.log("📂 Loading layers...");
    showLoading(true);
    
    try {
        // Load sensors first (they're most important and numerous)
        // Then load other layers in parallel
        const sensorPromise = loadLayer('sensors', 'soil moisture sensors.json', createSensorsLayer);
        
        // Load other layers in parallel
        const otherLayerPromises = [
            loadLayer('trees', 'trees.json', createTreeLayer),
            loadLayer('grass', 'grass.json', createGrassLayer),
            loadLayer('buildings', 'buildings.json', createBuildingsLayer),
            loadLayer('sprinklers', 'sprinklers.json', createSprinklersLayer),
            loadLayer('lights', 'lights.json', createLightsLayer)
        ];
        
        // Wait for sensors first, then others
        const sensorLayerResult = await sensorPromise;
        await Promise.all(otherLayerPromises);
        
        // Ensure sensors layer is properly stored and displayed
        if (sensorLayerResult) {
            // Remove old sensors layer completely if it exists
            if (sensorsLayer) {
                if (map.hasLayer(sensorsLayer)) {
                    map.removeLayer(sensorsLayer);
                }
                if (markerCluster && markerCluster.hasLayer(sensorsLayer)) {
                    markerCluster.removeLayer(sensorsLayer);
                }
            }
            
            sensorsLayer = sensorLayerResult;
            allLayers['sensors'] = sensorsLayer;
            
            // Force add sensors layer to map - ensure it's visible
            const sensorCheckbox = document.getElementById('chk-sensors');
            const shouldShow = sensorCheckbox ? sensorCheckbox.checked : true; // Default to true if checkbox not found
            
            // Check if clustering is enabled
            const clusterCheckbox = document.getElementById('cluster-toggle');
            const isClustering = clusterCheckbox && clusterCheckbox.checked;
            
            if (shouldShow) {
                // Remove from map first to avoid duplicates
                if (map.hasLayer(sensorsLayer)) {
                    map.removeLayer(sensorsLayer);
                }
                
                // Remove from cluster if it's there
                if (markerCluster && markerCluster.hasLayer(sensorsLayer)) {
                    markerCluster.removeLayer(sensorsLayer);
                }
                
                // Add to cluster if clustering is enabled, otherwise add directly to map
                if (isClustering && markerCluster) {
                    markerCluster.addLayer(sensorsLayer);
                    if (!map.hasLayer(markerCluster)) {
                        map.addLayer(markerCluster);
                    }
                    console.log("✅ Added sensors layer to cluster");
                } else {
                    sensorsLayer.addTo(map);
                    console.log("✅ Added sensors layer to map");
                }
            }
            
        // Update count and statistics
        const sensorCount = Object.keys(sensorMarkers).length;
        if (sensorCount > 0) {
            updateLayerCount('sensors', sensorCount);
            console.log(`✅ Sensors layer ready with ${sensorCount} markers`);
            
            // Update statistics from markers
            const sensors = Object.values(sensorMarkers).map(m => ({
                moisture: m.options.moisture || 50,
                battery: m.options.battery || 100
            }));
            updateSensorStatistics(sensors);
            
            // Debug: Check if layer has markers with valid coordinates
            if (sensorsLayer) {
                const layers = sensorsLayer.getLayers();
                console.log(`📍 Layer has ${layers.length} sub-layers`);
                if (layers.length > 0) {
                    const firstMarker = layers[0];
                    const latlng = firstMarker.getLatLng();
                    console.log(`📍 First marker coordinates: ${latlng.lat}, ${latlng.lng}`);
                    
                    // Check if coordinates are valid (within reasonable bounds for Riyadh)
                    if (latlng.lat < 20 || latlng.lat > 30 || latlng.lng < 40 || latlng.lng > 50) {
                        console.warn(`⚠️ WARNING: Coordinates seem out of bounds for Riyadh area!`);
                    }
                }
                
                // Verify layer is on map
                if (map.hasLayer(sensorsLayer)) {
                    console.log("✅ Sensors layer is on map");
                } else {
                    console.error("❌ ERROR: Sensors layer is NOT on map!");
                }
            }
        } else {
            console.error("❌ WARNING: Sensors layer created but no markers stored!");
            console.log("Debug: sensorMarkers object:", sensorMarkers);
            console.log("Debug: layer layers:", sensorsLayer ? sensorsLayer.getLayers().length : 0);
        }
        } else {
            console.error("❌ Failed to load sensors layer!");
        }
        
        // Initialize live sensor data (after layers are loaded)
        setTimeout(() => {
            // Try to fetch live data, but also ensure JSON data is displayed
            if (API_BASE_URL) {
                fetchSensorData().catch(() => {
                    // If API fails, ensure JSON data is shown
                    console.log("API unavailable, using JSON data only");
                });
            }
        }, 500);
        
        // Update statistics
        updateAllStatistics();
        
        showNotification("All layers loaded successfully!", 'success');
    } catch (error) {
        console.error("Error loading layers:", error);
        showNotification("Error loading some layers. Check console for details.", 'error');
    } finally {
        showLoading(false);
    }
}

async function loadLayer(name, file, createFunction) {
    try {
        console.log(`📥 Loading ${name} from ${file}...`);
        
        // Add cache busting for sensor file to ensure fresh data
        const url = name === 'sensors' 
            ? `${file}?t=${Date.now()}` 
            : file;
        
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const data = await response.json();
        
        if (!data.features || !Array.isArray(data.features)) {
            throw new Error(`Invalid GeoJSON format in ${file}`);
        }
        
        const layer = createFunction(data);
        if (!layer) {
            throw new Error(`Failed to create layer for ${name}`);
        }
        
        allLayers[name] = layer;
        
        // Add to map if checked (skip sensors - handled explicitly in loadLayers)
        if (name !== 'sensors') {
            const checkbox = document.getElementById(`chk-${name}`);
            if (checkbox && checkbox.checked) {
                map.addLayer(layer);
            }
        }
        
        // Update count display
        const featureCount = data.features ? data.features.length : 0;
        updateLayerCount(name, featureCount);
        
        console.log(`✅ ${name} loaded: ${featureCount} features`);
        return layer;
    } catch (error) {
        console.error(`❌ Error loading ${name}:`, error);
        showNotification(`Failed to load ${name}: ${error.message}`, 'warning');
        return null;
    }
}

function createTreeLayer(data) {
    return L.geoJSON(data, {
        pointToLayer: (feature, latlng) => {
            return L.marker(latlng, { icon: icons.tree });
        },
        onEachFeature: (feature, layer) => {
            layer.bindPopup(createEnhancedPopup(feature, 'tree'));
            layer.feature = feature;
        }
    });
}

function createGrassLayer(data) {
    return L.geoJSON(data, {
        style: {
            color: '#22c55e',
            fillColor: '#86efac',
            weight: 2,
            fillOpacity: 0.5
        },
        onEachFeature: (feature, layer) => {
            layer.bindPopup(createEnhancedPopup(feature, 'grass'));
            layer.feature = feature;
        }
    });
}

function createBuildingsLayer(data) {
    return L.geoJSON(data, {
        style: {
            color: '#64748b',
            fillColor: '#cbd5e1',
            weight: 1.5,
            fillOpacity: 0.6
        },
        onEachFeature: (feature, layer) => {
            layer.bindPopup(createEnhancedPopup(feature, 'building'));
            layer.feature = feature;
        }
    });
}

function createSprinklersLayer(data) {
    return L.geoJSON(data, {
        pointToLayer: (feature, latlng) => {
            return L.marker(latlng, { icon: icons.sprinkler });
        },
        onEachFeature: (feature, layer) => {
            layer.bindPopup(createEnhancedPopup(feature, 'sprinkler'));
            layer.feature = feature;
        }
    });
}

function createLightsLayer(data) {
    // Simple lights layer - just display like trees, no live updates
    return L.geoJSON(data, {
        pointToLayer: (feature, latlng) => {
            const marker = L.marker(latlng, { icon: icons.light });
            
            // Store marker reference for potential future use
            if (feature.properties && feature.properties.FID) {
                lightsMarkers[feature.properties.FID] = marker;
            }
            
            return marker;
        },
        onEachFeature: (feature, layer) => {
            layer.bindPopup(createEnhancedPopup(feature, 'light'));
            layer.feature = feature;
        }
    });
}

// Cache icons to avoid recreating them
const iconCache = {
    good: L.divIcon({
        className: 'sensor-marker',
        html: '<div style="background-color: #10b981; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    }),
    low: L.divIcon({
        className: 'sensor-marker',
        html: '<div style="background-color: #ef4444; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    }),
    high: L.divIcon({
        className: 'sensor-marker',
        html: '<div style="background-color: #f59e0b; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
        iconSize: [20, 20],
        iconAnchor: [10, 10]
    })
};

function createSensorsLayer(data) {
    if (!data || !data.features || data.features.length === 0) {
        console.error("❌ No sensor features in data");
        return null;
    }
    
    console.log(`📊 Creating sensors layer from ${data.features.length} features`);
    
    // Clear coordinate cache to force recalculation with new data
    coordinateCache = null;
    console.log("🔄 Cleared coordinate cache - forcing fresh conversion");
    
    // Convert coordinates from ESRI:102204 to WGS84
    const sensorsGeoJSON = convertSensorCoordinates(data);
    
    if (!sensorsGeoJSON || !sensorsGeoJSON.features || sensorsGeoJSON.features.length === 0) {
        console.error("❌ Failed to convert sensor coordinates");
        return null;
    }
    
    // Clear existing markers
    sensorMarkers = {};
    
    // Use simpler marker creation for better performance
    const layer = L.geoJSON(sensorsGeoJSON, {
        pointToLayer: (feature, latlng) => {
            const props = feature.properties || {};
            // Try multiple possible ID fields
            const sensorId = props.OBJECTID || props.objectid || props.id || props.FID || props.fid;
            const moisture = props.moisture || 50;
            
            // Validate coordinates
            if (isNaN(latlng.lat) || isNaN(latlng.lng) || 
                latlng.lat === 0 || latlng.lng === 0 ||
                Math.abs(latlng.lat) > 90 || Math.abs(latlng.lng) > 180) {
                console.warn(`⚠️ Invalid coordinates for sensor ${sensorId}: ${latlng.lat}, ${latlng.lng}`);
                return null; // Skip invalid coordinates
            }
            
            // Use cached icon
            let iconKey = 'good';
            if (moisture < 30) iconKey = 'low';
            else if (moisture > 70) iconKey = 'high';
            
            const marker = L.marker(latlng, { 
                icon: iconCache[iconKey],
                zIndexOffset: 1000
            });
            
            // Store marker reference and data - use index if no ID
            const idToUse = sensorId || `sensor_${Object.keys(sensorMarkers).length}`;
            sensorMarkers[idToUse] = marker;
            marker.options.sensorId = idToUse;
            marker.options.moisture = moisture;
            marker.options.battery = props.battery || 100;
            
            return marker;
        },
        onEachFeature: (feature, layer) => {
            const popupContent = createSensorPopupFromFeature(feature);
            layer.bindPopup(popupContent, { maxWidth: 300 });
            layer.feature = feature;
        }
    });
    
    // Store the layer
    sensorsLayer = layer;
    
    console.log(`✅ Created sensors layer with ${Object.keys(sensorMarkers).length} markers`);
    
    return layer;
}

// Coordinate conversion cache
let coordinateCache = null;

function convertSensorCoordinates(data) {
    if (!data || !data.features || data.features.length === 0) {
        console.error("❌ No data to convert");
        return { type: 'FeatureCollection', features: [] };
    }
    
    // Create a simple hash from first and last feature coordinates to detect changes
    const firstCoords = data.features[0]?.geometry?.coordinates;
    const lastCoords = data.features[data.features.length - 1]?.geometry?.coordinates;
    const dataHash = firstCoords && lastCoords 
        ? `${data.features.length}-${firstCoords[0]}-${firstCoords[1]}-${lastCoords[0]}-${lastCoords[1]}`
        : null;
    
    // Cache converted coordinates to avoid recalculation (only if same data hash)
    if (coordinateCache && coordinateCache.dataHash === dataHash && coordinateCache.featureCount === data.features.length) {
        console.log("Using cached coordinate conversion");
        return coordinateCache.converted;
    }
    
    // Detect coordinate system: Check if coordinates are already in WGS84 (lat/lng)
    // WGS84: lat between -90 to 90, lon between -180 to 180
    // ESRI:102204: typically large numbers (1000000+)
    const sampleCoords = firstCoords;
    const isWGS84 = sampleCoords && 
                    Math.abs(sampleCoords[0]) <= 180 && 
                    Math.abs(sampleCoords[1]) <= 90 &&
                    Math.abs(sampleCoords[0]) >= 24 && Math.abs(sampleCoords[0]) <= 50 && // Saudi Arabia longitude range
                    Math.abs(sampleCoords[1]) >= 15 && Math.abs(sampleCoords[1]) <= 33;   // Saudi Arabia latitude range
    
    console.log(`🔄 Processing ${data.features.length} sensor coordinates...`);
    console.log(`📍 Sample coordinates: [${sampleCoords[0]}, ${sampleCoords[1]}]`);
    console.log(`📍 Coordinate system detected: ${isWGS84 ? 'WGS84 (lat/lng) - using directly' : 'ESRI:102204 - converting'}`);
    
    // King Abdullah Garden, Riyadh, Saudi Arabia approximate center
    const riyadhLat = 24.6666;
    const riyadhLon = 46.7369;
    
    // ESRI:102204 (Saudi Arabia Albers Equal Area) conversion parameters
    // This is a projected coordinate system, need proper transformation
    const baseLat = 24.6666;  // Riyadh approximate center
    const baseLon = 46.7369;
    // ESRI:102204 false easting/northing and scale factors
    const falseEasting = 0;
    const falseNorthing = 0;
    const centralMeridian = 44.0; // Central meridian
    const standardParallel1 = 24.0; // First standard parallel
    const standardParallel2 = 32.0; // Second standard parallel
    const latitudeOfOrigin = 24.0; // Latitude of origin
    
    // Better conversion formula for ESRI:102204
    // Using a more accurate approximation for Albers Equal Area projection
    const convertedFeatures = [];
    let skippedCount = 0;
    for (let i = 0; i < data.features.length; i++) {
        const feature = data.features[i];
        if (!feature || !feature.geometry || !feature.geometry.coordinates) {
            console.warn(`⚠️ Feature ${i} missing coordinates, skipping`);
            skippedCount++;
            continue;
        }
        
        const coords = feature.geometry.coordinates;
        let x = coords[0];
        let y = coords[1];
        let lon, lat;
        
        // Validate input coordinates
        if (isNaN(x) || isNaN(y)) {
            console.warn(`⚠️ Feature ${i} has invalid coordinates: [${x}, ${y}], skipping`);
            skippedCount++;
            continue;
        }
        
        if (isWGS84) {
            // Coordinates are already in WGS84 - use directly
            // Check if they're in [lon, lat] or [lat, lon] format
            // For Saudi Arabia: lon should be ~46-47, lat should be ~24-25
            if (Math.abs(x) >= 40 && Math.abs(x) <= 50 && Math.abs(y) >= 15 && Math.abs(y) <= 35) {
                // Looks like [lon, lat] format (correct for GeoJSON)
                lon = x;
                lat = y;
            } else if (Math.abs(y) >= 40 && Math.abs(y) <= 50 && Math.abs(x) >= 15 && Math.abs(x) <= 35) {
                // Looks like [lat, lon] format - swap them
                lon = x;
                lat = y;
                console.log(`⚠️ Feature ${i}: Swapped coordinates from [${x}, ${y}] to [${lon}, ${lat}]`);
            } else {
                // Use as-is
                lon = x;
                lat = y;
            }
        } else {
            // Convert from ESRI:102204 to WGS84
            // ESRI:102204 uses meters, need to convert to degrees
            // Better approximation: use scale factors based on projection parameters
            // For Albers Equal Area in Saudi Arabia region:
            const metersPerDegreeLat = 111000; // Approximately constant
            const metersPerDegreeLon = 111000 * Math.cos(baseLat * Math.PI / 180); // Varies by latitude
            
            // Approximate conversion (improved)
            // This is still approximate - for accurate conversion, use proj4js library
            const deltaX = x - 500000; // Approximate false easting
            const deltaY = y - 3000000; // Approximate false northing
            
            lat = baseLat + (deltaY / metersPerDegreeLat);
            lon = baseLon + (deltaX / metersPerDegreeLon);
            
            console.log(`🔄 Converted feature ${i}: [${x}, ${y}] -> [${lon.toFixed(6)}, ${lat.toFixed(6)}]`);
        }
        
        // Validate converted coordinates (Saudi Arabia bounds)
        if (isNaN(lat) || isNaN(lon) || 
            Math.abs(lat) > 90 || Math.abs(lon) > 180 ||
            lat < 15 || lat > 35 || lon < 34 || lon > 56) {
            console.warn(`⚠️ Feature ${i} converted to coordinates outside Saudi Arabia: [${lon}, ${lat}], skipping`);
            skippedCount++;
            continue;
        }
        
        convertedFeatures.push({
            ...feature,
            geometry: {
                type: 'Point',
                coordinates: [lon, lat] // GeoJSON format: [lon, lat]
            },
            properties: {
                ...feature.properties,
                latitude: lat,
                longitude: lon
            }
        });
    }
    
    const result = {
        type: 'FeatureCollection',
        features: convertedFeatures
    };
    
    // Cache the result with data hash
    coordinateCache = {
        featureCount: data.features.length,
        dataHash: dataHash,
        converted: result
    };
    
    console.log(`✅ Processed ${convertedFeatures.length} coordinates (${skippedCount} skipped)`);
    if (convertedFeatures.length > 0) {
        const first = convertedFeatures[0].geometry.coordinates;
        const last = convertedFeatures[convertedFeatures.length - 1].geometry.coordinates;
        console.log(`📍 First point: [${first[0].toFixed(6)}, ${first[1].toFixed(6)}] (lon, lat)`);
        console.log(`📍 Last point: [${last[0].toFixed(6)}, ${last[1].toFixed(6)}] (lon, lat)`);
        console.log(`📍 Expected range for Saudi Arabia: lat 15-35, lon 34-56`);
    }
    
    return result;
}

function createSensorPopupFromFeature(feature) {
    const props = feature.properties || {};
    const sensorId = props.OBJECTID || 'Unknown';
    const sensorName = props.soil_moisture_sensors || `Sensor ${sensorId}`;
    const moisture = props.moisture || 50;
    const moistureColor = moisture < 30 ? '#ef4444' : moisture > 70 ? '#f59e0b' : '#10b981';
    
    return `
        <div style="min-width: 250px;">
            <h4 style="margin: 0 0 10px 0; color: #3b82f6;">🌱 ${sensorName}</h4>
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 4px; color: #64748b;">Sensor ID:</td>
                    <td style="padding: 4px; font-weight: bold;">${sensorId}</td>
                </tr>
                <tr>
                    <td style="padding: 4px; color: #64748b;">Moisture:</td>
                    <td style="padding: 4px; font-weight: bold; color: ${moistureColor}">
                        ${moisture.toFixed(1)}%
                    </td>
                </tr>
                ${props.temperature ? `
                <tr>
                    <td style="padding: 4px; color: #64748b;">Temperature:</td>
                    <td style="padding: 4px; font-weight: bold;">${props.temperature.toFixed(1)}°C</td>
                </tr>
                ` : ''}
                ${props.humidity ? `
                <tr>
                    <td style="padding: 4px; color: #64748b;">Humidity:</td>
                    <td style="padding: 4px; font-weight: bold;">${props.humidity.toFixed(1)}%</td>
                </tr>
                ` : ''}
                ${props.battery ? `
                <tr>
                    <td style="padding: 4px; color: #64748b;">Battery:</td>
                    <td style="padding: 4px; font-weight: bold;">${props.battery.toFixed(1)}%</td>
                </tr>
                ` : ''}
                <tr>
                    <td style="padding: 4px; color: #64748b;">Location:</td>
                    <td style="padding: 4px; font-size: 0.9em;">
                        ${props.latitude ? props.latitude.toFixed(6) : 'N/A'}, ${props.longitude ? props.longitude.toFixed(6) : 'N/A'}
                    </td>
                </tr>
            </table>
            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
                Click to view live data
            </div>
        </div>
    `;
}

function updateLayerCount(layerName, count) {
    const countElement = document.getElementById(`count-${layerName}`);
    if (countElement) {
        countElement.textContent = count;
    }
}

// ===== SOIL SENSOR =====

var sensorMarkers = {};
var sensorLayer = null;
// API Base URL - Update if API is on different host/port
var API_BASE_URL = 'http://localhost:5000/api';

// Create custom sensor icon based on moisture level (optimized with caching)
function getSensorIcon(moisture) {
    if (moisture < 30) return iconCache.low;
    if (moisture > 70) return iconCache.high;
    return iconCache.good;
}

function initSoilSensor() {
    console.log("🌱 Initializing soil moisture sensors...");
    
    // Load sensors from JSON file first (fallback)
    loadSensorsFromJSON();
    
    // Then fetch live data from API (if available)
    if (API_BASE_URL) {
        fetchSensorData();
    }
}

// Load sensors directly from JSON (fallback and initial load)
async function loadSensorsFromJSON() {
    try {
        // Clear coordinate cache to force fresh conversion
        coordinateCache = null;
        console.log("🔄 Cleared coordinate cache before loading sensors");
        
        // Add cache busting to ensure fresh file is loaded
        const response = await fetch(`soil moisture sensors.json?t=${Date.now()}`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        
        if (!data || !data.features || data.features.length === 0) {
            console.warn("No sensor features found in JSON");
            return;
        }
        
        // Remove existing layer if present (from both map and cluster)
        if (sensorsLayer) {
            if (map.hasLayer(sensorsLayer)) {
                map.removeLayer(sensorsLayer);
            }
            if (markerCluster && markerCluster.hasLayer(sensorsLayer)) {
                markerCluster.removeLayer(sensorsLayer);
            }
        }
        
        // Create new layer
        sensorsLayer = createSensorsLayer(data);
        
        // Add to map
        if (sensorsLayer) {
            // Check if clustering is enabled
            const clusterCheckbox = document.getElementById('cluster-toggle');
            const isClustering = clusterCheckbox && clusterCheckbox.checked;
            
            if (isClustering && markerCluster) {
                markerCluster.addLayer(sensorsLayer);
                if (!map.hasLayer(markerCluster)) {
                    map.addLayer(markerCluster);
                }
            } else {
                sensorsLayer.addTo(map);
            }
            
            allLayers['sensors'] = sensorsLayer;
            
            const sensorCount = Object.keys(sensorMarkers).length;
            updateLayerCount('sensors', sensorCount);
            console.log(`✅ Loaded ${sensorCount} sensors from JSON (${data.features.length} features)`);
            
            // Update statistics from actual markers
            const sensors = Object.values(sensorMarkers).map(m => ({
                moisture: m.options.moisture || 50,
                battery: m.options.battery || 100
            }));
            updateSensorStatistics(sensors);
        }
        
    } catch (error) {
        console.error("Error loading sensors from JSON:", error);
        showNotification("Failed to load sensors from JSON file", 'error');
    }
}

// Debounce function for performance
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

// Optimized sensor data fetching with batch updates
let sensorUpdatePending = false;
async function fetchSensorData() {
    // Prevent multiple simultaneous updates
    if (sensorUpdatePending) return;
    sensorUpdatePending = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/sensors`);
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        const sensors = data.sensors || [];
        
        console.log(`📡 Fetched data for ${sensors.length} sensors`);
        
        // Batch update markers instead of clearing and recreating
        requestAnimationFrame(() => {
            updateSensorMarkers(sensors);
            sensorUpdatePending = false;
        });
        
    } catch (error) {
        console.error("Error fetching sensor data:", error);
        sensorUpdatePending = false;
        
        // Fallback: load from JSON if API fails
        if (Object.keys(sensorMarkers).length === 0) {
            loadSensorsFromJSON();
        }
    }
}

// Optimized marker update function
function updateSensorMarkers(sensors) {
    if (!sensors || sensors.length === 0) {
        console.warn("⚠️ No sensor data received from API");
        return;
    }
    
    console.log(`🔄 Updating ${sensors.length} sensors with live data`);
    
    const sensorMap = new Map();
    sensors.forEach(s => sensorMap.set(s.id, s));
    
    let updatedCount = 0;
    
    // Update existing markers
    Object.keys(sensorMarkers).forEach(sensorId => {
        const marker = sensorMarkers[sensorId];
        // Try both string and integer keys
        const sensorData = sensorMap.get(parseInt(sensorId)) || sensorMap.get(sensorId);
        
        if (sensorData && sensorData.location) {
            const moisture = sensorData.moisture;
            const battery = sensorData.battery;
            
            // Only update if we have valid data (not default/placeholder)
            if (moisture !== null && moisture !== undefined && moisture !== 50) {
                const newIcon = getSensorIcon(moisture);
                
                // Only update if icon changed
                if (marker.options.icon !== newIcon) {
                    marker.setIcon(newIcon);
                }
                
                // Update marker data
                marker.options.moisture = moisture;
                marker.options.battery = battery || 100;
                updatedCount++;
            
                // Update popup if open
                if (marker.isPopupOpen()) {
                    marker.setPopupContent(createSensorPopup(sensorData));
                }
            } else {
                console.log(`⚠️ Sensor ${sensorId} has default/placeholder data, skipping update`);
            }
        } else {
            console.log(`⚠️ Sensor ${sensorId} not found in API response`);
        }
    });
    
    console.log(`✅ Updated ${updatedCount} sensors with live data`);
    
    // Update statistics with actual sensor data from API
    updateSensorStatistics(sensors);
}

// Load sensors directly from JSON (fallback) - DUPLICATE REMOVED - use the one at line 969

async function fetchSensorDetails(sensorId) {
    try {
        const response = await fetch(`${API_BASE_URL}/sensors/${sensorId}`);
        if (!response.ok) return;
        
        const sensor = await response.json();
        const marker = sensorMarkers[sensorId];
        
        if (marker) {
            const popupContent = createSensorPopup(sensor, true);
            marker.bindPopup(popupContent).openPopup();
        }
    } catch (error) {
        console.error("Error fetching sensor details:", error);
    }
}

function createSensorPopup(sensor, includeHistory = false) {
    const moisture = sensor.moisture || 0;
    const moistureColor = moisture < 30 ? '#ef4444' : moisture > 70 ? '#f59e0b' : '#10b981';
    const battery = sensor.battery || 0;
    const batteryColor = battery < 20 ? '#ef4444' : battery < 50 ? '#f59e0b' : '#10b981';
    
    let content = `
        <div style="min-width: 250px;">
            <h4 style="margin: 0 0 10px 0; color: #3b82f6;">🌱 ${sensor.name || `Sensor ${sensor.id}`}</h4>
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 4px; color: #64748b;">Moisture:</td>
                    <td style="padding: 4px; font-weight: bold; color: ${moistureColor}">
                        ${moisture.toFixed(1)}%
                    </td>
                </tr>
                <tr>
                    <td style="padding: 4px; color: #64748b;">Temperature:</td>
                    <td style="padding: 4px; font-weight: bold;">${(sensor.temperature || 0).toFixed(1)}°C</td>
                </tr>
                <tr>
                    <td style="padding: 4px; color: #64748b;">Humidity:</td>
                    <td style="padding: 4px; font-weight: bold;">${(sensor.humidity || 0).toFixed(1)}%</td>
                </tr>
                <tr>
                    <td style="padding: 4px; color: #64748b;">Battery:</td>
                    <td style="padding: 4px; font-weight: bold; color: ${batteryColor}">
                        ${battery.toFixed(1)}%
                    </td>
                </tr>
                <tr>
                    <td style="padding: 4px; color: #64748b;">Last Update:</td>
                    <td style="padding: 4px; font-size: 0.9em;">
                        ${sensor.timestamp ? new Date(sensor.timestamp).toLocaleString() : 'N/A'}
                    </td>
                </tr>
            </table>
        </div>
    `;
    
    return content;
}

function updateSensorStatistics(sensors) {
    if (!sensors || sensors.length === 0) {
        // Try to get from markers if sensors array not provided
        const markers = Object.values(sensorMarkers);
        if (markers.length === 0) {
            console.warn("⚠️ No sensors data available for statistics");
            return;
        }
        
        sensors = markers.map(m => ({
            moisture: m.options.moisture || 50,
            battery: m.options.battery || 100
        }));
        console.log(`📊 Calculating statistics from ${sensors.length} markers`);
    }
    
    const total = sensors.length;
    if (total === 0) return;
    
    const avgMoisture = sensors.reduce((sum, s) => sum + (s.moisture || 0), 0) / total;
    const avgBattery = sensors.reduce((sum, s) => sum + (s.battery || 0), 0) / total;
    const lowMoisture = sensors.filter(s => (s.moisture || 0) < 30).length;
    const goodMoisture = sensors.filter(s => {
        const m = s.moisture || 0;
        return m >= 30 && m <= 70;
    }).length;
    const highMoisture = sensors.filter(s => (s.moisture || 0) > 70).length;
    
    console.log(`📈 Statistics: Total=${total}, AvgMoisture=${avgMoisture.toFixed(1)}%, AvgBattery=${avgBattery.toFixed(1)}%, Low=${lowMoisture}`);
    
    // Update connection status
    const statusEl = document.getElementById('connection-status');
    if (statusEl) {
        statusEl.textContent = `● ${total} Sensors Online`;
        statusEl.style.color = '#10b981';
    }
    
    // Update ALL elements with these IDs (sidebar and sensor-status-panel both use same IDs)
    const totalElements = document.querySelectorAll('#stat-total-sensors');
    const avgMoistureElements = document.querySelectorAll('#stat-avg-moisture');
    const lowMoistureElements = document.querySelectorAll('#stat-low-moisture');
    const goodMoistureElements = document.querySelectorAll('#stat-good-moisture');
    const avgBatteryElements = document.querySelectorAll('#stat-avg-battery');
    
    totalElements.forEach(el => el.textContent = total);
    avgMoistureElements.forEach(el => el.textContent = avgMoisture.toFixed(1) + '%');
    lowMoistureElements.forEach(el => el.textContent = lowMoisture);
    goodMoistureElements.forEach(el => el.textContent = goodMoisture);
    avgBatteryElements.forEach(el => el.textContent = avgBattery.toFixed(1) + '%');
    
    // Update sensor status panel visibility
    const panel = document.getElementById('sensor-status-panel');
    if (panel && total > 0) {
        panel.style.display = 'block';
    }
    
    // Add alert if many sensors have low moisture
    if (lowMoisture > total * 0.2) {
        addAlert('warning', `${lowMoisture} sensors have low moisture levels (<30%)`);
    }
    
    // Update charts
    if (chartMoisture) {
        chartMoisture.data.datasets[0].data = [lowMoisture, goodMoisture, highMoisture];
        chartMoisture.update();
    }
}

function updateSoilSensor() {
    fetchSensorData();
}

// ===== LIGHTS MANAGEMENT =====

function updateLightsSidebar() {
    const list = document.getElementById('lights-list');
    if (!list) return;
    
    list.innerHTML = '';
    
    const lightIds = Object.keys(lightsMarkers);
    
    if (lightIds.length === 0) {
        list.innerHTML = '<li style="padding: 20px; text-align: center; color: #64748b;">No lights loaded</li>';
        return;
    }
    
    // Update count
    document.getElementById('lights-count').textContent = `(${lightIds.length} lights)`;
    
    // Display first 20 lights (for performance)
    const lightsToShow = lightIds.slice(0, 20);
    
    lightsToShow.forEach(fid => {
        const marker = lightsMarkers[fid];
        if (marker) {
            const li = createLightListItem(fid, marker);
            list.appendChild(li);
        }
    });
    
    // Show "more" indicator if there are more lights
    if (lightIds.length > 20) {
        const moreItem = document.createElement('li');
        moreItem.innerHTML = `
            <div style="text-align: center; padding: 10px; color: #64748b; font-style: italic;">
                ... and ${lightIds.length - 20} more lights
            </div>
        `;
        list.appendChild(moreItem);
    }
}

function createLightListItem(fid, marker) {
    const li = document.createElement('li');
    li.className = 'light-item';
    
    // Determine status based on icon
    let status = 'on';
    let statusClass = 'status-on';
    
    if (marker.options.icon === icons.lightOff) {
        status = 'off';
        statusClass = 'status-off';
        li.classList.add('off');
    } else if (marker.options.icon === icons.lightFaulty) {
        status = 'faulty';
        statusClass = 'status-faulty';
        li.classList.add('faulty');
    }
    
    li.innerHTML = `
        <div class="light-header">
            <span class="light-id">Light #${fid}</span>
            <span class="last-update">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        </div>
        <div>Status: <span class="${statusClass}">${status.toUpperCase()}</span></div>
        <div style="font-size: 11px; color: #64748b; margin-top: 4px;">
            Click to zoom to location
        </div>
    `;
    
    // Add click events
    li.addEventListener('click', () => {
        map.setView(marker.getLatLng(), 18);
        marker.openPopup();
    });
    
    return li;
}

function refreshLightsData() {
    if (!lightsLayer || Object.keys(lightsMarkers).length === 0) {
        showNotification("Lights layer not loaded yet", 'warning');
        return;
    }
    
    // Only update if live updates are enabled
    if (isLiveUpdates) {
        Object.keys(lightsMarkers).forEach(fid => {
            const marker = lightsMarkers[fid];
            if (marker) {
                const random = Math.random();
                
                // 70% on, 25% off, 5% faulty
                if (random < 0.05) {
                    marker.setIcon(icons.lightFaulty);
                } else if (random < 0.3) {
                    marker.setIcon(icons.lightOff);
                } else {
                    marker.setIcon(icons.light);
                }
                
                // Update popup
                updateLightPopup(marker, fid);
            }
        });
        
        updateLightsSidebar();
        updateLightsStatistics();
        showNotification("Lights status refreshed", 'success');
        
        // Update last update time
        lastUpdateTime = new Date();
        updateTimeDisplay();
    }
}

function updateLightPopup(marker, fid) {
    const status = marker.options.icon === icons.lightFaulty ? 'faulty' : 
                  marker.options.icon === icons.lightOff ? 'off' : 'on';
    
    const popupContent = `
        <div style="min-width: 200px;">
            <h4 style="margin: 0 0 10px 0; color: #3b82f6;">💡 Light #${fid}</h4>
            <table style="width: 100%; border-collapse: collapse;">
                <tr>
                    <td style="padding: 4px; color: #64748b;">Status:</td>
                    <td style="padding: 4px;">
                        <span class="status-${status}" style="font-weight: bold;">${status.toUpperCase()}</span>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 4px; color: #64748b;">Last Update:</td>
                    <td style="padding: 4px;">${new Date().toLocaleTimeString()}</td>
                </tr>
                <tr>
                    <td style="padding: 4px; color: #64748b;">Location:</td>
                    <td style="padding: 4px;">
                        ${marker.getLatLng().lat.toFixed(6)}, ${marker.getLatLng().lng.toFixed(6)}
                    </td>
                </tr>
            </table>
        </div>
    `;
    
    marker.bindPopup(popupContent);
}

function toggleAutoRefresh() {
    const checkbox = document.getElementById('auto-refresh-toggle');
    
    if (checkbox.checked) {
        autoRefreshInterval = setInterval(refreshSensorData, 30000);
        showNotification("Auto-refresh enabled (every 30 seconds)", 'info');
    } else {
        if (autoRefreshInterval) {
            clearInterval(autoRefreshInterval);
            autoRefreshInterval = null;
            showNotification("Auto-refresh disabled", 'info');
        }
    }
}

// ===== LIVE UPDATES =====

function toggleLiveUpdates() {
    const label = document.getElementById('live-update-label');
    
    if (isLiveUpdates) {
        stopLiveUpdates();
        if (label) label.textContent = 'Start Live Updates';
        showNotification("Live updates stopped", 'info');
    } else {
        startLiveUpdates();
        if (label) label.textContent = 'Stop Live Updates';
        showNotification("Live updates started", 'success');
    }
    
    isLiveUpdates = !isLiveUpdates;
}

function startLiveUpdates() {
    // Optimized: Update less frequently and batch DOM updates
    liveUpdateInterval = setInterval(() => {
        // Update sensors periodically
        fetchSensorData();
        
        // Batch DOM updates using requestAnimationFrame
        requestAnimationFrame(() => {
            if (typeof updateSensorsSidebar === 'function') {
                updateSensorsSidebar();
            }
            const sensors = Object.values(sensorMarkers).map(m => ({
                moisture: m.options.moisture || 50,
                battery: m.options.battery || 100
            }));
            updateSensorStatistics(sensors);
            
            // Update last update time
            lastUpdateTime = new Date();
            updateTimeDisplay();
        });
        
    }, 10000); // Every 10 seconds (reduced from 3s for better performance)
}

function stopLiveUpdates() {
    if (liveUpdateInterval) {
        clearInterval(liveUpdateInterval);
        liveUpdateInterval = null;
    }
}

function startPeriodicUpdates() {
    // Update statistics every 30 seconds
    setInterval(updateAllStatistics, 30000);
    
    // Update time display every minute
    setInterval(updateTimeDisplay, 60000);
}

// ===== STATISTICS =====

function initStatistics() {
    console.log("📊 Initializing statistics...");
    
    // Initial update
    updateAllStatistics();
}

function updateAllStatistics() {
    updateFeatureCounts();
    updateDataFreshness();
    
    // Update charts if they exist
    if (chartMoisture) updateMoistureChart();
    if (chartDistribution) updateDistributionChart();
}

// Statistics are now handled by updateSensorStatistics

function updateFeatureCounts() {
    let totalFeatures = 0;
    
    Object.entries(allLayers).forEach(([name, layer]) => {
        let count = 0;
        if (layer.eachLayer) {
            layer.eachLayer(() => count++);
        }
        totalFeatures += count;
    });
    
    return { totalFeatures };
}

function updateDataFreshness() {
    if (!lastUpdateTime) return;
    
    const now = new Date();
    const diffMinutes = Math.floor((now - lastUpdateTime) / (1000 * 60));
    
    // Show warning if data is old
    if (diffMinutes > 60) {
        addAlert('warning', `Data is ${diffMinutes} minutes old. Consider refreshing.`);
    }
}

// ===== CHARTS =====

function initCharts() {
    console.log("📈 Initializing charts...");
    
    // Sensor moisture status chart
    const moistureCtx = document.getElementById('sensor-moisture-chart');
    if (moistureCtx) {
        chartMoisture = new Chart(moistureCtx, {
            type: 'doughnut',
            data: {
                labels: ['Low (<30%)', 'Good (30-70%)', 'High (>70%)'],
                datasets: [{
                    data: [0, 0, 0],
                    backgroundColor: [
                        '#ef4444',
                        '#10b981',
                        '#f59e0b'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    title: {
                        display: true,
                        text: 'Soil Moisture Distribution'
                    }
                }
            }
        });
    }
    
    // Feature distribution chart
    const distributionCtx = document.getElementById('feature-distribution-chart');
    if (distributionCtx) {
        chartDistribution = new Chart(distributionCtx, {
            type: 'bar',
            data: {
                labels: ['Trees', 'Grass', 'Buildings', 'Sprinklers', 'Sensors'],
                datasets: [{
                    label: 'Feature Count',
                    data: [0, 0, 0, 0, 0],
                    backgroundColor: [
                        '#22c55e',
                        '#86efac',
                        '#64748b',
                        '#3b82f6',
                        '#10b981'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            precision: 0
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: 'Feature Distribution'
                    }
                }
            }
        });
    }
}

function updateMoistureChart() {
    if (!chartMoisture) return;
    
    const sensors = Object.values(sensorMarkers);
    let low = 0, good = 0, high = 0;
    
    sensors.forEach(marker => {
        const moisture = marker.options.moisture || 50;
        if (moisture < 30) low++;
        else if (moisture > 70) high++;
        else good++;
    });
    
    chartMoisture.data.datasets[0].data = [low, good, high];
    chartMoisture.update();
}

function updateDistributionChart() {
    if (!chartDistribution) return;
    
    const counts = [];
    ['trees', 'grass', 'buildings', 'sprinklers', 'sensors'].forEach(layerName => {
        const layer = allLayers[layerName];
        let count = 0;
        if (layer && layer.eachLayer) {
            layer.eachLayer(() => count++);
        }
        counts.push(count);
    });
    
    chartDistribution.data.datasets[0].data = counts;
    chartDistribution.update();
}

// ===== DRAWING TOOLS =====

function initDrawingTools() {
    console.log("✏️ Initializing drawing tools...");
    
    // Initialize draw control
    drawControl = new L.Control.Draw({
        draw: {
            polygon: {
                allowIntersection: false,
                drawError: {
                    color: '#ef4444',
                    message: 'Invalid polygon shape'
                },
                shapeOptions: {
                    color: '#3b82f6',
                    fillColor: '#3b82f6',
                    fillOpacity: 0.2
                }
            },
            polyline: {
                shapeOptions: {
                    color: '#10b981',
                    weight: 3
                }
            },
            rectangle: {
                shapeOptions: {
                    color: '#f59e0b',
                    fillColor: '#f59e0b',
                    fillOpacity: 0.2
                }
            },
            circle: {
                shapeOptions: {
                    color: '#ef4444',
                    fillColor: '#ef4444',
                    fillOpacity: 0.2
                }
            },
            marker: {
                icon: icons.sensor
            }
        },
        edit: {
            featureGroup: drawnItems
        }
    });
    
    // Add event listeners for drawing
    map.on(L.Draw.Event.CREATED, function(e) {
        const layer = e.layer;
        drawnItems.addLayer(layer);
        
        // Calculate measurements
        if (layer instanceof L.Polygon || layer instanceof L.Rectangle) {
            const area = calculateArea(layer.getBounds());
            showNotification(`Area drawn: ${Math.round(area)} m²`, 'info');
        } else if (layer instanceof L.Polyline) {
            const length = calculateLength(layer.getLatLngs());
            showNotification(`Line drawn: ${Math.round(length)} m`, 'info');
        }
    });
}

function toggleDrawingTools() {
    const panel = document.getElementById('drawing-tools');
    if (panel) {
        if (panel.style.display === 'flex') {
            panel.style.display = 'none';
            map.removeControl(drawControl);
        } else {
            panel.style.display = 'flex';
            map.addControl(drawControl);
        }
    }
}

function closeDrawingTools() {
    const panel = document.getElementById('drawing-tools');
    if (panel) {
        panel.style.display = 'none';
        map.removeControl(drawControl);
    }
}

function startDrawing(type) {
    switch(type) {
        case 'rectangle':
            new L.Draw.Rectangle(map, drawControl.options.draw.rectangle).enable();
            break;
        case 'polygon':
            new L.Draw.Polygon(map, drawControl.options.draw.polygon).enable();
            break;
        case 'circle':
            new L.Draw.Circle(map, drawControl.options.draw.circle).enable();
            break;
        case 'line':
            new L.Draw.Polyline(map, drawControl.options.draw.polyline).enable();
            break;
        case 'marker':
            new L.Draw.Marker(map, drawControl.options.draw.marker).enable();
            break;
    }
}

function clearDrawings() {
    drawnItems.clearLayers();
    showNotification("All drawings cleared", 'info');
}

function calculateArea(bounds) {
    // Simple area calculation (approximate)
    const latDiff = bounds.getNorth() - bounds.getSouth();
    const lngDiff = bounds.getEast() - bounds.getWest();
    
    // Convert to meters (approximate)
    const latDiffMeters = latDiff * 111000;
    const lngDiffMeters = lngDiff * 111000 * Math.cos((bounds.getNorth() + bounds.getSouth()) / 2 * Math.PI / 180);
    
    return Math.abs(latDiffMeters * lngDiffMeters);
}

function calculateLength(latlngs) {
    let total = 0;
    for (let i = 1; i < latlngs.length; i++) {
        total += latlngs[i-1].distanceTo(latlngs[i]);
    }
    return total;
}

// ===== ATTRIBUTE TABLE =====

function showAttributeTablePanel() {
    const drawer = document.getElementById('attr-drawer');
    if (drawer) {
        drawer.style.display = 'flex';
        populateAttributeTable();
    }
}

function closeAttributeTablePanel() {
    const drawer = document.getElementById('attr-drawer');
    if (drawer) drawer.style.display = 'none';
}

function populateAttributeTable() {
    const select = document.getElementById('attr-layer-select');
    if (!select) return;
    
    const layerName = select.value;
    const layer = allLayers[layerName];
    
    if (!layer) {
        clearTable();
        return;
    }
    
    // Collect all features
    const features = [];
    if (layer.eachLayer) {
        layer.eachLayer(l => {
            if (l.feature) {
                features.push(l.feature);
            }
        });
    }
    
    if (features.length === 0) {
        clearTable();
        return;
    }
    
    // Get all property keys
    const keys = new Set();
    features.forEach(feature => {
        Object.keys(feature.properties).forEach(key => keys.add(key));
    });
    const allKeys = Array.from(keys);
    
    // Store data for pagination
    currentTableData = features;
    totalRecords = features.length;
    
    // Render table
    renderTablePage(allKeys, features.slice(0, 50)); // Show first 50 records
}

function clearTable() {
    document.getElementById('attr-table-head').innerHTML = '';
    document.getElementById('attr-table-body').innerHTML = '';
}

function renderTablePage(keys, data) {
    const thead = document.getElementById('attr-table-head');
    const tbody = document.getElementById('attr-table-body');
    
    if (!thead || !tbody) return;
    
    // Clear table
    thead.innerHTML = '';
    tbody.innerHTML = '';
    
    // Create header
    const headerRow = document.createElement('tr');
    keys.forEach(key => {
        const th = document.createElement('th');
        th.textContent = key;
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    
    // Create rows
    data.forEach(feature => {
        const row = document.createElement('tr');
        
        keys.forEach(key => {
            const td = document.createElement('td');
            const value = feature.properties[key] || '';
            
            // Add status classes
            if (key.toLowerCase().includes('status')) {
                td.className = `status-${value.toLowerCase()}`;
            }
            
            td.textContent = value;
            row.appendChild(td);
        });
        
        tbody.appendChild(row);
    });
}

function searchTable() {
    const searchTerm = document.getElementById('attr-search').value.toLowerCase();
    
    if (!searchTerm) {
        populateAttributeTable();
        return;
    }
    
    const layerName = document.getElementById('attr-layer-select').value;
    const layer = allLayers[layerName];
    
    if (!layer) return;
    
    const filteredData = [];
    
    if (layer.eachLayer) {
        layer.eachLayer(l => {
            if (l.feature && l.feature.properties) {
                const properties = l.feature.properties;
                
                // Check if any property contains the search term
                const matches = Object.values(properties).some(value => 
                    String(value).toLowerCase().includes(searchTerm)
                );
                
                if (matches) {
                    filteredData.push(l.feature);
                }
            }
        });
    }
    
    // Get all property keys
    const keys = new Set();
    filteredData.forEach(feature => {
        Object.keys(feature.properties).forEach(key => keys.add(key));
    });
    const allKeys = Array.from(keys);
    
    // Render filtered data
    renderTablePage(allKeys, filteredData.slice(0, 50));
}

// ===== ALERT SYSTEM =====

function initAlertSystem() {
    console.log("⚠️ Initializing alert system...");
    
    // Set up alert panel toggle
    const toggleBtn = document.getElementById('alert-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', toggleAlertsPanel);
    }
    
    // Add initial system alert
    addAlert('info', 'King Abdullah Garden GIS Dashboard initialized');
}

function addAlert(type, message) {
    const alertContent = document.getElementById('alert-content');
    if (!alertContent) return;
    
    const alertItem = document.createElement('div');
    alertItem.className = 'alert-item';
    
    const icons = {
        'error': '❌',
        'warning': '⚠️',
        'success': '✅',
        'info': 'ℹ️'
    };
    
    const icon = icons[type] || '📢';
    const time = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    
    alertItem.innerHTML = `
        <span class="alert-icon">${icon}</span>
        <span class="alert-message">${message}</span>
        <span class="alert-time">${time}</span>
        <button class="alert-close" onclick="this.parentElement.remove()">✕</button>
    `;
    
    // Add to beginning
    alertContent.insertBefore(alertItem, alertContent.firstChild);
    
    // Limit to 5 alerts
    const alerts = alertContent.querySelectorAll('.alert-item');
    if (alerts.length > 5) {
        alertContent.removeChild(alerts[alerts.length - 1]);
    }
    
    // Show notification for important alerts
    if (type === 'error' || type === 'warning') {
        showNotification(message, type);
    }
}

function toggleAlertsPanel() {
    const content = document.getElementById('alert-content');
    const toggleBtn = document.getElementById('alert-toggle');
    
    if (content && toggleBtn) {
        if (content.classList.contains('collapsed')) {
            content.classList.remove('collapsed');
            toggleBtn.classList.add('expanded');
        } else {
            content.classList.add('collapsed');
            toggleBtn.classList.remove('expanded');
        }
    }
}

// ===== NOTIFICATION SYSTEM =====

function showNotification(message, type = 'info') {
    console.log(`📢 Notification [${type}]: ${message}`);
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const icons = {
        'success': '✅',
        'error': '❌',
        'warning': '⚠️',
        'info': 'ℹ️'
    };
    
    notification.innerHTML = `
        <span class="notification-icon">${icons[type] || '📢'}</span>
        <span class="notification-message">${message}</span>
        <button class="notification-close" onclick="this.parentElement.remove()">✕</button>
    `;
    
    // Add to DOM
    document.body.appendChild(notification);
    
    // Remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

function addNotificationStyles() {
    // Styles are already in CSS
}

// ===== HELPER FUNCTIONS =====

function createEnhancedPopup(feature, type) {
    const properties = feature.properties || {};
    const coordinates = feature.geometry?.coordinates || [];
    
    let content = `
        <div style="max-width: 300px;">
            <h4 style="margin: 0 0 10px 0; color: #3b82f6;">
                ${getTypeIcon(type)} ${type.charAt(0).toUpperCase() + type.slice(1)}
            </h4>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
    `;
    
    // Add all properties
    Object.entries(properties).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
            content += `
                <tr>
                    <td style="padding: 4px; color: #64748b; vertical-align: top;">${key}:</td>
                    <td style="padding: 4px; vertical-align: top;">${value}</td>
                </tr>
            `;
        }
    });
    
    // Add coordinates if available
    if (coordinates.length >= 2) {
        content += `
            <tr>
                <td style="padding: 4px; color: #64748b;">Latitude:</td>
                <td style="padding: 4px;">${coordinates[1].toFixed(6)}</td>
            </tr>
            <tr>
                <td style="padding: 4px; color: #64748b;">Longitude:</td>
                <td style="padding: 4px;">${coordinates[0].toFixed(6)}</td>
            </tr>
        `;
    }
    
    content += `
            </table>
        </div>
    `;
    
    return content;
}

function getTypeIcon(type) {
    const icons = {
        'tree': '🌳',
        'grass': '🌱',
        'building': '🏢',
        'sprinkler': '💧',
        'light': '💡',
        'sensor': '🌡️'
    };
    return icons[type] || '📍';
}

// ===== LAYER CONTROLS =====

function toggleLayer(layerName) {
    const checkbox = document.getElementById(`chk-${layerName}`);
    const layer = allLayers[layerName];
    
    if (!layer) {
        console.warn(`Layer ${layerName} not found in allLayers`);
        return;
    }
    
    // Check if clustering is enabled
    const clusterCheckbox = document.getElementById('cluster-toggle');
    const isClustering = clusterCheckbox && clusterCheckbox.checked;
    const isPointLayer = ['trees', 'sprinklers', 'sensors'].includes(layerName);
    
    if (checkbox.checked) {
        // Remove from map/cluster first to avoid duplicates
        if (map.hasLayer(layer)) {
            map.removeLayer(layer);
        }
        if (markerCluster && markerCluster.hasLayer(layer)) {
            markerCluster.removeLayer(layer);
        }
        
        // Add to cluster if clustering is enabled and it's a point layer
        if (isClustering && isPointLayer) {
            if (!markerCluster) {
                markerCluster = L.markerClusterGroup({
                    maxClusterRadius: 40,
                    spiderfyOnMaxZoom: true,
                    showCoverageOnHover: false,
                    zoomToBoundsOnClick: true
                });
                map.addLayer(markerCluster);
            }
            markerCluster.addLayer(layer);
            console.log(`✅ Added ${layerName} to cluster`);
        } else {
            layer.addTo(map);
            console.log(`✅ Added ${layerName} to map`);
        }
    } else {
        // Remove from map or cluster
        if (map.hasLayer(layer)) {
            map.removeLayer(layer);
        }
        if (markerCluster && markerCluster.hasLayer(layer)) {
            markerCluster.removeLayer(layer);
        }
        console.log(`✅ Removed ${layerName} from map`);
    }
}

function toggleSensor() {
    // This is now handled by toggleLayer('sensors')
    toggleLayer('sensors');
}

function toggleSensorPanel() {
    const checkbox = document.getElementById('chk-sensor-panel');
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        sidebar.style.display = checkbox.checked ? 'flex' : 'none';
    }
}

function toggleClustering() {
    const checkbox = document.getElementById('cluster-toggle');
    
    if (checkbox.checked) {
        if (!markerCluster) {
            markerCluster = L.markerClusterGroup({
                maxClusterRadius: 40,
                spiderfyOnMaxZoom: true,
                showCoverageOnHover: false,
                zoomToBoundsOnClick: true
            });
        }
        
        // Add point layers to cluster
        ['trees', 'sprinklers', 'sensors'].forEach(layerName => {
            const layer = allLayers[layerName];
            if (layer) {
                map.removeLayer(layer);
                markerCluster.addLayer(layer);
            }
        });
        
        map.addLayer(markerCluster);
        showNotification("Clustering enabled", 'info');
    } else {
        if (markerCluster) {
            map.removeLayer(markerCluster);
            markerCluster = null;
            
            // Re-add layers individually
            ['trees', 'sprinklers', 'sensors'].forEach(layerName => {
                const layer = allLayers[layerName];
                const checkbox = document.getElementById(`chk-${layerName}`);
                if (layer && checkbox && checkbox.checked) {
                    map.addLayer(layer);
                }
            });
            
            showNotification("Clustering disabled", 'info');
        }
    }
}

// ===== DARK MODE =====

function toggleDarkMode() {
    const checkbox = document.getElementById('dark-toggle');
    const body = document.body;
    
    if (checkbox.checked) {
        body.classList.add('dark-mode');
        localStorage.setItem('darkMode', 'enabled');
        showNotification("Dark mode enabled", 'info');
    } else {
        body.classList.remove('dark-mode');
        localStorage.setItem('darkMode', 'disabled');
        showNotification("Light mode enabled", 'info');
    }
}

function initDarkMode() {
    const savedMode = localStorage.getItem('darkMode');
    const checkbox = document.getElementById('dark-toggle');
    
    if (savedMode === 'enabled') {
        document.body.classList.add('dark-mode');
        if (checkbox) checkbox.checked = true;
    }
}

// ===== LAYER PRESETS =====

function initLayerPresets() {
    console.log("💾 Initializing layer presets...");
    
    // Load saved presets from localStorage
    const savedPresets = localStorage.getItem('gisLayerPresets');
    if (savedPresets) {
        layerPresets = JSON.parse(savedPresets);
    } else {
        layerPresets = defaultPresets;
        saveLayerPresets();
    }
}

function saveLayerPresets() {
    localStorage.setItem('gisLayerPresets', JSON.stringify(layerPresets));
}

function applyPreset(presetId) {
    if (layerPresets[presetId]) {
        const preset = layerPresets[presetId];
        
        // Apply theme
        if (preset.theme) {
            changeMapTheme(preset.theme);
        }
        
        // Apply layer states
        if (preset.layers) {
            Object.keys(preset.layers).forEach(layerName => {
                const checkbox = document.getElementById(`chk-${layerName}`);
                const layer = allLayers[layerName];
                
                if (checkbox && layer) {
                    checkbox.checked = preset.layers[layerName];
                    
                    if (preset.layers[layerName]) {
                        map.addLayer(layer);
                    } else {
                        map.removeLayer(layer);
                    }
                }
            });
        }
        
        showNotification(`Applied preset: ${preset.name}`, 'success');
    }
}

function saveCurrentPreset() {
    const name = prompt('Enter a name for this preset:', 'Custom Preset');
    if (name) {
        const presetId = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
        const layers = {};
        
        // Get current layer states
        Object.keys(allLayers).forEach(layerName => {
            const checkbox = document.getElementById(`chk-${layerName}`);
            layers[layerName] = checkbox ? checkbox.checked : false;
        });
        
        // Save preset
        layerPresets[presetId] = {
            name: name,
            layers: layers,
            theme: currentMapTheme
        };
        
        saveLayerPresets();
        showNotification(`Preset "${name}" saved successfully`, 'success');
    }
}

// ===== TIME CONTROLS =====

function initTimeControls() {
    console.log("⏱️ Initializing time controls...");
    
    const slider = document.getElementById('time-slider');
    if (slider) {
        // Set initial time label
        updateTimeLabel(50);
    }
}

function updateTimeLabel(value) {
    const label = document.getElementById('current-time-label');
    if (label) {
        const offset = (value - 50) * 12; // 50 = now, +/- 600 minutes
        
        if (value < 25) {
            label.textContent = `-${Math.abs(offset)}min`;
        } else if (value > 75) {
            label.textContent = `+${offset}min`;
        } else {
            label.textContent = 'Now';
        }
    }
}

function applyTimeFilter(value) {
    const offset = (value - 50) * 12; // minutes from now
    
    if (Math.abs(offset) > 30) {
        showNotification(`Time filter applied: ${offset > 0 ? 'Future' : 'Past'} view`, 'info');
    } else {
        showNotification("Time filter reset to current", 'info');
    }
}

// ===== SEARCH FUNCTIONALITY =====

function runSearch() {
    const searchInput = document.getElementById('search-input');
    const query = searchInput.value.trim();
    
    if (!query) {
        showNotification("Please enter a search term", 'warning');
        return;
    }
    
    // Search through all layers
    let found = false;
    
    Object.entries(allLayers).forEach(([layerName, layer]) => {
        if (found) return;
        
        if (layer.eachLayer) {
            layer.eachLayer(l => {
                if (found) return;
                
                if (l.feature && l.feature.properties) {
                    const properties = l.feature.properties;
                    
                    // Check all properties for match
                    for (const [key, value] of Object.entries(properties)) {
                        if (String(value).toLowerCase().includes(query.toLowerCase())) {
                            found = true;
                            
                            // Zoom to feature
                            if (l.getLatLng) {
                                map.setView(l.getLatLng(), 18);
                                l.openPopup();
                                showNotification(`Found "${query}" in ${layerName}: ${key} = ${value}`, 'success');
                            }
                            
                            return;
                        }
                    }
                }
            });
        }
    });
    
    if (!found) {
        showNotification(`No results found for "${query}"`, 'warning');
    }
}

function clearSearch() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.value = '';
    
    map.closePopup();
    showNotification("Search cleared", 'info');
}

function openAdvancedSearch() {
    showNotification("Advanced search panel would open here", 'info');
}

// ===== PANEL CONTROLS =====

function showStatsPanel() {
    const panel = document.getElementById('stats-panel');
    if (panel) {
        panel.style.display = 'flex';
        
        // Update charts
        updateMoistureChart();
        updateDistributionChart();
    }
}

function closeStatsPanel() {
    const panel = document.getElementById('stats-panel');
    if (panel) panel.style.display = 'none';
}

function showExportPanel() {
    showNotification("Export panel would open here", 'info');
}

function closeExportPanel() {
    // Implementation for export panel
}

function closeAllPanels() {
    closeStatsPanel();
    closeAttributeTablePanel();
    closeDrawingTools();
}

// ===== MAP CONTROLS =====

function zoomToAll() {
    const bounds = L.latLngBounds([]);
    
    Object.values(allLayers).forEach(layer => {
        if (layer && layer.getBounds) {
            try {
                bounds.extend(layer.getBounds());
            } catch (e) {
                console.warn('Could not extend bounds for layer:', e);
            }
        }
    });
    
    if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50] });
        showNotification("Zoomed to all features", 'success');
    } else {
        showNotification("No features to zoom to", 'warning');
    }
}

function showAllLayers() {
    // Check all checkboxes
    document.querySelectorAll('#layer-panel input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = true;
    });
    
    // Add all layers to map
    Object.entries(allLayers).forEach(([name, layer]) => {
        if (layer) {
            map.addLayer(layer);
        }
    });
    
    // Show sensors if they exist
    if (sensorsLayer && !map.hasLayer(sensorsLayer)) {
        map.addLayer(sensorsLayer);
    }
    
    showNotification("All layers enabled", 'success');
}

function refreshAllData() {
    // Update sensors
    refreshSensorData();
    
    // Update statistics
    updateAllStatistics();
    
    showNotification("All data refreshed", 'success');
}

// ===== LOADING MANAGEMENT =====

function showLoading(show) {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.style.display = show ? 'flex' : 'none';
    }
}

function updateTimeDisplay() {
    const timeElement = document.getElementById('update-time');
    if (timeElement && lastUpdateTime) {
        const now = new Date();
        const diffMs = now - lastUpdateTime;
        const diffSec = Math.floor(diffMs / 1000);
        
        if (diffSec < 60) {
            timeElement.textContent = `${diffSec} seconds ago`;
        } else if (diffSec < 3600) {
            timeElement.textContent = `${Math.floor(diffSec / 60)} minutes ago`;
        } else {
            timeElement.textContent = `${Math.floor(diffSec / 3600)} hours ago`;
        }
    }
}

function handleResize() {
    // Update any responsive elements
    const width = window.innerWidth;
    
    if (width < 1200) {
        // Mobile view adjustments
        document.getElementById('layer-panel').style.transform = 'translateX(-100%)';
        document.getElementById('sidebar').style.transform = 'translateX(100%)';
    } else {
        // Desktop view
        document.getElementById('layer-panel').style.transform = 'translateX(0)';
        document.getElementById('sidebar').style.transform = 'translateX(0)';
    }
}

// ===== EXPORT FUNCTIONS =====

function downloadAttributeCSV() {
    showNotification("CSV export would download current table data", 'info');
}

// ===== INITIALIZE APPLICATION =====

// Start the application when DOM is fully loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    // DOM already loaded
    initApp();
}

// Mobile Toggle Functions
function toggleLayerPanel() {
    const panel = document.getElementById('layer-panel');
    if (panel) {
        panel.classList.toggle('show');
    }
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        sidebar.classList.toggle('show');
    }
}

// Export functions to global scope for HTML event handlers
window.toggleLayerPanel = toggleLayerPanel;
window.toggleSidebar = toggleSidebar;
window.runSearch = runSearch;
window.clearSearch = clearSearch;
window.toggleClustering = toggleClustering;
window.toggleDarkMode = toggleDarkMode;
window.showAttributeTablePanel = showAttributeTablePanel;
window.closeAttributeTablePanel = closeAttributeTablePanel;
window.zoomToAll = zoomToAll;
window.showAllLayers = showAllLayers;
window.toggleLayer = toggleLayer;
window.toggleSensor = toggleSensor;
window.toggleSensorPanel = toggleSensorPanel;
window.refreshSensorData = refreshSensorData;
window.refreshAllData = refreshAllData;
window.toggleAutoRefresh = toggleAutoRefresh;
window.changeMapTheme = changeMapTheme;
window.showStatsPanel = showStatsPanel;
window.closeStatsPanel = closeStatsPanel;
window.toggleDrawingTools = toggleDrawingTools;
window.closeDrawingTools = closeDrawingTools;
window.startDrawing = startDrawing;
window.clearDrawings = clearDrawings;
window.openAdvancedSearch = openAdvancedSearch;
window.applyPreset = applyPreset;
window.saveCurrentPreset = saveCurrentPreset;
window.sortTable = () => {}; // Placeholder
window.prevPage = () => {}; // Placeholder
window.nextPage = () => {}; // Placeholder
window.searchTable = searchTable;
window.populateAttributeTable = populateAttributeTable;
window.toggleLiveUpdates = toggleLiveUpdates;
window.downloadAttributeCSV = downloadAttributeCSV;
window.toggleAlertsPanel = toggleAlertsPanel;
window.toggleMeasureTool = () => showNotification("Measurement tool would activate", 'info');
window.toggleBufferTool = () => showNotification("Buffer tool would activate", 'info');

console.log("🚀 King Abdullah Garden Advanced GIS Dashboard loaded!");