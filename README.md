# Somos Voz — Resonancia Orgánica

Sitio del quinteto vocal de beatbox y polifonía **Somos Voz** y de su álbum debut *Resonancia Orgánica* (SV-001, 2026, sello Pekapro). Ocho cortes, solo voz humana: beatbox, percusión vocal, loops de aire y a capela.

Sitio de prueba con acceso con contraseña (protección ligera, solo en el navegador).

Versión en línea: <https://pekapro-lab.github.io/somosvoz-web/>

## Contraseña

```
resonancia
```

No es un sistema de seguridad real: quien vea el código puede saltársela. Sirve para que un enlace no se abra solo. Para cambiarla, genera un hash SHA-256 en la consola del navegador:

```js
crypto.subtle.digest("SHA-256", new TextEncoder().encode("tu-clave"))
  .then((buf) => console.log([...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("")));
```

Sustituye el valor de `passwordSha256` en `js/data.js`.

## Cómo verlo en local

```bash
python3 serve.py
```

Abre `http://localhost:8080`. Este servidor admite peticiones Range, necesarias para saltar en la pista y sincronizar la letra. `python3 -m http.server` también sirve la página, pero el saltar y el resaltado del LRC pueden no funcionar.

## Audio y letras

Los MP3 y las letras sincronizadas (LRC, UTF-8) están en `audio/` con dos dígitos de catálogo: `01.mp3` … `08.mp3` y `01.lrc` … `08.lrc`. Al reproducir una pista, la letra se ilumina al compás.

## Paleta y tipografías

Paleta oficial, con sus proporciones:

- Basalto Obsidiana `#090A0B` — fondo (~60%)
- Pizarra Mineral `#141619` — contenedores (~30%)
- Hueso Natural `#F2F0EC` — texto principal
- Ámbar Resonante `#D99B4E` — acento (~10%)
- Musgo Grafito `#5E645A` — textura secundaria

Tipografías (Google Fonts): Bricolage Grotesque (titulares y marca), Plus Jakarta Sans (cuerpo) e IBM Plex Mono (datos técnicos y catálogo).

© 2026 Pekapro
