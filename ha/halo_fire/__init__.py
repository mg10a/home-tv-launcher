"""A single manually configured SwitchBot Others remote. No service or AI exposure."""
import asyncio
import time
import voluptuous as vol
from homeassistant.components import websocket_api as ws

DOMAIN = "halo_fire"
ACTIONS = ("power", "heat_on", "heat_off", "flames_up", "flames_down")


async def discover(hass, name):
    entries = hass.config_entries.async_entries("switchbot_cloud")
    if len(entries) != 1:
        raise ValueError("Expected one cloud account")
    api = entries[0].runtime_data.api
    # list_devices omits Others. Use the client's signed, read-only device listing.
    body = await api._request("GET", "devices")
    hubs = {d["deviceId"] for d in body["deviceList"]
            if d.get("deviceType") == "Hub 2" and d.get("deviceId")}
    matches = [r for r in body["infraredRemoteList"]
               if r.get("deviceName", "").strip().casefold() == name.strip().casefold()]
    if len(matches) != 1 or matches[0].get("remoteType") != "Others":
        raise ValueError("Expected one custom remote")
    remote = matches[0]
    if remote.get("hubDeviceId") not in hubs or not remote.get("deviceId"):
        raise ValueError("Unexpected remote binding")
    return api, (entries[0].entry_id, remote["hubDeviceId"], remote["deviceId"])


async def async_setup(hass, config):
    hass.data[DOMAIN] = {"entry": None, "last": -100.0, "busy": False}
    ws.async_register_command(hass, info)
    ws.async_register_command(hass, press)
    return True


async def async_setup_entry(hass, entry):
    hass.data[DOMAIN]["entry"] = entry
    return True


async def async_unload_entry(hass, entry):
    hass.data[DOMAIN]["entry"] = None
    return True


@ws.websocket_command({vol.Required("type"): "halo_fire/info"})
@ws.require_admin
@ws.async_response
async def info(hass, connection, msg):
    entry = hass.data[DOMAIN]["entry"]
    keys = [k for k in ACTIONS if entry and entry.data.get(k)]
    connection.send_result(msg["id"], {"actions": keys})


@ws.websocket_command({vol.Required("type"): "halo_fire/press",
                       vol.Required("action"): vol.In(ACTIONS)})
@ws.require_admin
@ws.async_response
async def press(hass, connection, msg):
    state = hass.data[DOMAIN]
    entry = state["entry"]
    key = msg["action"]
    if (not entry or key not in ACTIONS or not entry.data.get(key)
            or state["busy"] or time.monotonic() - state["last"] < 2):
        connection.send_error(msg["id"], "unavailable", "Not sent")
        return
    state["busy"] = True
    try:
        async with asyncio.timeout(10):
            api, identity = await discover(hass, entry.data["remote"])
            if (list(identity) != entry.data["binding"] or state["entry"] is not entry
                    or connection.user is None or not connection.user.is_admin):
                raise ValueError("Check binding")
            await api.send_command(identity[2], entry.data[key], "customize", "default")
    except Exception:
        connection.send_error(msg["id"], "failed", "Unconfirmed. Check the fire.")
    else:
        connection.send_result(msg["id"], {"accepted": True})
    finally:
        state["last"] = time.monotonic()
        state["busy"] = False
