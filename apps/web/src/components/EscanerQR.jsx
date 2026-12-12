// Escáner de QR con la cámara del celular. Usa el detector del navegador si existe (Chrome/Android)
// y si no, jsQR (Safari/iPhone). Se carga aparte para no pesar en el inicio.
import { useEffect, useRef, useState } from 'react';

export default function EscanerQR({ onLeido, onCerrar, titulo = 'Escaneá el QR' }) {
  const video = useRef(null);
  const [error, setError] = useState(null);
  const avisar = useRef(onLeido);
  avisar.current = onLeido;

  useEffect(() => {
    let stream;
    let timer;
    let activo = true;
    const lienzo = document.createElement('canvas');
    const ctx = lienzo.getContext('2d', { willReadFrequently: true });

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch {
        setError('No pudimos usar la cámara. Revisá el permiso del navegador o escribí el código.');
        return;
      }
      if (!activo) { stream.getTracks().forEach((t) => t.stop()); return; }
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      const detector = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
      const jsQR = detector ? null : (await import('jsqr')).default;

      const leer = async () => {
        if (!activo) return;
        const v = video.current;
        if (v && v.readyState >= 2) {
          try {
            let texto = null;
            if (detector) {
              const [c] = await detector.detect(v);
              texto = c?.rawValue ?? null;
            } else {
              const w = Math.min(640, v.videoWidth);
              const h = Math.round((v.videoHeight / v.videoWidth) * w);
              lienzo.width = w; lienzo.height = h;
              ctx.drawImage(v, 0, 0, w, h);
              texto = jsQR(ctx.getImageData(0, 0, w, h).data, w, h)?.data ?? null;
            }
            if (texto) { activo = false; avisar.current(texto); return; }
          } catch { /* cuadro ilegible: se reintenta */ }
        }
        timer = setTimeout(leer, 250);
      };
      leer();
    })();

    return () => { activo = false; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} style={{ position: 'fixed', inset: 0, background: '#000', zIndex: 100, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 16, color: '#fff' }}>
        <strong style={{ fontSize: 18 }}>{titulo}</strong>
        <button type="button" onClick={onCerrar} style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 16px', fontSize: 15 }}>Cerrar</button>
      </div>
      <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <video ref={video} playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <div aria-hidden="true" style={{ position: 'absolute', width: 240, height: 240, border: '3px solid #fff', borderRadius: 20, boxShadow: '0 0 0 9999px rgba(0,0,0,0.45)' }} />
      </div>
      <p style={{ color: '#fff', textAlign: 'center', padding: '16px 24px 28px', margin: 0, fontSize: 15 }}>{error ?? 'Apuntá al código QR del cartel.'}</p>
    </div>
  );
}
