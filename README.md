# ha-zyxel

<img src="https://raw.githubusercontent.com/oscarsanchezdm/ha-zyxel/refs/heads/main/resources/logo.png" alt="Zyxel Logo" width="128"/>

__Home Assistant integration for Zyxel devices__

Fork of [zulufoxtrot/ha-zyxel](https://github.com/zulufoxtrot/ha-zyxel) with SMS support, device tracking, lighter default polling, and several reliability / UX fixes. See [Differences from upstream](#differences-from-upstream).

<img src="https://raw.githubusercontent.com/oscarsanchezdm/ha-zyxel/refs/heads/main/resources/screenshot.png" alt="Zyxel Screenshot" />

[![Open ha-zyxel on Home Assistant Community Store (HACS)](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=oscarsanchezdm&repository=ha-zyxel&category=integration)

## Changes in this fork (cash83)

Fork of [oscarsanchezdm/ha-zyxel](https://github.com/oscarsanchezdm/ha-zyxel), tested on a Zyxel NR7302.
Everything below is added on top of that fork:

| Area | What this fork adds |
|------|---------------------|
| **Band control** | `select` for the preferred access technology and `switch` entities for the bands, read from and written to the `cellwan_band` OID. Only the ten bands used in Italy are exposed. Refuses to turn off the last remaining band. |
| **SMS inbox** | Reads `cellwan_sms`, decodes GSM 7-bit packed senders and bodies, reassembles multi-part messages, and exposes them as `sms_ricevuti` (full list in attributes) and `ultimo_sms`. Message direction comes from the `State` field. |
| **SMS deletion** | `ha_zyxel.elimina_sms` service. Deletes every part of a multi-part message, highest index first, because the router renumbers the remaining entries. |
| **Reboot fix** | The session key goes in a `CSRFToken` header instead of the URL, the call re-authenticates and retries once on 401/403, and a dropped connection is treated as success. |
| **SMS send fix** | Re-authenticates on 403 as well as 401, sends the `CSRFToken` header, and the service now raises on failure instead of only logging, so callers learn about it. |
| **Wi-Fi control** | A `switch` for the router's radio (`wlEnable`) with SSID, band, channel and security as attributes, plus the `ha_zyxel.imposta_wifi` service for the SSID and the passphrase. The `wlan` OID will not accept the object it returns: the write sends a list of ten specific fields, and `securityLevel`/`wpaMode`/`encryp` are derived from `SecurityMode` because they do not exist on read. Each write is followed by `Wireless?action=WlCheck`, otherwise a second change made while the radio is still settling is accepted and then lost. The passphrase is never an entity or an attribute, so it stays out of the state machine and its history. |
| **Entity count** | The upstream integration creates one disabled sensor per field of every polled OID. `wlan` added 36 of them, one holding the Wi-Fi passphrase in clear text, and `Traffic_Status` would add 135. `RADICI_SENZA_SENSORI` in `const.py` keeps those roots out, and `entity_cleanup.async_purge_radici_escluse` removes the ones already in the registry. |
| **Wi-Fi auto switch off** | The NR7302 turns its own Wi-Fi off 30 minutes after boot (user's guide p. 276); the setting lives in the `wifi_others` OID. A switch and a select (0/15/30/45/60 minutes) expose it. Reading that OID needs `DalGetOneObject=y` **and** `Index` in the query, or the router answers `ZCFG_INVALID_ARGUMENTS`. Writing takes a single object, not a list, and will not take its own values back: `wlProtect` reads `False` but writes `"off"`, `wlPreamble` `auto` writes `long`, `wlAutoOffEnable` is an integer, and the thresholds must be real ints. Fields missing from the read are never sent, so a missing one cannot zero the RTS threshold or the radio power. |
| **Why there are no traffic sensors** | `Traffic_Status` looks like the obvious place to read how much data the SIM used, and it is a trap on this device. Measured on an NR7302 with IP passthrough to a downstream router: a real 10 MB download moved `rmnet_data0` by 0.006 MB and `bridge0` by 0.083 MB, and none of the eight interfaces saw it — the data path is hardware-accelerated and bypasses the counters entirely. They only count the router's own traffic. `traffic` stays in `RADICI_SENZA_SENSORI` so turning that poll on cannot flood the registry with 135 sensors that measure nothing useful. |
| **Deleting a client device** | With client tracking narrowed (`track_all` off), a MAC qualifies if Home Assistant already knows it from another integration **or** if it already has a tracker from this one — and that second clause is self-justifying, so a client stays listed forever even after the integration that made it known is removed. Deleting its entities is not enough: the device row survives, because upstream has no `async_remove_config_entry_device`. This fork adds it, refusing only the router's own device (which would come straight back and orphan its entities), so the delete button in the UI works for client devices. |
| **Sidebar panel** | A `Zyxel` panel: line status, one conversation per correspondent with its own reply box, send and delete, and the bands as toggle pills. It drives the existing entities, so it opens no extra session on the router. The header also carries the aggregated carriers, the 5G leg's own RSRP/SINR (hidden when the connection is not NSA, since the main figure is the LTE anchor), and RSRQ/CQI under the quality reading; a Line card shows cell, PCI, RFCN, client count, memory and uptime. |
| **Panel themes** | Six looks, chosen from pills under the title: `Classico` (the original) plus five Material 3 Expressive ones (Tonale, Elenco, Bento, Pillole, Avatar). The choice lives in `localStorage`, so it is per browser and needs no entity. Message bubbles are tinted with `color-mix()` over `--card-background-color` instead of fixed hexes, so they stay readable in a dark theme. |
| **Movable board** | A `Sistema` button turns the sections into a board: drag a block anywhere, resize it from its edges and corners, double-click a handle for automatic height, `Rimetti com'era` to reset. The layout is a 24-step skyline pack, so two blocks can never overlap; a dragged block is replaced by a fixed-position ghost and its insertion point is computed on the skyline without it, which is what keeps the drag smooth instead of ping-ponging with the block under the pointer. When a block is made shorter than its content needs, the content is scaled down with `zoom` (not `transform`, which would not give the space back to the neighbours) and the width and offsets are divided by the same factor. Positions are saved in `localStorage`. |

Note: the code added by this fork carries Italian comments. They would need translating before the
changes could be offered upstream.

## Differences from upstream

Compared with [zulufoxtrot/ha-zyxel](https://github.com/zulufoxtrot/ha-zyxel):

| Area | What this fork adds / changes |
|------|-------------------------------|
| **SMS** | `ha_zyxel.send_sms` service for cellular modems (e.g. FWA505). Uses the same encrypted `nr7101` session as sensors (avoids 401 from a separate plaintext login). |
| **Device tracking** | LAN clients as `device_tracker` entities, optional per-client diagnostic sensors, and a connectivity `binary_sensor`. Based on upstream [PR #57](https://github.com/zulufoxtrot/ha-zyxel/pull/57). |
| **Reboot** | Reboot button entity (also present in recent upstream). |
| **Session reliability** | Isolated cookies per router instance, authenticate before status fetch, bounded re-auth, self-heal by recreating the session on poll failure. |
| **Lighter defaults** | Core polls are `status` + `lanhosts` only. Optional OIDs (`cellwan_status`, `lan`, `Traffic_Status`, `cardpage_status`, EasyMesh, One Connect) are **off by default** and configurable. Disabling an option removes related entities. |
| **Fewer duplicates** | Overlapping fields from different API roots are collapsed to one sensor identity where appropriate. |
| **Numeric sensors** | Values like CPU usage are coerced to numbers for history/statistics. Most auto-generated router sensors are **diagnostic** and **disabled by default**. |
| **Uptime** | Duration device class where applicable, plus a stable **startup time** timestamp sensor. |
| **Memory** | Derived **memory usage %** sensor from Total/Free. |
| **Friendly names** | Readable entity names with translations in **English, Catalan, and French** (Home Assistant language setting). |
| **Options UI** | Configure scan interval, consider-home, track-all, and optional OID polls from the integration options dialog. |

Current integration version: **1.0.0**

## Supported devices

Confirmed working on (inherited from upstream, plus continued use on FWA505 and similar CPEs):

- AX7501-B0
- FWA505
- FWA510
- FWA710 5G V2
- LTE3202-M437
- LTE7490-M904
- LTE5398-M904
- NR5103E
- NR5103v2
- NR5307
- NR7101
- NR7102
- NR7302
- VMG3625-T50B
- VMG4005-B50A
- VMG8825-T50

Potentially compatible with a lot more devices.
If you test another model successfully, please open an [issue](https://github.com/oscarsanchezdm/ha-zyxel/issues) or pull request.

## Installation

Prerequisites:

1. The device must be reachable from your Home Assistant instance (same local network)
2. HTTP/HTTPS access must be enabled in the device settings (default on most models)

### Install via HACS (recommended)

1. Install HACS
2. Add this repository as a custom repository (or use the badge above)
3. Download **Zyxel** / `ha-zyxel`
4. Restart Home Assistant

### Install manually

1. Clone `https://github.com/oscarsanchezdm/ha-zyxel`
2. Copy `custom_components/ha_zyxel` into your HA `custom_components` directory
3. Restart Home Assistant

## Adding a device

1. Go to HA Settings → Devices & Services
2. Add Integration → search for **Zyxel**
3. Host: full URL, e.g. `https://192.168.1.1` (include the scheme)
4. Admin username and password
5. Submit

If connection fails, try `http://` instead of `https://`.

After setup, open **Configure** on the integration to set scan interval, device tracking, and optional OID polls.

## Adding cards to your dashboard

Add [this code](resources/card_example.yml) to your dashboard for cards similar to the screenshot. Follow the animation below.

Note: the Mushroom card extension is required for that example.

![](resources/import_demo.gif)

## Available entities

Entities are generated dynamically from what the router exposes (see [example status output](https://github.com/pkorpine/nr7101?tab=readme-ov-file#example-output)). Many diagnostic sensors are disabled by default — enable only what you need.

### Reboot button

Press **Reboot** on the device page, or call `button.press` on the reboot entity.

### Device tracking

LAN clients appear as `device_tracker` entities (with consider-home). Optional per-client sensors (signal, rates, etc.) and a connectivity binary sensor are disabled by default.

Options: **scan interval**, **consider home**, **track all**.

### Send SMS

On cellular devices that support SMS (e.g. FWA505):

```yaml
service: ha_zyxel.send_sms
data:
  number: "+34600111222"
  text: "Hello from Home Assistant"
```

Optional `device_id` is the config entry id when multiple Zyxel devices are configured.

## Support

Please submit an [issue](https://github.com/oscarsanchezdm/ha-zyxel/issues) on this fork.

## Credits

- Upstream project: [zulufoxtrot/ha-zyxel](https://github.com/zulufoxtrot/ha-zyxel)
- Device tracking / session work: [PR #57](https://github.com/zulufoxtrot/ha-zyxel/pull/57) and related contributions
- Router API library: [nr7101](https://github.com/zulufoxtrot/nr7101) (also [pkorpine/nr7101](https://github.com/pkorpine/nr7101))
