// The part of the Kakao Maps JavaScript SDK this site uses.

export type KakaoLatLng = { getLat(): number; getLng(): number };
export type KakaoBounds = { extend(position: KakaoLatLng): void };
export type KakaoMap = {
  setBounds(bounds: KakaoBounds): void;
  setCenter(position: KakaoLatLng): void;
  setLevel(level: number): void;
  relayout(): void;
};
export type KakaoOverlay = { setMap(map: KakaoMap | null): void };

type KakaoStatus = string;
type KakaoAddress = { address_name: string; x: string; y: string };
type KakaoPlace = {
  id: string;
  place_name: string;
  address_name: string;
  road_address_name: string;
  x: string;
  y: string;
};

export type KakaoMaps = {
  load(callback: () => void): void;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number },
  ) => KakaoMap;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new () => KakaoBounds;
  CustomOverlay: new (options: {
    position: KakaoLatLng;
    content: HTMLElement;
    xAnchor?: number;
    yAnchor?: number;
    clickable?: boolean;
  }) => KakaoOverlay;
  services: {
    Status: { OK: KakaoStatus; ZERO_RESULT: KakaoStatus; ERROR: KakaoStatus };
    Geocoder: new () => {
      addressSearch(
        query: string,
        callback: (result: KakaoAddress[], status: KakaoStatus) => void,
      ): void;
    };
    Places: new () => {
      keywordSearch(
        query: string,
        callback: (result: KakaoPlace[], status: KakaoStatus) => void,
      ): void;
    };
  };
};

declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

let pending: Promise<KakaoMaps> | null = null;

export function loadKakaoMaps(appKey: string): Promise<KakaoMaps> {
  if (!pending) {
    pending = new Promise<KakaoMaps>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&libraries=services&autoload=false`;
      script.async = true;
      script.onload = () => {
        const maps = window.kakao?.maps;
        if (!maps) {
          pending = null;
          reject(new Error("Kakao Maps SDK did not initialise"));
          return;
        }
        maps.load(() => resolve(maps));
      };
      script.onerror = () => {
        pending = null;
        script.remove();
        reject(new Error("Kakao Maps SDK failed to load"));
      };
      document.head.append(script);
    });
  }
  return pending;
}

export type FoundPlace = {
  key: string;
  title: string;
  detail: string;
  lat: number;
  lng: number;
};

const FOUND_LIMIT = 8;

// Looks a query up both as an address and as a place name, addresses first.
export async function findPlaces(
  appKey: string,
  query: string,
): Promise<FoundPlace[]> {
  const maps = await loadKakaoMaps(appKey);
  const { Status, Geocoder, Places } = maps.services;

  const addresses = new Promise<FoundPlace[]>((resolve, reject) => {
    new Geocoder().addressSearch(query, (result, status) => {
      if (status === Status.ERROR) return reject(new Error("address search"));
      resolve(
        (status === Status.OK ? result : []).map((item) => ({
          key: `address:${item.x},${item.y}`,
          title: item.address_name,
          detail: "",
          lat: Number(item.y),
          lng: Number(item.x),
        })),
      );
    });
  });

  const places = new Promise<FoundPlace[]>((resolve, reject) => {
    new Places().keywordSearch(query, (result, status) => {
      if (status === Status.ERROR) return reject(new Error("place search"));
      resolve(
        (status === Status.OK ? result : []).map((item) => ({
          key: `place:${item.id}`,
          title: item.place_name,
          detail: item.road_address_name || item.address_name,
          lat: Number(item.y),
          lng: Number(item.x),
        })),
      );
    });
  });

  const found = (await Promise.all([addresses, places])).flat();
  return found
    .filter((place) => Number.isFinite(place.lat) && Number.isFinite(place.lng))
    .slice(0, FOUND_LIMIT);
}
