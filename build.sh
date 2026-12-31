#!/bin/sh
# data-zineb/ = nefs l code dyal data/, b lien w memoire bo7dhom, ghir l Zineb (w admin). Ma tbeddel walo f data-zineb/index.html b yeddek.
mkdir -p data-zineb
sed -e "s/const ONLY=''/const ONLY='Zineb'/" -e "s/'dw_/'dz_/g" -e "s/upd_/updz_/" \
  -e 's/<title>Data · Widyan Ljanna/<title>Data Zineb · Widyan Ljanna/' -e 's/content="Data WL"/content="Data Zineb"/' data/index.html > data-zineb/index.html
sed -e 's/"Data · Widyan Ljanna"/"Data Zineb · Widyan Ljanna"/' -e 's/"Data WL"/"Data Zineb"/' data/manifest.json > data-zineb/manifest.json
cp data/icon-*.png data-zineb/
