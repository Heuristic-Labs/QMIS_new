# eSSL X990 → QMIS ERP — Integration Ask List

Please provide the items below so live biometric punches can be connected to QMIS.

## 1. From eSSL / vendor (protocol)

| # | Please provide | Example of what we need |
|---|----------------|-------------------------|
| 1.1 | ePush / ADMS integration guide for X990 | PDF/HTML with exact HTTP method, URL path, headers |
| 1.2 | Punch (ATTLOG) body format | JSON or plain/XML sample for one check-in and one check-out |
| 1.3 | Auth method | Comm Key / token / how server validates the device |
| 1.4 | Heartbeat / device register format (if any) | How X990 proves it is online |
| 1.5 | Confirm 3rd-party ERP push without eTime Track Lite only | Yes / No |

## 2. From school IT (device + network)

| # | Please provide | Fill in |
|---|----------------|---------|
| 2.1 | Device serial number (SN) | ________________ |
| 2.2 | Communication password / Comm Key | Share securely |
| 2.3 | Device LAN IP (if known) | ________________ |
| 2.4 | Push server address to configure | e.g. https://api.__________.com |
| 2.5 | Can device reach internet on port 443 (HTTPS)? | Yes / No |
| 2.6 | Firewall / static IP / domain notes | ________________ |
| 2.7 | How many X990 units and where installed? | Gate / Staff / Hostel: ____ |

## 3. Sample punches (mandatory)

Provide 8–10 real punches from this X990 (export, ePush log, or raw log), including at least 2 students (check-in + check-out same day if possible) and 1 staff punch. Fields: User ID/PIN, date-time, in/out status, device SN.

| User ID | DateTime | In/Out | Device SN |
|---------|----------|--------|-----------|
| | | | |
| | | | |
| | | | |
| | | | |

## 4. User ID mapping (mandatory)

X990 User ID must map to QMIS admission / employee codes. Attach Excel/CSV if preferred.

| X990 User ID | Name | Type (Student / Staff) | QMIS code (ADM-… / EMP-…) |
|--------------|------|------------------------|---------------------------|
| | | | |
| | | | |
| | | | |
| | | | |
| | | | |

## 5. School policy choices

| # | Question | Answer |
|---|----------|--------|
| 5.1 | Morning (FN) / Afternoon (AN) cut-off times? | FN until ____:____ ; AN from ____:____ |
| 5.2 | Who may override biometric marks? | Teacher mentor / Admin / HR / Other: ____ |
| 5.3 | Auto-sync interval once live? | Every ____ minutes (suggest 15) |
| 5.4 | Go-live pilot scope | One gate + one class first? Yes / No |
