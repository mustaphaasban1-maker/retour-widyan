#!/bin/sh
# Kaybeddel ra9m dyal version f ga3 l apps + version.json (bach l'apps ytbeddlo bo7dhom)
V=$(date -u +%Y%m%d%H%M%S)
printf '{"v":"%s"}\n' "$V" > version.json
sed -i "s/const APP_V = '[0-9]*';/const APP_V = '$V';/" index.html commandes/index.html flousi/index.html suivi/index.html data/index.html
echo "$V"
./build.sh
