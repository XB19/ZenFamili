/** Position du client : celle du téléphone quand il l'autorise, sinon le centre de Lomé
 * (distances et tri des lieux). */
export interface LatLng {
  lat: number;
  lng: number;
}

export const DEFAULT_POSITION: LatLng = { lat: 6.1725, lng: 1.2314 };

let current: LatLng = DEFAULT_POSITION;
let located = false;

export const userPosition = () => current;
export const isLocated = () => located;

/** Demande la position une fois ; `onChange` est appelé si elle est obtenue. */
export function locate(onChange: (p: LatLng) => void) {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      located = true;
      onChange(current);
    },
    () => undefined,
    { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
  );
}
