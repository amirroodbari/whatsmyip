#!/bin/sh
set -e

echo "Installing PassWall 2 Outbound Hologram Map for OpenWrt..."

mkdir -p /usr/bin \
         /www/luci-static/resources/view/status/include \
         /www/luci-static/resources \
         /usr/share/rpcd/acl.d

[ -f files/usr/bin/pw2-info ] && cp files/usr/bin/pw2-info /usr/bin/pw2-info && chmod +x /usr/bin/pw2-info
[ -f files/www/luci-static/resources/view/status/include/01_passwall2_ip.js ] && cp files/www/luci-static/resources/view/status/include/01_passwall2_ip.js /www/luci-static/resources/view/status/include/01_passwall2_ip.js
[ -f files/www/luci-static/resources/world-map.svg ] && cp files/www/luci-static/resources/world-map.svg /www/luci-static/resources/world-map.svg
[ -f files/usr/share/rpcd/acl.d/luci-passwall2-ip.json ] && cp files/usr/share/rpcd/acl.d/luci-passwall2-ip.json /usr/share/rpcd/acl.d/luci-passwall2-ip.json

# اگر world-map.svg همراه بسته نبود، تلاش برای دانلود
if [ ! -s /www/luci-static/resources/world-map.svg ]; then
    wget -qO /www/luci-static/resources/world-map.svg "https://upload.wikimedia.org/wikipedia/commons/8/80/World_map_-_low_resolution.svg" || true
fi

rm -rf /tmp/luci-indexcache /tmp/luci-modulecache/*
/etc/init.d/rpcd restart >/dev/null 2>&1 || true

echo "Done! Refresh LuCI Status -> Overview (Ctrl+Shift+R)."
