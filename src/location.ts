/// <reference types="google.maps" />
import { feature } from "topojson-client";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import type { Feature, Polygon, MultiPolygon } from "geojson";
import type { Topology, GeometryCollection } from "topojson-specification";

type District = Feature<
  Polygon | MultiPolygon,
  { name: string; code: string; center: [number, number] }
>;
type Point = { lat: number; lng: number };
type MapView = {
  show: (point: Point, zoom: number) => void;
  reset: () => void;
};
const element = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const modal = element<HTMLDialogElement>("location");
const mapArea = element("map");
const field = element<HTMLInputElement>("district");
const label = element("district-name");
const input = element<HTMLInputElement>("district-query");
const list = element("district-list");
const status = element("place-status");
const confirm = element<HTMLButtonElement>("confirm-place");
const removePlace = element<HTMLButtonElement>("remove-place");
const external = element<HTMLAnchorElement>("google-link");
const locate = element<HTMLButtonElement>("locate");
const peru = { lat: -9.2, lng: -75.1 };
const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll(",", "");
let districts: District[] = [];
let view: MapView;
let selected: District | undefined;
let selectionVersion = 0;
let loading: Promise<void> | undefined;

async function createMap(): Promise<MapView> {
  const key = import.meta.env.PUBLIC_GOOGLE_MAPS_KEY;
  if (key) {
    try {
      const { setOptions, importLibrary } =
        await import("@googlemaps/js-api-loader");
      setOptions({ key, language: "es", region: "PE" });
      const { Map, Circle } = await importLibrary("maps");
      const map = new Map(mapArea, {
        center: peru,
        zoom: 5,
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
      });
      const marker = new Circle({
        map,
        fillColor: "#006852",
        fillOpacity: 1,
        strokeColor: "white",
        strokeWeight: 3,
        clickable: false,
      });
      map.addListener("click", (event: google.maps.MapMouseEvent) => {
        if (event.latLng) pickPoint(event.latLng.toJSON());
      });
      return {
        show(point, zoom) {
          map.setCenter(point);
          map.setZoom(zoom);
          marker.setCenter(point);
          marker.setRadius(300 * 2 ** (12 - zoom));
        },
        reset() {
          marker.setRadius(0);
          map.setCenter(peru);
          map.setZoom(5);
        },
      };
    } catch {
      mapArea.replaceChildren();
    }
  }
  const [L, { default: leafletStyles }] = await Promise.all([
    import("leaflet"),
    import("leaflet/dist/leaflet.css?inline"),
  ]);
  const styles = document.createElement("style");
  styles.textContent = leafletStyles;
  document.head.appendChild(styles);
  const map = L.map(mapArea, { attributionControl: true }).setView(peru, 5);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  const marker = L.circleMarker(peru, {
    radius: 9,
    color: "white",
    weight: 3,
    fillColor: "#006852",
    fillOpacity: 1,
    interactive: false,
  });
  map.on("click", (e) => pickPoint(e.latlng));
  new ResizeObserver(() => map.invalidateSize()).observe(mapArea);
  return {
    show(point, zoom) {
      marker.setLatLng(point).addTo(map);
      map.setView(point, zoom, { animate: false });
    },
    reset() {
      marker.remove();
      map.setView(peru, 5, { animate: false });
    },
  };
}

async function load() {
  const response = await fetch("/distritos.json");
  if (!response.ok) throw Error("districts");
  const data: Topology<{ districts: GeometryCollection }> =
    await response.json();
  districts = feature(data, data.objects.districts).features as District[];
  view = await createMap();
}
function clearSelection(message: string) {
  selectionVersion++;
  selected = undefined;
  confirm.disabled = true;
  list.hidden = true;
  status.textContent = message;
  external.href = "https://www.google.com/maps/search/?api=1&query=Perú";
}
function selectDistrict(d: District, point?: Point) {
  clearSelection(d.properties.name);
  selected = d;
  confirm.disabled = false;
  input.value = d.properties.name;
  const [lng, lat] = d.properties.center;
  const center = { lat, lng };
  view.show(point ?? center, point ? 16 : 12);
  external.href =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(
      point ? point.lat + "," + point.lng : d.properties.name + ", Perú",
    );
}
function pickPoint(point: Point) {
  const district = districts.find((d) =>
    booleanPointInPolygon([point.lng, point.lat], d),
  );
  if (district) {
    selectDistrict(district, point);
    return;
  }
  clearSelection(
    "Elige un punto dentro del Perú o busca el distrito por nombre.",
  );
  input.value = "";
  view.reset();
}
input.oninput = () => {
  clearSelection("Selecciona un distrito de la lista o marca el mapa.");
  const term = normalize(input.value.trim());
  const pair = input.value
    .trim()
    .match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (pair) {
    pickPoint({ lat: Number(pair[1]), lng: Number(pair[2]) });
    return;
  }
  if (term.length < 2) return;
  external.href =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(input.value.trim() + ", Perú");
  const matches = districts
    .filter((d) => normalize(d.properties.name).includes(term))
    .sort(
      (a, b) =>
        normalize(a.properties.name).indexOf(term) -
        normalize(b.properties.name).indexOf(term),
    )
    .slice(0, 12);
  if (!matches.length) {
    status.textContent =
      "Abre Google Maps para buscar esa dirección. Luego pega aquí las coordenadas del punto o escribe el distrito.";
    if (import.meta.env.PUBLIC_GOOGLE_MAPS_KEY) {
      const street = document.createElement("button");
      street.type = "button";
      street.textContent = "Buscar dirección en Perú";
      street.onclick = async () => {
        const version = selectionVersion;
        const address = input.value.trim();
        list.hidden = true;
        status.textContent = "Buscando dirección…";
        try {
          const { Geocoder } = await (
            await import("@googlemaps/js-api-loader")
          ).importLibrary("geocoding");
          const { results } = await new Geocoder().geocode({
            address,
            componentRestrictions: { country: "PE" },
          });
          if (version === selectionVersion)
            pickPoint(results[0].geometry.location.toJSON());
        } catch {
          if (version === selectionVersion)
            status.textContent =
              "No se pudo localizar la dirección. Busca tu distrito o toca el mapa.";
        }
      };
      list.replaceChildren(street);
      list.hidden = false;
    }
    return;
  }
  list.replaceChildren(
    ...matches.map((d) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = d.properties.name;
      button.onclick = () => selectDistrict(d);
      return button;
    }),
  );
  list.hidden = false;
};
input.onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    if (!list.hidden) list.querySelector("button")?.click();
  }
};
locate.onclick = () => {
  clearSelection("Buscando tu ubicación…");
  const version = selectionVersion;
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (version === selectionVersion)
        pickPoint({ lat: coords.latitude, lng: coords.longitude });
    },
    () => {
      if (version === selectionVersion)
        status.textContent =
          "No pudimos obtener tu ubicación. Busca tu distrito o marca el mapa.";
    },
    { timeout: 10000 },
  );
};
element("open-map").onclick = async () => {
  removePlace.hidden = !field.value;
  modal.showModal();
  clearSelection("Cargando distritos…");
  input.disabled = locate.disabled = true;
  input.value = "";
  try {
    loading ??= load();
    await loading;
    input.disabled = false;
    locate.disabled = !navigator.geolocation;
    const previous = districts.find((d) => d.properties.code === field.value);
    if (previous) selectDistrict(previous);
    else {
      view.reset();
      status.textContent = "Selecciona un distrito para continuar.";
    }
  } catch {
    loading = undefined;
    status.textContent =
      "No se pudo cargar el mapa. Cierra y vuelve a intentar o busca bonos sin ubicación.";
  }
};
modal.onclose = () => {
  selectionVersion++;
};
element("cancel-map").onclick = () => modal.close();
function setDistrict(district?: District) {
  field.value = district?.properties.code ?? "";
  label.textContent = district?.properties.name ?? "Elegir distrito";
}
function applyDistrict(district?: District) {
  setDistrict(district);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  modal.close();
}
removePlace.onclick = () => applyDistrict();
confirm.onclick = () => {
  if (selected) applyDistrict(selected);
};
field.form!.addEventListener("reset", () => setDistrict());
