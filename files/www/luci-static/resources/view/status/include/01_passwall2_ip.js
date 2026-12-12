'use strict';
'require baseclass';
'require fs';

return baseclass.extend({
title: _('Whats my location'),

load: function() {
return Promise.all([
fs.exec('/usr/bin/pw2-info'),
fs.read('/www/luci-static/resources/world-map.svg').catch(function() { return ''; })
]).then(function(results) {
var info = null;
if (results[0] && results[0].code === 0 && results[0].stdout) {
try { info = JSON.parse(results[0].stdout); } catch (e) {}
}
return { info: info, svgRaw: results[1] || '' };
}).catch(function() {
return { info: null, svgRaw: '' };
});
},

render: function(res) {
var data = res && res.info;
var svgRaw = (res && res.svgRaw) ? res.svgRaw : '';
var table = E('table', { 'class': 'table' });

if (!data || data.status !== 'success') {
table.appendChild(E('tr', { 'class': 'tr' }, [
E('td', { 'class': 'td left' }, [ _('در حال دریافت اطلاعات موقعیت و پینگ...') ])
]));
return table;
}

var cc = (data.countryCode || '').toUpperCase();
var ccLower = cc.toLowerCase();
var lat = parseFloat(data.lat || 0);
var lon = parseFloat(data.lon || 0);

var pingNum = parseFloat(data.ping || 0);
var pingText = pingNum > 0 ? (pingNum + ' ms') : 'N/A';
var pingColor = (pingNum > 0 && pingNum < 120) ? '#10b981' : ((pingNum >= 120 && pingNum < 250) ? '#f59e0b' : '#ef4444');

var holoWrap = E('div', {
'style': [
'position:relative;',
'width:100%;',
'max-width:390px;',
'background:radial-gradient(circle at 50% 45%, #0a2540 0%, #030b17 85%);',
'border:1px solid #0ea5e9;',
'border-radius:10px;',
'box-shadow:0 0 16px rgba(14,165,233,0.25), inset 0 0 20px rgba(6,182,212,0.16);',
'overflow:hidden;',
'padding:5px;'
].join('')
});

var styleTag = E('style', {}, [
'.pw2-holo svg { width:100%; height:auto; display:block; filter:drop-shadow(0 0 3px rgba(34,211,238,0.45)); }',
'.pw2-holo path, .pw2-holo polygon { fill:#07243b !important; stroke:#22d3ee !important; stroke-width:0.55 !important; stroke-opacity:0.75 !important; transition:all 0.3s ease; }',
ccLower ? ('.pw2-holo #' + ccLower + ', .pw2-holo #' + cc + ', .pw2-holo .' + ccLower + ', .pw2-holo [id^="' + ccLower + '-"], .pw2-holo [id^="' + cc + '-"] { fill:#10b981 !important; fill-opacity:0.85 !important; stroke:#a7f3d0 !important; stroke-width:1.1 !important; filter:drop-shadow(0 0 6px #34d399); }') : '',
'@keyframes pw2Radar { 0% { transform:scale(0.6); opacity:0.95; } 100% { transform:scale(2.6); opacity:0; } }'
].join('\n'));

var mapContainer = E('div', { 'class': 'pw2-holo', 'style': 'position:relative;' });

if (svgRaw && svgRaw.indexOf('<svg') !== -1) {
var parser = new DOMParser();
var doc = parser.parseFromString(svgRaw, 'image/svg+xml');
var svgEl = doc.querySelector('svg');
if (svgEl) {
var aq = svgEl.querySelector('#aq, #AQ, .aq');
if (aq) aq.remove();

var vb = (svgEl.getAttribute('viewBox') || '0 0 1000 500').split(/[\s,]+/).map(Number);
var vbX = vb[0] || 0, vbY = vb[1] || 0, vbW = vb[2] || 1000, vbH = vb[3] || 500;

var px = vbX + ((lon + 180) / 360) * vbW;
var py = vbY + ((90 - lat) / 180) * (vbH * 1.12);

var ns = 'http://www.w3.org/2000/svg';
var ring = document.createElementNS(ns, 'circle');
ring.setAttribute('cx', px.toFixed(1));
ring.setAttribute('cy', py.toFixed(1));
ring.setAttribute('r', (vbW * 0.014).toFixed(1));
ring.setAttribute('fill', 'none');
ring.setAttribute('stroke', '#34d399');
ring.setAttribute('stroke-width', (vbW * 0.003).toFixed(2));
ring.setAttribute('style', 'transform-origin:' + px.toFixed(1) + 'px ' + py.toFixed(1) + 'px;animation:pw2Radar 2s infinite ease-out;');

var dot = document.createElementNS(ns, 'circle');
dot.setAttribute('cx', px.toFixed(1));
dot.setAttribute('cy', py.toFixed(1));
dot.setAttribute('r', (vbW * 0.0065).toFixed(1));
dot.setAttribute('fill', '#ffffff');
dot.setAttribute('stroke', '#10b981');
dot.setAttribute('stroke-width', (vbW * 0.003).toFixed(2));

svgEl.appendChild(ring);
svgEl.appendChild(dot);
mapContainer.appendChild(svgEl);
}
} else {
mapContainer.appendChild(E('div', { 'style': 'color:#38bdf8;padding:20px;text-align:center;' }, [
_('فایل نقشه world-map.svg یافت نشد.')
]));
}

var nodeName = (data.city || data.country || 'UNKNOWN').toUpperCase();
var serverIp = data.query || '-';

var hudBar = E('div', {
'style': 'display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px;align-items:center;padding:4px 7px;margin-top:4px;background:rgba(6,182,212,0.12);border-top:1px solid rgba(34,211,238,0.3);color:#67e8f9;font-size:10.5px;font-family:monospace;'
}, [
E('span', {}, [ 'NODE : ' + nodeName ]),
E('span', {}, [ 'SERVER : ' + serverIp ])
]);

holoWrap.appendChild(styleTag);
holoWrap.appendChild(mapContainer);
holoWrap.appendChild(hudBar);

var flagImg = ccLower ? E('img', {
'src': 'https://flagcdn.com/w40/' + ccLower + '.png',
'alt': cc,
'style': 'width:26px;height:17px;vertical-align:middle;margin-right:7px;border-radius:2px;border:1px solid #38bdf8;box-shadow:0 0 6px rgba(56,189,248,0.4);'
}) : '';

var mapCell = E('td', { 'class': 'td left', 'style': 'width:48%;vertical-align:middle;padding:8px;' }, [ holoWrap ]);

var infoCell = E('td', { 'class': 'td left', 'style': 'width:52%;vertical-align:middle;line-height:2.1;font-size:13px;' }, [
E('div', {}, [
E('span', {}, _('Active Country: ')),
flagImg,
E('strong', { 'style': 'color:#10b981;' }, (data.country || '-') + (data.city ? (' (' + data.city + ')') : ''))
]),
E('div', {}, [
E('span', {}, _('Public IP: ')),
E('strong', {}, data.query || '-')
]),
E('div', {}, [
E('span', {}, _('Provider / ISP: ')),
E('strong', {}, data.isp || '-')
]),
E('div', { 'style': 'margin-top:4px;' }, [
E('span', {}, _('Latency / Ping: ')),
E('span', {
'style': 'background:' + pingColor + ';color:#fff;padding:2px 12px;border-radius:12px;font-weight:bold;font-size:12px;box-shadow:0 0 8px ' + pingColor + ';'
}, [ pingText ])
]),
E('div', { 'style': 'margin-top:8px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.25);font-size:11.5px;color:#94a3b8;line-height:1.7;' }, [
E('div', {}, [ 'Developer : Amirhossein Roodbari' ]),
E('div', {}, [ 'Instagram : Amirroodbari_' ])
])
]);

table.appendChild(E('tr', { 'class': 'tr' }, [ mapCell, infoCell ]));
return table;
}
});
