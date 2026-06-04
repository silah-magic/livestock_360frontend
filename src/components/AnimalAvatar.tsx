import React from 'react';

/**
 * AnimalAvatar — shows an animal's photo wherever the animal is mentioned.
 * Falls back to a species silhouette SVG if no image is available.
 * Used in: LivestockList, VetRequests, MarketListings,
 *          TransactionHistory, HealthRecords, AddMarketListing.
 */

interface AnimalAvatarProps {
  image?:   string | null;
  species?: string | null;
  tagId?:   string | null;
  size?:    number;   // width & height in px, default 52
  radius?:  number;   // border-radius in px, default 10
  style?:   React.CSSProperties;
}

// Simple species SVG silhouettes — inline so no external deps needed
const SILHOUETTES: Record<string, React.ReactNode> = {
  CATTLE: (
    <svg viewBox="0 0 40 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="20" cy="20" rx="13" ry="8" fill="#C8D8B0"/>
      <ellipse cx="9" cy="14" rx="5" ry="4" fill="#C8D8B0"/>
      <rect x="7" y="22" width="3" height="7" rx="1.5" fill="#C8D8B0"/>
      <rect x="13" y="24" width="3" height="6" rx="1.5" fill="#C8D8B0"/>
      <rect x="24" y="24" width="3" height="6" rx="1.5" fill="#C8D8B0"/>
      <rect x="30" y="22" width="3" height="7" rx="1.5" fill="#C8D8B0"/>
      <ellipse cx="8" cy="12" rx="2.5" ry="2" fill="#B8C8A0"/>
      <circle cx="7" cy="11" r="0.8" fill="#5A7A3E"/>
      <line x1="6" y1="9" x2="5" y2="7" stroke="#A8B890" strokeWidth="1.2" strokeLinecap="round"/>
      <line x1="10" y1="9" x2="11" y2="7" stroke="#A8B890" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  ),
  GOAT: (
    <svg viewBox="0 0 40 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="21" cy="20" rx="11" ry="7" fill="#D4C9B0"/>
      <ellipse cx="10" cy="14" rx="5" ry="4.5" fill="#D4C9B0"/>
      <rect x="8" y="23" width="2.5" height="7" rx="1.2" fill="#D4C9B0"/>
      <rect x="14" y="24" width="2.5" height="6" rx="1.2" fill="#D4C9B0"/>
      <rect x="24" y="24" width="2.5" height="6" rx="1.2" fill="#D4C9B0"/>
      <rect x="30" y="23" width="2.5" height="7" rx="1.2" fill="#D4C9B0"/>
      <ellipse cx="9" cy="11" rx="2" ry="1.8" fill="#C4B9A0"/>
      <circle cx="8" cy="10.5" r="0.7" fill="#5A5A3E"/>
      <line x1="8" y1="9" x2="7" y2="6.5" stroke="#B4A990" strokeWidth="1" strokeLinecap="round"/>
      <line x1="10" y1="9" x2="11.5" y2="6.5" stroke="#B4A990" strokeWidth="1" strokeLinecap="round"/>
      <ellipse cx="30" cy="16" rx="3" ry="2" fill="#D4C9B0"/>
    </svg>
  ),
  SHEEP: (
    <svg viewBox="0 0 40 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="21" cy="18" rx="12" ry="9" fill="#E8E0D0"/>
      <circle cx="21" cy="14" r="5" fill="#F0EAE0"/>
      <circle cx="18" cy="12" r="3.5" fill="#F0EAE0"/>
      <circle cx="24" cy="12" r="3.5" fill="#F0EAE0"/>
      <circle cx="28" cy="15" r="3" fill="#F0EAE0"/>
      <circle cx="14" cy="15" r="3" fill="#F0EAE0"/>
      <ellipse cx="10" cy="15" rx="4.5" ry="4" fill="#D8D0C0"/>
      <rect x="8" y="23" width="2.5" height="7" rx="1.2" fill="#D8D0C0"/>
      <rect x="14" y="24" width="2.5" height="6" rx="1.2" fill="#D8D0C0"/>
      <rect x="24" y="24" width="2.5" height="6" rx="1.2" fill="#D8D0C0"/>
      <rect x="30" y="23" width="2.5" height="7" rx="1.2" fill="#D8D0C0"/>
      <circle cx="9.5" cy="13" r="0.7" fill="#5A5A3E"/>
    </svg>
  ),
  CAMEL: (
    <svg viewBox="0 0 40 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="22" cy="20" rx="12" ry="7" fill="#D4A574"/>
      <ellipse cx="10" cy="16" rx="4" ry="5" fill="#D4A574"/>
      <ellipse cx="22" cy="13" rx="4" ry="5" fill="#C89660"/>
      <rect x="8" y="23" width="2.5" height="8" rx="1.2" fill="#C89660"/>
      <rect x="14" y="24" width="2.5" height="7" rx="1.2" fill="#C89660"/>
      <rect x="26" y="24" width="2.5" height="7" rx="1.2" fill="#C89660"/>
      <rect x="32" y="23" width="2.5" height="8" rx="1.2" fill="#C89660"/>
      <ellipse cx="9" cy="10" rx="2.5" ry="2" fill="#C89660"/>
      <circle cx="8" cy="9.5" r="0.7" fill="#5A4030"/>
    </svg>
  ),
  DEFAULT: (
    <svg viewBox="0 0 40 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="20" cy="19" rx="12" ry="8" fill="#C8D8B0"/>
      <ellipse cx="9" cy="14" rx="5" ry="4.5" fill="#C8D8B0"/>
      <rect x="8" y="23" width="2.5" height="7" rx="1.2" fill="#C8D8B0"/>
      <rect x="14" y="24" width="2.5" height="6" rx="1.2" fill="#C8D8B0"/>
      <rect x="24" y="24" width="2.5" height="6" rx="1.2" fill="#C8D8B0"/>
      <rect x="30" y="23" width="2.5" height="7" rx="1.2" fill="#C8D8B0"/>
    </svg>
  ),
};

function getSilhouette(species?: string | null): React.ReactNode {
  const key = (species || '').toUpperCase();
  return SILHOUETTES[key] ?? SILHOUETTES.DEFAULT;
}

const AnimalAvatar: React.FC<AnimalAvatarProps> = ({
  image, species, tagId, size = 52, radius = 10, style,
}) => {
  const [imgError, setImgError] = React.useState(false);
  const showPhoto = image && !imgError;

  return (
    <div
      title={tagId ?? species ?? 'Animal'}
      style={{
        width:           size,
        height:          size,
        borderRadius:    radius,
        overflow:        'hidden',
        flexShrink:      0,
        background:      '#F0F7E8',
        border:          '1.5px solid #D4C9B0',
        display:         'flex',
        alignItems:      'center',
        justifyContent:  'center',
        position:        'relative',
        ...style,
      }}
    >
      {showPhoto ? (
        <img
          src={image!}
          alt={tagId ?? species ?? 'Animal'}
          onError={() => setImgError(true)}
          style={{
            width:      '100%',
            height:     '100%',
            objectFit:  'cover',
            display:    'block',
          }}
        />
      ) : (
        <div style={{ width: '75%', height: '75%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {getSilhouette(species)}
        </div>
      )}
    </div>
  );
};

export default AnimalAvatar;