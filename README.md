<p align="center">
  <img src="imagenes/banner.png" alt="Emberden: tu servidor de Minecraft, en unos clics">
</p>

<p align="center">
  <a href="https://github.com/Sweetpvin/Emberden/releases/latest"><img src="https://img.shields.io/github/v/release/Sweetpvin/Emberden?label=descargar&color=14798c" alt="Última versión"></a>
  <img src="https://img.shields.io/badge/Windows%20y%20Linux-1d2428" alt="Windows y Linux">
  <img src="https://img.shields.io/badge/Minecraft-Java-b8430f" alt="Minecraft Java">
</p>

Emberden crea un servidor de Minecraft Java en tu propio equipo. Respondes unas preguntas, pulsas un botón
y la app descarga, configura y enciende todo. Está pensada para quien nunca ha montado un servidor.

## Descargar

| Sistema | Archivo | Cómo se abre |
|---|---|---|
| **Windows** | [Emberden-Windows.exe](https://github.com/Sweetpvin/Emberden/releases/latest/download/Emberden-Windows.exe) | Doble clic, sin instalar |
| **Debian, Ubuntu y Mint** | [Emberden-Linux.deb](https://github.com/Sweetpvin/Emberden/releases/latest/download/Emberden-Linux.deb) | Doble clic e instalar |
| **Otros Linux** | [Emberden-Linux.AppImage](https://github.com/Sweetpvin/Emberden/releases/latest/download/Emberden-Linux.AppImage) | Permitir ejecutar como programa y doble clic |

En Windows puede aparecer «Windows protegió su PC», porque el programa no está firmado.
Para abrirlo: **Más información → Ejecutar de todas formas**.

## Cómo se ve

| Crear el servidor | Manejarlo |
|---|---|
| ![Formulario para crear el servidor](imagenes/crear.png) | ![Panel con las direcciones y los jugadores invitados](imagenes/panel.png) |

## Qué hace

- **Descarga lo necesario:** la última versión estable de Minecraft y el Java que necesita, sin tocar el resto del equipo.
- **Conecta a tus amigos:** muestra la dirección para jugar en el mismo wifi o por internet.
- **Cuida quién entra:** solo pueden entrar los jugadores que invites.
- **Guarda tu mundo:** haz una copia con un botón y apaga el servidor sin perder nada.
- **Explica los errores** en lenguaje sencillo.

## Jugar por internet

Para jugar con amigos de otras casas, Emberden usa [playit.gg](https://playit.gg). Es gratis y evita abrir puertos
del router, pero necesitas una cuenta. Solo la primera vez:

1. Enciende el servidor, pulsa **Conectar** e inicia sesión en la página que se abre.
2. Aprueba el **agente**: así playit reconoce tu equipo.
3. Emberden intenta crear el **túnel**, que es la dirección para tus amigos. Si no puede, te dice qué datos poner.

En el mismo equipo o en el mismo wifi no hace falta playit.

## Preguntas frecuentes

**¿Tiene que estar encendido mi equipo?** Sí. El servidor funciona en tu computadora, así que tus amigos solo pueden jugar mientras esté encendido.

**¿Funciona con cuentas no originales?** No. Se necesita una cuenta original de Minecraft Java.

**¿Dónde queda mi mundo?** En Linux, en `~/.config/Emberden`. En Windows, en `%APPDATA%\Emberden`.

## Usar el código

Necesitas [Node.js](https://nodejs.org) y git. En Linux:

```bash
git clone https://github.com/Sweetpvin/Emberden.git
cd Emberden
npm install
npx electron --version   # descarga Electron la primera vez
./iniciar.sh
```

Está hecho con **Electron**, **React** y JavaScript, con comentarios en español.
La [guía del código](LEEME.md) explica para qué sirve cada archivo y cómo hacer cambios.

## Próximamente

- [ ] Servidores Bedrock
- [ ] Java y Bedrock en el mismo mundo

## Licencia

Copyright (C) 2026 Sweetpvin

Emberden es software libre con licencia [GPL v3](LICENSE). Puedes usarlo, modificarlo y compartirlo.
Si distribuyes una versión modificada, debes compartir también su código con la misma licencia.
Se ofrece sin ninguna garantía.

---

Proyecto no oficial, sin relación con Mojang ni Microsoft. Usa [Paper](https://papermc.io), [Eclipse Temurin](https://adoptium.net) y [playit.gg](https://playit.gg).
