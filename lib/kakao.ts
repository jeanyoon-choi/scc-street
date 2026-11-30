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
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false`;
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
