#!/bin/sh
# Crea los programas que se abren con doble clic.
# Quedan fuera del código, en la carpeta de al lado: Emberden-programas
cd "$(dirname "$0")" || exit 1
PATH="$PWD/.herramientas/node/bin:$PATH" # usa el Node.js del proyecto si existe

./node_modules/esbuild/bin/esbuild interfaz/App.jsx --bundle --minify --jsx=automatic \
  --define:process.env.NODE_ENV='"production"' \
  --outfile=interfaz/compilado/app.js --log-level=warning || exit 1

./node_modules/.bin/electron-builder --linux --win --x64 || exit 1

# --- Paquete .deb: se instala y aparece en el menú de aplicaciones ---
VERSION=$(sed -n 's/^  "version": "\(.*\)",$/\1/p' package.json)
DEB=dist/deb
rm -rf "$DEB"
mkdir -p "$DEB/DEBIAN" "$DEB/opt" "$DEB/usr/bin" "$DEB/usr/share/applications" "$DEB/usr/share/pixmaps"
cp -r dist/linux-unpacked "$DEB/opt/Emberden"
cp icono/icono.png "$DEB/usr/share/pixmaps/emberden.png"
ln -s /opt/Emberden/emberden "$DEB/usr/bin/emberden"

cat > "$DEB/usr/share/applications/emberden.desktop" <<FIN
[Desktop Entry]
Type=Application
Name=Emberden
Comment=Crea tu servidor de Minecraft
Exec=/opt/Emberden/emberden
Icon=emberden
Categories=Game;
StartupWMClass=emberden
FIN

cat > "$DEB/DEBIAN/control" <<FIN
Package: emberden
Version: $VERSION
Architecture: amd64
Maintainer: Emberden
Section: games
Priority: optional
Depends: libgtk-3-0 | libgtk-3-0t64, libnss3, libgbm1, libasound2 | libasound2t64, xdg-utils
Description: Crea tu servidor de Minecraft sin saber de servidores
FIN

chmod -R u=rwX,go=rX "$DEB"
chmod 4755 "$DEB/opt/Emberden/chrome-sandbox" # permiso que necesita Electron para aislar la ventana
dpkg-deb --root-owner-group --build "$DEB" dist/Emberden-Linux.deb || exit 1
rm -rf "$DEB"

mkdir -p ../Emberden-programas
cp dist/Emberden-Linux.AppImage dist/Emberden-Linux.deb dist/Emberden-Windows.exe ../Emberden-programas/
echo "Listo: los programas están en $(cd ../Emberden-programas && pwd)"
