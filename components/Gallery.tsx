"use client";

import { useState } from "react";

/* eslint-disable @next/next/no-img-element */
export default function Gallery({ photos, alt }: { photos: string[]; alt: string }) {
  const [i, setI] = useState(0);
  return (
    <>
      <div className="thumb"><img className="photo" src={photos[i]} alt={alt} /></div>
      {photos.length > 1 && (
        <div className="gallery">
          {photos.map((src, j) => (
            <img key={src} src={src} alt={`Photo ${j + 1}`} aria-current={i === j} onClick={() => setI(j)} />
          ))}
        </div>
      )}
    </>
  );
}
