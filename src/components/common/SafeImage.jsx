import React, { useState } from 'react';

export const FALLBACK_IMAGE = '/logo.png';

/** <img> with lazy loading and a graceful fallback when the source fails. */
const SafeImage = ({ src, alt = '', className = '', fallback = FALLBACK_IMAGE, eager = false, ...rest }) => {
  const [failed, setFailed] = useState(false);
  const finalSrc = !src || failed ? fallback : src;
  return (
    <img
      src={finalSrc}
      alt={alt}
      className={`${className} ${!src || failed ? 'img-fallback' : ''}`}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      {...rest}
    />
  );
};

export default SafeImage;
