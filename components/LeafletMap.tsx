import { useCallback, useEffect, useRef } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import WebView from "react-native-webview";

export type LeafletClientMarker = {
  id: number;
  latitude: number;
  longitude: number;
  type: "client" | "prospect";
  stale: boolean;
  label: string;
};

export type LeafletVisitMarker = {
  visitId: string;
  latitude: number;
  longitude: number;
  label: string;
};

export type LeafletRoundPoint = {
  visitId: string;
  latitude: number;
  longitude: number;
  order: number;
  approximate: boolean;
  label: string;
};

export type LeafletPolylinePoint = {
  latitude: number;
  longitude: number;
};

export type LeafletMapProps = {
  clients: LeafletClientMarker[];
  visits: LeafletVisitMarker[];
  roundPoints: LeafletRoundPoint[];
  roundPolyline: LeafletPolylinePoint[];
  fitMode: "clients" | "round";
  fitKey: string;
  onClientPress: (id: number) => void;
  onVisitPress: (visitId: string) => void;
  onRoundPointPress: (visitId: string) => void;
  style?: StyleProp<ViewStyle>;
};

const LEAFLET_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.min.css" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.Default.min.css" />
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; background: #e9eef3; }
    body { overflow: hidden; font-family: system-ui, -apple-system, sans-serif; }
    .carte-pin-icon, .carte-num-icon { background: transparent; border: 0; }
    .pin-dot { width: 26px; height: 26px; border-radius: 13px; border: 2px solid #fff; box-sizing: border-box; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 5px rgba(0,0,0,0.3); }
    .pin-dot-inner { width: 8px; height: 8px; border-radius: 4px; background: #fff; }
    .num-dot { width: 28px; height: 28px; border-radius: 14px; border: 2px solid #fff; box-sizing: border-box; color: #fff; font-weight: 800; font-size: 11px; line-height: 24px; text-align: center; box-shadow: 0 2px 5px rgba(0,0,0,0.3); }
    .cluster-bubble { border-radius: 50%; text-align: center; color: #fff; font-weight: 800; font-size: 12px; background: linear-gradient(135deg, #1976d2, #26c6da); box-shadow: 0 0 0 5px rgba(25,118,210,0.25), 0 2px 8px rgba(0,0,0,0.3); }
    .leaflet-tooltip { font-size: 12px; border-radius: 6px; }
    .leaflet-control-attribution { font-size: 9px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.min.js"></script>
  <script>
    (function () {
      function post(message) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(message));
        }
      }

      function esc(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
      }

      function init() {
        if (!window.L) {
          post({ type: "error", message: "Leaflet library not available" });
          return;
        }

        var map = L.map("map", {
          zoomControl: false,
          attributionControl: true,
        }).setView([31.8, -7.0], 6);

        L.control.zoom({ position: "topright" }).addTo(map);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map);

        var hasCluster = typeof L.markerClusterGroup === "function";
        var clientsLayer = hasCluster
          ? L.markerClusterGroup({
              maxClusterRadius: 45,
              showCoverageOnHover: false,
              iconCreateFunction: function (cluster) {
                var n = cluster.getChildCount();
                var size = n < 10 ? 34 : (n < 100 ? 42 : 50);
                return L.divIcon({
                  html: '<div class="cluster-bubble" style="width:' + size + 'px;height:' + size + 'px;line-height:' + size + 'px">' + n + "</div>",
                  className: "",
                  iconSize: [size, size],
                });
              },
            })
          : L.layerGroup();
        clientsLayer.addTo(map);

        var visitsLayer = L.layerGroup().addTo(map);
        var roundLayer = L.layerGroup().addTo(map);
        var roundPolyline = null;

        function makeClientIcon(m) {
          var color = m.type === "prospect" ? "#fb8c00" : "#1e88e5";
          var border = m.stale ? "#f59e0b" : "#ffffff";
          return L.divIcon({
            className: "carte-pin-icon",
            html: '<div class="pin-dot" style="background:' + color + ';border-color:' + border + '"><div class="pin-dot-inner"></div></div>',
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          });
        }

        function fitPoints(points) {
          window.setTimeout(function () {
            map.invalidateSize();
            if (!points || !points.length) {
              map.setView([31.8, -7.5], 6);
              return;
            }
            if (points.length === 1) {
              map.setView([points[0].latitude, points[0].longitude], 14);
              return;
            }
            var bounds = L.latLngBounds(
              points.map(function (p) { return [p.latitude, p.longitude]; })
            );
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14, animate: false });
          }, 60);
        }

        window.__carte = {
          setClients: function (markers) {
            clientsLayer.clearLayers();
            (markers || []).forEach(function (m) {
              if (typeof m.latitude !== "number" || typeof m.longitude !== "number") return;
              var marker = L.marker([m.latitude, m.longitude], { icon: makeClientIcon(m) });
              marker.bindTooltip(esc(m.label), { direction: "top", offset: [0, -12], opacity: 0.9 });
              marker.on("click", function () {
                post({ type: "clientClick", id: m.id });
              });
              clientsLayer.addLayer(marker);
            });
          },

          setVisits: function (markers) {
            visitsLayer.clearLayers();
            (markers || []).forEach(function (v) {
              if (typeof v.latitude !== "number" || typeof v.longitude !== "number") return;
              var marker = L.circleMarker([v.latitude, v.longitude], {
                radius: 6,
                color: "#ffffff",
                weight: 1.5,
                fillColor: "#6a1b9a",
                fillOpacity: 0.95,
              });
              marker.bindTooltip(esc(v.label), { direction: "top", opacity: 0.9 });
              marker.on("click", function () {
                post({ type: "visitClick", visitId: String(v.visitId) });
              });
              visitsLayer.addLayer(marker);
            });
          },

          setRound: function (points, polylineCoords) {
            roundLayer.clearLayers();
            if (roundPolyline) {
              map.removeLayer(roundPolyline);
              roundPolyline = null;
            }
            if (polylineCoords && polylineCoords.length > 1) {
              roundPolyline = L.polyline(
                polylineCoords.map(function (p) { return [p.latitude, p.longitude]; }),
                { color: "#ED5623", weight: 3 }
              ).addTo(map);
            }
            (points || []).forEach(function (p) {
              if (typeof p.latitude !== "number" || typeof p.longitude !== "number") return;
              var color = p.approximate ? "#fb8c00" : "#ED5623";
              var icon = L.divIcon({
                className: "carte-num-icon",
                html: '<div class="num-dot" style="background:' + color + '">' + Number(p.order) + "</div>",
                iconSize: [28, 28],
                iconAnchor: [14, 14],
              });
              var marker = L.marker([p.latitude, p.longitude], { icon: icon });
              marker.bindTooltip(esc(p.label), { direction: "top", offset: [0, -14], opacity: 0.9 });
              marker.on("click", function () {
                post({ type: "roundPointClick", visitId: String(p.visitId) });
              });
              roundLayer.addLayer(marker);
            });
          },

          fitClients: fitPoints,
          fitRound: fitPoints,
        };

        post({ type: "ready" });
      }

      if (document.readyState === "complete") {
        init();
      } else {
        window.addEventListener("load", init);
      }
    })();
  </script>
</body>
</html>`;

export default function LeafletMap({
  clients,
  visits,
  roundPoints,
  roundPolyline,
  fitMode,
  fitKey,
  onClientPress,
  onVisitPress,
  onRoundPointPress,
  style,
}: LeafletMapProps) {
  const webRef = useRef<WebView>(null);
  const readyRef = useRef(false);
  const queueRef = useRef<string[]>([]);
  const clientsPayloadRef = useRef<string>("");
  const visitsPayloadRef = useRef<string>("");
  const roundPayloadRef = useRef<string>("");
  const clientsRef = useRef(clients);
  const roundPointsRef = useRef(roundPoints);

  useEffect(() => {
    clientsRef.current = clients;
  }, [clients]);

  useEffect(() => {
    roundPointsRef.current = roundPoints;
  }, [roundPoints]);

  const inject = useCallback((code: string) => {
    if (readyRef.current && webRef.current) {
      webRef.current.injectJavaScript(`${code}; true;`);
    } else {
      queueRef.current.push(code);
    }
  }, []);

  useEffect(() => {
    const payload = JSON.stringify(clients);
    if (clientsPayloadRef.current === payload) return;
    clientsPayloadRef.current = payload;
    inject(`window.__carte && window.__carte.setClients(${payload});`);
  }, [clients, inject]);

  useEffect(() => {
    const payload = JSON.stringify(visits);
    if (visitsPayloadRef.current === payload) return;
    visitsPayloadRef.current = payload;
    inject(`window.__carte && window.__carte.setVisits(${payload});`);
  }, [visits, inject]);

  useEffect(() => {
    const pointsPayload = JSON.stringify(roundPoints);
    const polylinePayload = JSON.stringify(roundPolyline);
    const payload = `${pointsPayload}|${polylinePayload}`;
    if (roundPayloadRef.current === payload) return;
    roundPayloadRef.current = payload;
    inject(
      `window.__carte && window.__carte.setRound(${pointsPayload}, ${polylinePayload});`,
    );
  }, [roundPoints, roundPolyline, inject]);

  useEffect(() => {
    if (!fitKey) return;
    const timer = setTimeout(() => {
      if (fitMode === "clients") {
        const points = clientsRef.current.map((c) => ({
          latitude: c.latitude,
          longitude: c.longitude,
        }));
        inject(
          `window.__carte && window.__carte.fitClients(${JSON.stringify(points)});`,
        );
      } else {
        const points = roundPointsRef.current.map((p) => ({
          latitude: p.latitude,
          longitude: p.longitude,
        }));
        inject(
          `window.__carte && window.__carte.fitRound(${JSON.stringify(points)});`,
        );
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [fitKey, fitMode, inject]);

  const handleMessage = useCallback(
    (event: { nativeEvent: { data: string } }) => {
      let message: any;
      try {
        message = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }

      if (message?.type === "ready") {
        readyRef.current = true;
        const queued = queueRef.current;
        queueRef.current = [];
        queued.forEach((code) => {
          webRef.current?.injectJavaScript(`${code}; true;`);
        });
        return;
      }

      if (message?.type === "clientClick") {
        onClientPress(Number(message.id));
        return;
      }
      if (message?.type === "visitClick" && message.visitId) {
        onVisitPress(String(message.visitId));
        return;
      }
      if (message?.type === "roundPointClick" && message.visitId) {
        onRoundPointPress(String(message.visitId));
      }
    },
    [onClientPress, onVisitPress, onRoundPointPress],
  );

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webRef}
        source={{ html: LEAFLET_HTML }}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        onMessage={handleMessage}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#e9eef3",
  },
  webview: {
    flex: 1,
    backgroundColor: "#e9eef3",
  },
});
