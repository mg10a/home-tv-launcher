# Optional Halo IR adapter

The custom component is separate from the web deployment. Use Home Assistant's existing SwitchBot Cloud client. Never copy credentials to the dashboard. The normal device list filters custom Others remotes, so this adapter uses the client's internal device listing and standard send_command method. Check this dependency when updating HA.

Configure one remote via Halo IR. Only a unique Others remote attached to a Hub 2 is eligible. Enter the exact learned labels in the local configuration form. Empty fields disable commands. Do not guess or assign duplicates. Reconfigure to add commands. Never put the private mapping into Git. A request requires an authenticated HA administrator, a configured action and a matching account, hub and remote. The dashboard requires a confirmation tap. No voice tools or HA services are registered. Only operate when present, where the appliance permits this and its state can be checked. IR delivery is not proof of a state change. There is no automatic replay.

Run python ha/test_halo_fire.py in isolation. It stubs HA registration and the cloud provider. It never contacts a real device. It does not test the HA frontend, credentials or real IR reception.
