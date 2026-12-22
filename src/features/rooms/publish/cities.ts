/**
 * Centro aproximado de algumas cidades portuguesas. Serve de fallback quando o
 * senhorio não usa a localização do dispositivo: o quarto fica marcado no
 * centro da cidade, nunca numa morada exata.
 */
const CITY_CENTERS: Record<string, { lat: number; lng: number }> = {
  lisboa: { lat: 38.7223, lng: -9.1393 },
  porto: { lat: 41.1579, lng: -8.6291 },
  braga: { lat: 41.5454, lng: -8.4265 },
  coimbra: { lat: 40.2033, lng: -8.4103 },
  aveiro: { lat: 40.6405, lng: -8.6538 },
  faro: { lat: 37.0194, lng: -7.9304 },
  setubal: { lat: 38.5244, lng: -8.8882 },
  evora: { lat: 38.5714, lng: -7.9098 },
  leiria: { lat: 39.7436, lng: -8.8071 },
  funchal: { lat: 32.6669, lng: -16.9241 },
  viseu: { lat: 40.6566, lng: -7.9122 },
  guimaraes: { lat: 41.4425, lng: -8.2918 },
  portimao: { lat: 37.1385, lng: -8.5376 },
  viana: { lat: 41.6918, lng: -8.8344 },
};

// Centro de Portugal, usado quando a cidade não está no mapa acima.
const FALLBACK = { lat: 39.5, lng: -8.0 };

const normalize = (city: string) =>
  city
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export function cityCenter(city: string): { lat: number; lng: number } {
  return CITY_CENTERS[normalize(city)] ?? FALLBACK;
}

/** Arredonda para 3 casas decimais (~100 m) para nunca expor a morada exata. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * A localização é o centro de uma cidade (o quarto foi publicado sem GPS)?
 * Os centros têm 4 casas decimais e as posições do GPS são arredondadas a 3
 * (`roundCoordinate`), por isso não se confundem.
 */
export function isCityCenter(location: { lat: number; lng: number }): boolean {
  return [...Object.values(CITY_CENTERS), FALLBACK].some(
    (c) => c.lat === location.lat && c.lng === location.lng,
  );
}
