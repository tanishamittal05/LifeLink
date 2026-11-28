import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Polyline } from 'react-leaflet';
import L from 'leaflet';

// Custom HTML DivIcon generators for Leaflet
export const createUserIcon = () =>
  L.divIcon({
    className: 'custom-user-marker',
    html: `
      <div style="position:relative; width:28px; height:28px;">
        <span style="position:absolute; width:28px; height:28px; border-radius:9999px; background:#38bdf8; opacity:0.6; animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
        <div style="position:relative; width:28px; height:28px; border-radius:9999px; background:#0284c7; border:3px solid white; box-shadow:0 4px 6px -1px rgba(0,0,0,0.2); display:flex; align-items:center; justify-content:center;">
          <div style="width:8px; height:8px; border-radius:9999px; background:white;"></div>
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

export const createHospitalIcon = (isRecommended = false, suitability = 90) =>
  L.divIcon({
    className: 'custom-hospital-marker',
    html: `
      <div style="position:relative; cursor:pointer;">
        ${isRecommended ? '<span style="position:absolute; inset:-4px; border-radius:12px; background:#10b981; opacity:0.4; animation:pulse 2s infinite;"></span>' : ''}
        <div style="position:relative; width:34px; height:34px; border-radius:10px; background:${isRecommended ? '#059669' : '#0f172a'}; border:2px solid white; box-shadow:0 4px 8px rgba(0,0,0,0.3); display:flex; flex-direction:column; align-items:center; justify-content:center; color:white; font-family:sans-serif;">
          <span style="font-size:14px; font-weight:bold; line-height:1;">🏥</span>
          <span style="font-size:8px; font-weight:800; background:rgba(0,0,0,0.3); padding:0 3px; border-radius:4px; margin-top:1px;">${Math.round(suitability)}%</span>
        </div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

export const createAmbulanceIcon = (isSimulated = false) =>
  L.divIcon({
    className: 'custom-ambulance-marker',
    html: `
      <div style="position:relative; width:36px; height:36px; border-radius:12px; background:#dc2626; border:2.5px solid white; box-shadow:0 0 15px rgba(220,38,38,0.6); display:flex; align-items:center; justify-content:center; color:white; font-size:16px;">
        🚑
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

// Map click listener hook component
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick({ lat: e.latlng.lat, lon: e.latlng.lng });
      }
    },
  });
  return null;
};

export const MapView = ({
  center = [28.5355, 77.2432],
  zoom = 13,
  userLocation = null,
  hospitals = [],
  ambulances = [],
  routeCoordinates = null,
  onMapClick = null,
  selectedHospitalId = null,
  onHospitalSelect = null,
  className = "h-[450px] w-full",
}) => {
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-slate-200/90 shadow-soft ${className}`}>
      <MapContainer
        center={[
          typeof userLocation?.lat === 'number'
            ? userLocation.lat
            : typeof center?.[0] === 'number'
            ? center[0]
            : 28.6139,
          typeof userLocation?.lon === 'number'
            ? userLocation.lon
            : typeof center?.[1] === 'number'
            ? center[1]
            : 77.2090,
        ]}
        zoom={zoom}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {onMapClick && <MapClickHandler onMapClick={onMapClick} />}

        {/* User Geolocation Marker (rendered ONLY when real coordinates exist) */}
        {userLocation && typeof userLocation.lat === 'number' && typeof userLocation.lon === 'number' && (
          <Marker position={[userLocation.lat, userLocation.lon]} icon={createUserIcon()}>
            <Popup>
              <div className="p-1">
                <span className="text-[10px] font-bold uppercase text-primary-600 tracking-wider">Patient / Caller</span>
                <h4 className="font-bold text-xs text-slate-900 mt-0.5">{userLocation.address || "Your Location"}</h4>
                <p className="text-[11px] text-slate-500 mt-1">Coordinates: {userLocation.lat.toFixed(4)}, {userLocation.lon.toFixed(4)}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Hospital Markers */}
        {hospitals.map((hosp, idx) => {
          const hospLat = hosp.coordinates?.lat ?? hosp.lat;
          const hospLon = hosp.coordinates?.lon ?? hosp.lon;
          if (typeof hospLat !== 'number' || typeof hospLon !== 'number') return null;

          const isTop = idx === 0;
          const isSelected = selectedHospitalId === hosp.id;
          return (
            <Marker
              key={hosp.id}
              position={[hospLat, hospLon]}
              icon={createHospitalIcon(isTop || isSelected, hosp.suitabilityScore || 85)}
              eventHandlers={{
                click: () => onHospitalSelect && onHospitalSelect(hosp),
              }}
            >
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {hosp.suitabilityScore ? `${hosp.suitabilityScore}% Match` : 'Hospital'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {typeof hosp.drivingTimeMin === 'number' ? `${hosp.drivingTimeMin} mins` : 'ETA N/A'}
                    </span>
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 mt-1.5 leading-snug">{hosp.name}</h4>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{hosp.address}</p>
                  
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 font-medium">ICU Beds: <strong className="text-emerald-700">{hosp.beds?.availableIcu || 0}</strong></span>
                    <span className="text-slate-600 font-medium">ER Beds: <strong className="text-slate-900">{hosp.beds?.availableGeneral || 0}</strong></span>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Ambulance Markers */}
        {ambulances.map((amb) => {
          const ambLat = amb.currentLocation?.lat ?? amb.lat;
          const ambLon = amb.currentLocation?.lon ?? amb.lon;
          if (typeof ambLat !== 'number' || typeof ambLon !== 'number') return null;

          return (
            <Marker
              key={amb.id}
              position={[ambLat, ambLon]}
              icon={createAmbulanceIcon(amb.trackingSource === 'SIMULATED_DEMO_TRACKING')}
            >
              <Popup>
                <div className="p-2">
                  <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                    {amb.ambulanceType} Ambulance
                  </span>
                  <h4 className="font-bold text-xs text-slate-900 mt-1">{amb.vehicleNumber || amb.publicLabel}</h4>
                  <p className="text-[11px] text-slate-500">Status: {(amb.currentStatus || amb.status || '').replace(/_/g, ' ')}</p>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">Source: {amb.trackingSource || 'SIMULATED_DEMO_TRACKING'}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Route Polyline (if waypoints exist) */}
        {routeCoordinates && routeCoordinates.length > 1 && (
          <Polyline
            positions={routeCoordinates.map((c) => [c.lat, c.lon])}
            color="#dc2626"
            weight={4}
            opacity={0.8}
            dashArray="8, 6"
          />
        )}
      </MapContainer>
    </div>
  );
};
