/**
 * «Tu luz»: dónde está, más o menos, quien visita. Solo con la zona horaria del navegador (no se pide ubicación, no se
 * envía a ningún lado): la ciudad que da nombre a la zona. Si la zona no está en la tabla, no hay luz.
 */
const ZONAS: Record<string, [number, number]> = {
  'America/Bogota': [4.71, -74.07],
  'America/New_York': [40.71, -74.01],
  'America/Detroit': [42.33, -83.05],
  'America/Chicago': [41.88, -87.63],
  'America/Denver': [39.74, -104.99],
  'America/Phoenix': [33.45, -112.07],
  'America/Los_Angeles': [34.05, -118.24],
  'America/Anchorage': [61.22, -149.9],
  'Pacific/Honolulu': [21.31, -157.86],
  'America/Toronto': [43.65, -79.38],
  'America/Vancouver': [49.28, -123.12],
  'America/Mexico_City': [19.43, -99.13],
  'America/Monterrey': [25.69, -100.32],
  'America/Tijuana': [32.51, -117.04],
  'America/Guatemala': [14.63, -90.51],
  'America/El_Salvador': [13.69, -89.22],
  'America/Tegucigalpa': [14.07, -87.19],
  'America/Managua': [12.11, -86.24],
  'America/Costa_Rica': [9.93, -84.08],
  'America/Panama': [8.98, -79.52],
  'America/Havana': [23.11, -82.37],
  'America/Santo_Domingo': [18.49, -69.93],
  'America/Puerto_Rico': [18.47, -66.11],
  'America/Caracas': [10.48, -66.9],
  'America/Guayaquil': [-2.17, -79.92],
  'America/Lima': [-12.05, -77.04],
  'America/La_Paz': [-16.5, -68.15],
  'America/Santiago': [-33.45, -70.67],
  'America/Argentina/Buenos_Aires': [-34.6, -58.38],
  'America/Buenos_Aires': [-34.6, -58.38],
  'America/Montevideo': [-34.9, -56.16],
  'America/Asuncion': [-25.26, -57.58],
  'America/Sao_Paulo': [-23.55, -46.63],
  'America/Manaus': [-3.12, -60.02],
  'America/Fortaleza': [-3.73, -38.52],
  'Europe/Madrid': [40.42, -3.7],
  'Europe/Lisbon': [38.72, -9.14],
  'Europe/London': [51.51, -0.13],
  'Europe/Paris': [48.86, 2.35],
  'Atlantic/Canary': [28.12, -15.43],
}

export function youFromTimezone(): { lat: number; lon: number } | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    const p = ZONAS[tz]
    return p ? { lat: p[0], lon: p[1] } : null
  } catch {
    return null
  }
}
