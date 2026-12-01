# Security status
- No login. Anyone who can open the app on this device can see and change data. Lock the device.
- Data and backup files are NOT encrypted. Backups include customer names and phone numbers; store them privately.
- No server and no private keys. The UPI ID is shown to customers by design.
- Saved text is escaped before display; CSV cells are protected against spreadsheet formulas.
- Camera scanning loads html5-qrcode 2.3.8 from unpkg.com without an integrity hash. Bundle it locally in Phase 2.
- Payments are confirmed by hand. Check the soundbox or bank/UPI app first.

Required before cloud use: authentication, tested row-level security (security-policies.sql is an untested-for-access starting point), owner-only cost data, secrets only on the server, encrypted backups, audit log written by the server.
