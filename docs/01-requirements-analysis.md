# Requirements analysis
Shop: Sri Sai Kiranam and General Stores, phone 9912512859. India, INR, Asia/Kolkata, English only. Address, UPI ID, GSTIN and GST % are editable.

Scope: 190 numbered features, catalogue requirements, 18 navigation sections, 10 phases, 27 test areas. Nothing is removed. Status per feature: feature-checklist.md.

## Overlaps (build once, tick each)
Hold bills 25/26; credit 34/66/67/96; duplicates 14/126; low stock 44/151; expiry 15/56/152/184; stock on purchase 43/83; voice 17/116/117; business reports 114/128/190; catalogue 139/176.

## What needs something outside the code
No feature is dropped. These cannot be genuinely finished with a web page alone.

| Features | Needs |
|---|---|
| 161-167, 170, 171, 173, 174, 188 | Database and auth service (e.g. Supabase) under your account. Check current plan limits and prices. |
| 115-128, 190 | Some need only calculations on your data (trends, reorder, simple forecasts). Chat, OCR and image recognition need an AI or OCR service. Paid keys must stay on a server. Forecasts need months of sales history. |
| 119 | Barcode to product name needs an external product database; coverage of local goods is not guaranteed. |
| 70, 156, 157 | wa.me links open one message for you to send. Automatic or bulk sending needs WhatsApp Business Platform, customer consent and possibly fees. |
| 142-147 | Public hosting, backend and abuse protection. |
| Payment verification | A manual confirmation is not verification. Automatic verification needs a payment provider integration and a server. Until then payments are recorded as manually confirmed. |
| 153-155, 160 | Alerts while the app is closed need server scheduling and push. |
| 183 | A specific scale model. Browser serial/Bluetooth support varies; iPhone Safari is very limited. |
| 38, 182 | Testing on your actual printer and label size. |
| 164 | An authenticator app or SMS provider. |
| 1 "unlimited" | No fixed limit in the design; device storage and hosting plan set the real limit. |
| GST invoices, financial statements | Format and tax rules should be confirmed by your accountant. |
| 91-93 Profit | Needs purchase cost on each sale line and recorded expenses. Where missing, profit is shown as unavailable, never estimated. |

## Decisions needed (defaults used until you answer)
1. Are shelf prices GST-inclusive? Phase 1 keeps the old behaviour: GST is ADDED on top. For packaged goods sold at MRP this would overcharge, so keep GST at 0 until Phase 4 or your accountant confirms. The proposed schema defaults to inclusive.
2. Roughly how many products, counters and devices?
3. Printer and scale models, if any.
