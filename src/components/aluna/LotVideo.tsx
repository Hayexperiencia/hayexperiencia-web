"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type Connection = { saveData?: boolean };

// Toma de dron en bucle. Primero la foto; el video se descarga solo cuando la ficha está a
// la vista y se pausa al salir. Con movimiento reducido o ahorro de datos queda la foto.
export default function LotVideo({
  src,
  poster,
  alt,
  sizes,
}: {
  src?: string;
  poster: string;
  alt: string;
  sizes: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const [load, setLoad] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !src) return;
    const saveData = (navigator as Navigator & { connection?: Connection }).connection?.saveData;
    if (saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setLoad(true);
          video.current?.play().catch(() => {});
        } else {
          video.current?.pause();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [src]);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-verde-600">
      <Image src={poster} alt={alt} fill sizes={sizes} className="object-cover" />
      {load && (
        <video
          ref={video}
          src={src}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${playing ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}
