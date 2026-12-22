# Map embed for MCMS

A map of a place for sites built with
[django-mcms](https://github.com/7th-Pixel-Studio/django-mcms):

- **OpenStreetMap** by default, or **Google Maps**.
- **Loaded only when the visitor asks**: until they click **Show map**,
  the page makes no request to the map's site, which would otherwise see
  every visitor's IP address. A note under the button says where the map
  comes from.
- Optionally, maps load at once for visitors who accepted cookies (with the
  [cookie consent](https://github.com/7th-Pixel-Studio/mcms-plugin-cookie-consent)
  plugin).
- The space for the map is kept, so the page does not jump when it loads.
- Without JavaScript the element shows what the editor put in it, such as
  the address and a link to the map.

Needs django-mcms 0.3.0 or later.

## Install

In the admin, **MCMS Plugins › Plugin store**, install **Map embed** and
tick **Active**. Or, from a ZIP of this repository: **MCMS Plugins ›
Plugins › Upload**.

## Template

**Map**: the map, an address and an **Open in OpenStreetMap** link. Change
the place in **Plugin options**, the address, and the link's address.

## How it is made

Give any element (a **Stack**, say) the **Plugin** `map`. The map goes at
its start, above whatever it holds.

### Options

Options are `key=value` pairs separated by `;`.

| Option | Meaning |
| --- | --- |
| `lat`, `lon` | The place, in degrees: `lat=-1.2864; lon=36.8172`. Required for OpenStreetMap |
| `zoom` | 1 (the world) to 19 (a street); default 15 |
| `provider` | `osm` or `google` (default: the *Map service* setting) |
| `query` | Google only: a place to search for instead of `lat` and `lon`, such as `Kenyatta Avenue, Nairobi` |
| `label` | The map's name for screen readers (default: the *Map name* setting) |
| `height` | In pixels, 160 to 900 (default 360; at most 80% of the screen's height) |

To find a place's `lat` and `lon`, open it on
[openstreetmap.org](https://www.openstreetmap.org), right-click it and
choose **Show address**; the numbers are in the address bar too
(`#map=16/-1.2864/36.8172`).

## Settings

**MCMS Plugins › Plugin settings › Add**, choose the site and `map`:

| Setting | Default | Meaning |
| --- | --- | --- |
| Map service | OpenStreetMap | Or Google Maps |
| Load at once after cookie consent | off | With the cookie_consent plugin: no click needed for visitors who accepted |
| Show map button | Show map | |
| Notice under the button | The map loads from {provider}, which receives your IP address. | `{provider}` becomes the service's name |
| Map name | Map | For screen readers |
| Button colour | empty | Empty: the theme's accent |

## Content Security Policy

If your site sends a `Content-Security-Policy`, allow the map's frames:
`frame-src https://www.openstreetmap.org` for OpenStreetMap, or
`frame-src https://www.google.com` for Google Maps.

## Styling

The map's box is `.mcms-map` (its height is `--mcms-map-height`), holding
`.mcms-map__placeholder` with `.mcms-map__button` and `.mcms-map__notice`,
and then `.mcms-map__iframe`.

## Licence

BSD 3-Clause; see [LICENSE](LICENSE).
