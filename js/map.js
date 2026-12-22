/**
 * Map embed for MCMS.
 *
 * An element with the plugin hook "map" gets a map of a place. The map
 * comes from OpenStreetMap (default) or Google Maps, and loads only when the
 * visitor clicks "Show map": until then the page makes no request to the
 * map's site. A site can choose to load maps at once for visitors who
 * accepted cookies (the cookie_consent plugin).
 *
 *   lat=-1.2864; lon=36.8172   where (required for OpenStreetMap)
 *   zoom=15                    1 (the world) to 19 (a street); default 15
 *   provider=google            google or osm (default: the plugin's setting)
 *   query=Kenyatta Avenue, Nairobi   Google only: a place to search for
 *   label=Our office           the map's name for screen readers
 *   height=360                 pixels (default 360)
 *
 * Without JavaScript the element shows what the editor put in it (an
 * address and a link to the map, say).
 */
(() => {
  "use strict";

  const PLUGIN = "map";

  /** @type {Record<string, any>} */
  const mcms = window.MCMS || {};
  /** @type {Record<string, unknown>} */
  const settings = typeof mcms.pluginSettings === "function" ? mcms.pluginSettings(PLUGIN) : {};

  /**
   * @param {string} name
   * @param {string} fallback
   */
  const text = (name, fallback) => {
    const value = settings[name];
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  };

  const PROVIDERS = {
    osm: { name: "OpenStreetMap" },
    google: { name: "Google Maps" },
  };

  const labels = {
    show: text("show_label", "Show map"),
    notice: text("notice", "The map loads from {provider}, which receives your IP address."),
    map: text("map_label", "Map"),
  };
  const defaultProvider = text("provider", "osm") === "google" ? "google" : "osm";
  const autoload = settings.autoload === true;

  /**
   * @param {string} value
   * @returns {Record<string, string>}
   */
  const parseOptions = (value) => {
    /** @type {Record<string, string>} */
    const options = {};
    value.split(/(?<!\\);/).forEach((part) => {
      const index = part.indexOf("=");
      if (index > 0) {
        options[part.slice(0, index).trim().toLowerCase()] = part
          .slice(index + 1)
          .replace(/\\;/g, ";")
          .trim();
      }
    });
    return options;
  };

  /**
   * @param {string | undefined} value
   * @param {number} min
   * @param {number} max
   * @returns {number | null}
   */
  const number = (value, min, max) => {
    const parsed = Number.parseFloat((value || "").replace(",", "."));
    return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : null;
  };

  /**
   * The embed address, or "" when the options do not say where.
   *
   * @param {"osm" | "google"} provider
   * @param {Record<string, string>} options
   * @param {number} width
   * @param {number} height
   */
  const embedUrl = (provider, options, width, height) => {
    const lat = number(options.lat, -85, 85);
    const lon = number(options.lon ?? options.lng, -180, 180);
    const zoom = Math.round(number(options.zoom, 1, 19) ?? 15);
    if (provider === "google") {
      const query = options.query || (lat !== null && lon !== null ? `${lat},${lon}` : "");
      if (!query) {
        return "";
      }
      return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed`;
    }
    if (lat === null || lon === null) {
      return "";
    }
    // The box shown at this zoom, for a map of this size (256-pixel tiles).
    const degreesPerPixel = 360 / (256 * 2 ** zoom);
    const halfWidth = (degreesPerPixel * width) / 2;
    const halfHeight = ((degreesPerPixel * height) / 2) * Math.cos((lat * Math.PI) / 180);
    const box = [lon - halfWidth, lat - halfHeight, lon + halfWidth, lat + halfHeight]
      .map((value) => value.toFixed(6))
      .join(",");
    return (
      `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(box)}` +
      `&layer=mapnik&marker=${encodeURIComponent(`${lat},${lon}`)}`
    );
  };

  /** @param {HTMLElement} element */
  const setUp = (element) => {
    const options = parseOptions(element.getAttribute("data-mcms-plugin-options") || "");
    const provider =
      options.provider === "google" || options.provider === "osm"
        ? /** @type {"osm" | "google"} */ (options.provider)
        : defaultProvider;
    const height = Math.round(number(options.height, 160, 900) ?? 360);
    const title = options.label || labels.map;
    if (!embedUrl(provider, options, 800, height)) {
      console.warn("MCMS map: give lat= and lon= (or query= with provider=google).", element);
      return;
    }

    const frame = document.createElement("div");
    frame.className = "mcms-map";
    frame.style.setProperty("--mcms-map-height", `${height}px`);
    const placeholder = document.createElement("div");
    placeholder.className = "mcms-map__placeholder";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mcms-map__button";
    button.textContent = labels.show;
    const notice = document.createElement("p");
    notice.className = "mcms-map__notice";
    notice.textContent = labels.notice.replace("{provider}", PROVIDERS[provider].name);
    placeholder.append(button, notice);
    frame.append(placeholder);
    element.prepend(frame);
    element.dataset.mcmsMap = "ready";

    const load = (/** @type {boolean} */ focus) => {
      if (frame.querySelector("iframe")) {
        return;
      }
      const iframe = document.createElement("iframe");
      iframe.className = "mcms-map__iframe";
      iframe.title = title;
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      iframe.src = embedUrl(provider, options, Math.max(frame.clientWidth, 320), height);
      placeholder.replaceWith(iframe);
      if (focus) {
        iframe.focus();
      }
    };
    button.addEventListener("click", () => load(true));

    // Optionally, load at once for visitors who accepted cookies.
    const consent = (window.MCMS || {}).consent;
    if (autoload && consent) {
      if (consent.accepted()) {
        load(false);
      } else {
        const stop = consent.onChange((/** @type {string} */ status) => {
          if (status === "accepted") {
            stop();
            load(false);
          }
        });
      }
    }
  };

  const start = () => {
    document.querySelectorAll('[data-mcms-plugin="map"]').forEach((element) => {
      if (element instanceof HTMLElement && !element.dataset.mcmsMap) {
        setUp(element);
      }
    });
  };

  // Wait for DOMContentLoaded, so the cookie_consent plugin (whatever its
  // place in the order) has set window.MCMS.consent.
  let started = false;
  const startOnce = () => {
    if (!started) {
      started = true;
      start();
    }
  };
  if (document.readyState === "complete") {
    startOnce();
  } else {
    document.addEventListener("DOMContentLoaded", startOnce, { once: true });
    window.addEventListener("load", startOnce, { once: true });
  }
})();
