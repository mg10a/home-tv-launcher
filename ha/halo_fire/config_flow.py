"""Bind the remote and exact custom labels without copying any credentials."""
import asyncio
import voluptuous as vol
from homeassistant import config_entries
from . import DOMAIN, ACTIONS, discover


class Flow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        return await self._form(user_input, "user")

    async def async_step_reconfigure(self, user_input=None):
        return await self._form(user_input, "reconfigure")

    async def _form(self, data, step):
        entry = self._get_reconfigure_entry() if step == "reconfigure" else None
        old = entry.data if entry else {}
        errors = {}
        if data:
            clean = {k: v.strip() for k, v in data.items() if v.strip()}
            labels = [clean[k].casefold() for k in ACTIONS if k in clean]
            if "remote" not in clean or len(labels) != len(set(labels)):
                errors["base"] = "invalid_labels"
            else:
                try:
                    async with asyncio.timeout(12):
                        _, identity = await discover(self.hass, clean["remote"])
                except Exception:
                    errors["base"] = "cannot_connect"
                else:
                    clean["binding"] = list(identity)
                    if entry:
                        return self.async_update_reload_and_abort(entry, data=clean)
                    await self.async_set_unique_id(DOMAIN)
                    self._abort_if_unique_id_configured()
                    return self.async_create_entry(title="Halo IR", data=clean)
        fields = {vol.Required("remote", default=old.get("remote", "")): str}
        fields.update({vol.Optional(k, default=old.get(k, "")): str for k in ACTIONS})
        return self.async_show_form(step_id=step, data_schema=vol.Schema(fields), errors=errors)
