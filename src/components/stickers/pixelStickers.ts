export interface PixelStickerDef {
  id: string;
  name: string;
  category: 'hearts' | 'nature' | 'cute' | 'sparkles' | 'decor';
  svgString: string;
}

// Crisp, original 16x16 / 24x24 / 32x32 SVG Pixel Art icons
export const PIXEL_STICKERS: PixelStickerDef[] = [
  {
    id: 'pixel-heart-red',
    name: 'Pixel Heart (Red)',
    category: 'hearts',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#2E1C22" d="M3 2h3v1H3zm7 0h3v1h-3zM2 3h1v2H2zm5 1h2v1H7zm6-1h1v2h-1zM1 5h1v4H1zm13 0h1v4h-1zM2 9h1v2H2zm11 0h1v2h-1zm-9 2h1v2H4zm7 0h1v2h-1zm-5 2h1v1H6zm3 0h1v1H9zm-2 1h2v1H7z"/>
      <path fill="#EE4F75" d="M3 3h3v2H3zm7 0h3v2h-3zM2 5h12v4H2zm1 4h10v2H3zm2 2h6v1H5zm2 1h2v1H7z"/>
      <path fill="#FFB7C5" d="M4 3h1v1H4zm-1 2h1v2H3z"/>
      <path fill="#C7254E" d="M11 7h2v2h-2zm-1 2h2v1h-2zm-2 2h2v1H8z"/>
    </svg>`
  },
  {
    id: 'pixel-heart-pink',
    name: 'Blush Heart',
    category: 'hearts',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#4A2530" d="M3 2h3v1H3zm7 0h3v1h-3zM2 3h1v2H2zm5 1h2v1H7zm6-1h1v2h-1zM1 5h1v4H1zm13 0h1v4h-1zM2 9h1v2H2zm11 0h1v2h-1zm-9 2h1v2H4zm7 0h1v2h-1zm-5 2h1v1H6zm3 0h1v1H9zm-2 1h2v1H7z"/>
      <path fill="#F8A5C2" d="M3 3h3v2H3zm7 0h3v2h-3zM2 5h12v4H2zm1 4h10v2H3zm2 2h6v1H5zm2 1h2v1H7z"/>
      <path fill="#FFFFFF" d="M4 3h2v1H4zm-1 2h2v1H3z"/>
      <path fill="#E77F9D" d="M11 6h2v2h-2zm-1 2h2v1h-2zm-2 2h2v1H8z"/>
    </svg>`
  },
  {
    id: 'pixel-double-hearts',
    name: 'Twinned Hearts',
    category: 'hearts',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#DA2D5A" d="M2 1h2v1H2zm3 0h2v1H5zM1 2h1v2H1zm3 1h1v1H4zm3-1h1v2H7zM0 4h1v2H0zm7 0h1v2H7zm1 2h1v1H8zm-7 0h1v1H1zm5 0h1v1H6zm-4 1h1v1H2zm3 0h1v1H5zm-2 1h1v1H3z"/>
      <path fill="#FF94B8" d="M2 2h1v2H2zm3 0h1v2H5zm-3 2h4v2H2zm1 2h2v1H3z"/>
      <path fill="#782245" d="M9 7h2v1H9zm3 0h2v1h-2zm-3 1h1v2H9zm3 1h1v1h-1zm3-1h1v2h-1zM8 10h1v2H8zm7 0h1v2h-1zm-6 2h1v1H9zm5 0h1v1h-1zm-4 1h1v1h-1zm3 0h1v1h-1zm-2 1h1v1h-1z"/>
      <path fill="#FF6584" d="M10 8h1v2h-1zm3 0h1v2h-1zm-3 2h4v2h-4zm1 2h2v1h-2z"/>
    </svg>`
  },
  {
    id: 'pixel-teddy-bear',
    name: 'Pixel Teddy Bear',
    category: 'cute',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#3D2B1F" d="M2 1h3v1H2zm9 0h3v1h-3zM1 2h1v3H1zm4 1h1v1H5zm5 0h1v1h-1zm4-1h1v3h-1zM2 5h1v1H2zm11 0h1v1h-1zM3 6h10v1H3zm-1 1h1v5H2zm12 0h1v5h-1zM3 12h1v2H3zm9 0h1v2h-1zm-7 2h6v1H5z"/>
      <path fill="#C68B59" d="M2 2h2v2H2zm10 0h2v2h-2zM3 4h10v2H3zm0 3h10v5H3zm2 5h6v2H5z"/>
      <path fill="#FFB7C5" d="M3 2h1v1H3zm10 0h1v1h-1z"/>
      <path fill="#2E1810" d="M5 8h1v1H5zm5 0h1v1h-1zm-3 2h2v1H7z"/>
      <path fill="#FFE5D9" d="M6 9h4v2H6z"/>
      <path fill="#EE4F75" d="M7 6h2v1H7zm-1 6h4v1H6z"/>
    </svg>`
  },
  {
    id: 'pixel-bow-pink',
    name: 'Ribbon Bow',
    category: 'decor',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#3F1E28" d="M2 3h4v1H2zm8 0h4v1h-4zM1 4h1v4H1zm5 1h1v2H6zm3 0h1v2H9zm5-1h1v4h-1zM2 8h4v1H2zm8 0h4v1h-4zm-3-1h2v2H7zm-2 2h1v4H5zm5 0h1v4h-1zm-2 3h2v1H8zm-3 2h2v1H5zm4 0h2v1H9z"/>
      <path fill="#F47298" d="M2 4h4v4H2zm8 0h4v4h-4zm-3 1h2v2H7zm-1 4h2v3H6zm3 0h1v3H9z"/>
      <path fill="#FFC2D1" d="M3 5h2v1H3zm8 0h2v1h-2zM7 5h2v1H7z"/>
    </svg>`
  },
  {
    id: 'pixel-flower-daisy',
    name: 'Little Flower',
    category: 'nature',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#2C3A24" d="M7 1h2v2H7zm-3 3h2v2H4zm6 0h2v2h-2zM1 7h2v2H1zm12 0h2v2h-2zm-9 3h2v2H4zm6 0h2v2h-2zm-3 3h2v2H7z"/>
      <path fill="#FFFFFF" d="M7 3h2v3H7zm-3 3h3v2H4zm5 0h3v2H9zm-2 2h2v3H7z"/>
      <path fill="#FFEAA7" d="M7 2h2v1H7zm-2 3h1v1H5zm6 0h1v1h-1zM3 7h1v2H3zm9 0h1v2h-1zm-7 3h1v1H5zm6 0h1v1h-1zM7 13h2v1H7z"/>
      <path fill="#FDCB6E" d="M6 6h4v4H6z"/>
      <path fill="#E17055" d="M7 7h2v2H7z"/>
    </svg>`
  },
  {
    id: 'pixel-flower-tulip',
    name: 'Pink Tulip',
    category: 'nature',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#2B331F" d="M4 2h2v1H4zm6 0h2v1h-2zM3 3h1v3H3zm6 1h1v2H9zm4-1h1v3h-1zM2 6h1v3H2zm11 0h1v3h-1zm-9 3h1v2H4zm7 0h1v2h-1zm-6 2h1v1H5zm5 0h1v1h-1zm-4 1h4v1H6zm1 1h2v3H7zm-3 0h2v1H4zm-1 1h1v1H3zm7-1h2v1h-2zm1 1h1v1h-1z"/>
      <path fill="#FF7597" d="M4 3h2v4H4zm6 0h2v4h-2zm-3 2h2v5H7zm-3 2h5v3H4zm3 0h3v3H7z"/>
      <path fill="#FFAAC0" d="M5 3h1v3H5zm6 0h1v3h-1zM8 5h1v4H8z"/>
      <path fill="#78B159" d="M7 13h2v3H7zm-2 0h1v1H5zm-1 1h1v1H4zm7-1h1v1h-1zm1 1h1v1h-1z"/>
    </svg>`
  },
  {
    id: 'pixel-star-gold',
    name: 'Sparkly Star',
    category: 'sparkles',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#4A3B18" d="M7 1h2v2H7zm-1 2h1v2H6zm3 0h1v2H9zm-4 2h2v1H5zm6 0h2v1h-2zm-4 1h1v1H7zm1 0h1v1H8zM1 7h4v2H1zm10 0h4v2h-4zM5 10h2v1H5zm6 0h2v1h-2zm-2 2h1v2H9zm-3 0h1v2H6zm1 2h2v2H7z"/>
      <path fill="#FFD166" d="M7 3h2v3H7zm-3 4h8v2H4zm3 2h2v4H7zm-1-3h4v2H6z"/>
      <path fill="#FFF275" d="M7 4h2v2H7zm-2 3h2v1H5zm4 0h2v1H9zm-2 1h2v2H7z"/>
      <path fill="#FFFFFF" d="M7 7h2v1H7z"/>
    </svg>`
  },
  {
    id: 'pixel-sparkles-four',
    name: 'Magic Sparkles',
    category: 'sparkles',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#F87B96" d="M8 1h1v2H8zm-1 2h1v1H7zm2 0h1v1H9zm-3 1h1v1H6zm4 0h1v1h-1zM2 5h4v1H2zm7 0h4v1H9zm-3 1h1v1H6zm4 0h1v1h-1zm-2 1h1v1H8zm-1 1h1v2H7z"/>
      <path fill="#FFFFFF" d="M7 4h1v1H7zm2 0h1v1H9zm-1 1h1v1H8z"/>
      <path fill="#FEEAA7" d="M13 10h1v2h-1zm-1 2h1v1h-1zm2 0h1v1h-1zm-1 1h1v2h-1zM3 10h1v1H3zm-1 1h3v1H2zm1 1h1v1H3z"/>
    </svg>`
  },
  {
    id: 'pixel-cloud-cute',
    name: 'Fluffy Cloud',
    category: 'nature',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#3D4556" d="M5 4h3v1H5zm5 1h2v1h-2zM3 5h2v1H3zm-1 2h1v3H2zm12 1h1v2h-1zM3 10h1v1H3zm10 0h1v1h-1zm-9 1h9v1H4z"/>
      <path fill="#F0F3F8" d="M5 5h3v1H5zm-2 1h8v1H3zm-1 1h12v3H2zm2 3h9v1H4z"/>
      <path fill="#FFFFFF" d="M6 5h2v1H6zm-2 1h7v1H4zm-1 1h3v2H3z"/>
      <path fill="#FF94B8" d="M4 8h2v1H4zm6 0h2v1h-2z"/>
      <path fill="#2D3436" d="M6 7h1v1H6zm3 0h1v1H9z"/>
    </svg>`
  },
  {
    id: 'pixel-gift-box',
    name: 'Gift Box',
    category: 'decor',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#2F1C25" d="M5 2h2v1H5zm4 0h2v1H9zM4 3h1v1H4zm3 0h2v1H7zm4 0h1v1h-1zM2 4h12v1H2zm1 1h1v2H3zm11 0h1v2h-1zM3 7h12v1H3zm1 1h1v6H4zm10 0h1v6h-1zm-9 6h8v1H5z"/>
      <path fill="#FF6584" d="M3 5h10v2H3zm2 3h6v6H5z"/>
      <path fill="#FFD166" d="M7 2h2v3H7zm0 5h2v7H7zM3 5h10v1H3z"/>
      <path fill="#FFE5A3" d="M8 2h1v3H8zm0 5h1v7H8z"/>
    </svg>`
  },
  {
    id: 'pixel-cupcake',
    name: 'Sweet Cupcake',
    category: 'cute',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#742A2A" d="M7 1h2v2H7z"/>
      <path fill="#EE4F75" d="M7 2h2v1H7z"/>
      <path fill="#2E1F1A" d="M5 3h6v1H5zm-2 2h2v1H3zm10 0h2v1h-2zM2 6h1v3H2zm13 0h1v3h-1zM3 9h10v1H3zm1 1h1v4H4zm8 0h1v4h-1zm-7 4h6v1H5z"/>
      <path fill="#FFD0DA" d="M5 4h6v2H5zm-2 2h12v3H3z"/>
      <path fill="#FFFFFF" d="M6 4h4v1H6zm-2 2h3v1H4zm5 0h3v1H9z"/>
      <path fill="#C49B71" d="M5 10h6v4H5z"/>
      <path fill="#E0BC93" d="M6 10h1v4H6zm3 0h1v4H9z"/>
    </svg>`
  },
  {
    id: 'pixel-letter-envelope',
    name: 'Love Letter',
    category: 'decor',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#3B282F" d="M2 3h12v1H2zm-1 1h1v8H1zm14 0h1v8h-1zm-13 8h12v1H2z"/>
      <path fill="#FFF7FA" d="M2 4h12v8H2z"/>
      <path fill="#E8B4C0" d="M2 4h1v1H2zm1 1h1v1H3zm1 1h1v1H4zm1 1h1v1H5zm1 1h1v1H6zm4 0h1v1h-1zm1-1h1v1h-1zm1-1h1v1h-1zm1-1h1v1h-1zm1-1h1v1h-1zM2 11h1v1H2zm1-1h1v1H3zm1-1h1v1H4zm8 0h1v1h-1zm1 1h1v1h-1zm1 1h1v1h-1z"/>
      <path fill="#EE4F75" d="M7 6h2v1H7zm-1 1h4v1H6zm1 1h2v1H7z"/>
    </svg>`
  },
  {
    id: 'pixel-camera',
    name: 'Retro Camera',
    category: 'cute',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#2E2833" d="M4 2h3v1H4zm6 0h1v1h-1zM2 3h12v1H2zm-1 1h1v9H1zm14 0h1v9h-1zm-13 9h12v1H2z"/>
      <path fill="#F8B4C8" d="M2 4h12v2H2zm0 6h12v3H2z"/>
      <path fill="#FAF0F4" d="M2 6h12v4H2z"/>
      <path fill="#4A3E4E" d="M6 5h4v1H6zm-1 1h1v4H5zm5 0h1v4h-1zm-4 4h4v1H6z"/>
      <path fill="#64D8CB" d="M7 7h2v2H7z"/>
      <path fill="#FFFFFF" d="M7 7h1v1H7z"/>
      <path fill="#FFD166" d="M11 4h2v1h-2z"/>
    </svg>`
  },
  {
    id: 'pixel-cherries',
    name: 'Cute Cherries',
    category: 'nature',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#3D5028" d="M8 2h3v1H8zm-1 1h2v1H7zm-1 1h1v2H6zm3 0h1v2H9zm-2 2h1v3H7zm3 0h1v3h-1z"/>
      <path fill="#558B2F" d="M10 1h2v1h-2zm1 1h2v1h-2z"/>
      <path fill="#3B1824" d="M2 8h4v1H2zm7 0h4v1H9zM1 9h1v3H1zm5 0h1v3H6zm2 0h1v3H8zm5 0h1v3h-1zM2 12h4v1H2zm7 0h4v1H9z"/>
      <path fill="#D81B60" d="M2 9h4v3H2zm7 9h4v3H9z"/>
      <path fill="#FF8DA1" d="M3 9h1v1H3zm7 0h1v1h-1z"/>
    </svg>`
  },
  {
    id: 'pixel-key-heart',
    name: 'Heart Key',
    category: 'decor',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#3F2F12" d="M3 1h3v1H3zm6 0h3v1H9zM2 2h1v2H2zm5 1h1v1H7zm6-1h1v2h-1zM1 4h1v2H1zm13 0h1v2h-1zM2 6h1v2H2zm11 0h1v2h-1zm-9 2h2v1H4zm6 0h2v1h-2zm-3 1h2v6H7zm2 2h2v1H9zm0 2h2v1H9zm-1 3h1v1H8z"/>
      <path fill="#FFD166" d="M3 2h3v2H3zm6 0h3v2H9zM2 4h12v2H2zm2 2h8v1H4zm3 2h2v7H7zm2 2h1v1H9zm0 2h1v1H9z"/>
      <path fill="#FFF3B0" d="M4 2h1v2H4zm6 0h1v2h-1zM8 8h1v5H8z"/>
    </svg>`
  },
  {
    id: 'pixel-cat-face',
    name: 'Little Kitty',
    category: 'cute',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#2D2B30" d="M2 2h2v2H2zm8 0h2v2h-2zM4 4h1v1H4zm6 0h1v1h-1zM1 4h1v6H1zm13 0h1v6h-1zm-9 1h4v1H5zM2 10h1v2H2zm11 0h1v2h-1zm-9 2h7v1H4z"/>
      <path fill="#FAF0F4" d="M2 4h2v2H2zm8 0h2v2h-2zM2 6h12v4H2zm2 4h8v2H4z"/>
      <path fill="#FFB7C5" d="M3 3h1v2H3zm8 0h1v2h-1zM3 8h2v1H3zm8 0h2v1h-2zM7 8h2v1H7z"/>
      <path fill="#2D2B30" d="M4 7h2v1H4zm6 0h2v1h-2zm-3 2h2v1H7z"/>
    </svg>`
  },
  {
    id: 'pixel-infinity-love',
    name: 'Eternal Love',
    category: 'hearts',
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">
      <path fill="#3D1C2A" d="M3 5h3v1H3zm7 0h3v1h-3zM2 6h1v4H2zm4 0h1v1H6zm3 0h1v1H9zm4 0h1v4h-1zM5 7h2v2H5zm4 0h2v2H9zm-2 1h2v1H7zM3 10h3v1H3zm7 0h3v1h-3z"/>
      <path fill="#FF6584" d="M3 6h3v4H3zm7 0h3v4h-3zM5 7h6v2H5z"/>
      <path fill="#FFB8CE" d="M4 6h1v2H4zm7 0h1v2h-1z"/>
    </svg>`
  }
];

export function getStickerById(id: string): PixelStickerDef | undefined {
  return PIXEL_STICKERS.find(s => s.id === id);
}

/**
 * Converts a pixel-art SVG definition into a crisp, high-resolution data URL
 * for HTML5 Canvas rendering (`targetSize` defaults to 512px to stay sharp when zoomed).
 */
export function getStickerDataUrl(sticker: PixelStickerDef, targetSize = 512): string {
  const scaledSvg = sticker.svgString
    .replace(/width="64"/, `width="${targetSize}"`)
    .replace(/height="64"/, `height="${targetSize}"`);
  return `data:image/svg+xml;utf8,${encodeURIComponent(scaledSvg)}`;
}
