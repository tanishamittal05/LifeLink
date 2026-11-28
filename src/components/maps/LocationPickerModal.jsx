import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { MapView } from './MapView';
import { MapPin, Navigation, Search, Check } from 'lucide-react';
import { useEmergency } from '../../context/EmergencyContext';

const COMMON_LANDMARKS = [
  { name: 'Connaught Place Central, New Delhi', lat: 28.6315, lon: 77.2167 },
  { name: 'AIIMS Metro & Ring Road, New Delhi', lat: 28.5672, lon: 77.2100 },
  { name: 'Greater Kailash II (M-Block), South Delhi', lat: 28.5355, lon: 77.2432 },
  { name: 'Saket City Centre / Press Enclave, Delhi', lat: 28.5284, lon: 77.2114 },
  { name: 'Dhaula Kuan Intersection & Flyover', lat: 28.5910, lon: 77.1610 },
  { name: 'Noida Sector 18 Commercial Hub', lat: 28.5700, lon: 77.3200 },
  { name: 'Cyber City & DLF Phase 2, Gurugram', lat: 28.4900, lon: 77.0900 },
];

export const LocationPickerModal = ({ isOpen, onClose }) => {
  const { userLocation, setManualLocation, requestCurrentLocation } = useEmergency();
  const [selectedCoords, setSelectedCoords] = useState({
    lat: userLocation.lat ?? 28.6139,
    lon: userLocation.lon ?? 77.2090,
  });
  const [selectedAddress, setSelectedAddress] = useState(userLocation.address || 'Selected Location');
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setSelectedCoords({
        lat: userLocation.lat ?? 28.6139,
        lon: userLocation.lon ?? 77.2090,
      });
      setSelectedAddress(userLocation.address || 'Selected Location');
    }
  }, [isOpen, userLocation]);

  const handleMapClick = (coords) => {
    setSelectedCoords(coords);
    setSelectedAddress(`Pinned Location (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)})`);
  };

  const handleLandmarkSelect = (landmark) => {
    setSelectedCoords({ lat: landmark.lat, lon: landmark.lon });
    setSelectedAddress(landmark.name);
  };

  const handleConfirm = () => {
    setManualLocation(selectedCoords.lat, selectedCoords.lon, selectedAddress);
    onClose();
  };

  const filteredLandmarks = COMMON_LANDMARKS.filter((l) =>
    l.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Select Your Location (GPS Fallback)" maxWidth="max-w-3xl">
      <div className="space-y-4">
        <p className="text-xs text-slate-600">
          If browser GPS is denied or unavailable, tap anywhere on the map or select a nearby landmark below to position your emergency request.
        </p>

        {/* GPS Re-request button */}
        <div className="flex items-center justify-between gap-3 bg-primary-50 p-3 rounded-xl border border-primary-200">
          <div className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-primary-600 animate-pulse" />
            <span className="text-xs font-semibold text-primary-900">
              Current: {selectedAddress}
            </span>
          </div>
          <button
            onClick={() => {
              requestCurrentLocation();
              onClose();
            }}
            className="text-xs font-bold text-primary-700 hover:text-primary-800 bg-white px-3 py-1.5 rounded-lg border border-primary-200 shadow-sm"
          >
            Retry Device GPS
          </button>
        </div>

        {/* Interactive Map Picker */}
        <div className="relative">
          <div className="absolute top-2 left-2 z-20 bg-white/90 backdrop-blur px-3 py-1 rounded-lg text-[11px] font-bold text-slate-700 shadow-sm border border-slate-200">
            📍 Click or tap on map to place pin
          </div>
          <MapView
            center={[selectedCoords.lat, selectedCoords.lon]}
            zoom={13}
            userLocation={{ lat: selectedCoords.lat, lon: selectedCoords.lon, address: selectedAddress }}
            onMapClick={handleMapClick}
            className="h-64 w-full"
          />
        </div>

        {/* Quick Landmark Shortcuts */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Common Landmarks & Sectors</span>
            <div className="relative w-48">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search landmark..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-primary-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
            {filteredLandmarks.map((lm, idx) => (
              <button
                key={idx}
                onClick={() => handleLandmarkSelect(lm)}
                className={`text-left p-2 rounded-xl text-xs font-medium border transition-colors flex items-center justify-between ${
                  selectedCoords.lat === lm.lat && selectedCoords.lon === lm.lon
                    ? 'bg-primary-50 text-primary-800 border-primary-300 font-bold'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <span className="truncate">{lm.name}</span>
                {selectedCoords.lat === lm.lat && selectedCoords.lon === lm.lon && (
                  <Check className="w-3.5 h-3.5 text-primary-600 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary-600 hover:bg-primary-700 text-white shadow-md transition-all flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Confirm Selected Location
          </button>
        </div>
      </div>
    </Modal>
  );
};
