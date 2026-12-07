/** Keep the original Skia palette while displaying Google's real geography. */
export const GOOGLE_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#E8EFE3' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#536555' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#F8FAF5' }] },
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#CFE0C8' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#C9DCEB' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#DFE7DA' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#F4ECD8' }] },
  { featureType: 'transit', elementType: 'labels', stylers: [{ visibility: 'off' }] },
];
