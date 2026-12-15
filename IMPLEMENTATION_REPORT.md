# Implementation report

The repository contains the Next.js source, local assets, npm lockfile, SQL migrations, generated public database types, test fixtures and operational guides. See [setup](SETUP.md), [architecture](ARCHITECTURE.md), [verification](TEST_REPORT.md) and the [Romanian guide](GHID.md).

## Decisions

- Altitudine is a provisional brand. No fictitious inventory, reviews, statistics, contact fields or company policies were published. The homepage uses [DJI phantom Drone.jpg by TheSachuHopes](https://commons.wikimedia.org/wiki/File:DJI_phantom_Drone.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The original is in public/flight.jpg. Next.js resizes it and CSS crops it for display. The illustrative photograph makes no claim about inventory. Missing catalog images use a local Lucide icon and Romanian label. Manrope is packaged locally via Fontsource.
- A category is an administrator-entered use case. A pickup point is a location approved by the company. It does not certify permission to fly. Individual drones are separate inventory records.
- Profile management allows contact and birth-date corrections. Account deletion, email changes, customer impersonation and role assignment through the app are deliberately absent. Supabase Auth owns email. Historical rentals remain linked to their customers.
- Before the start, the customer may cancel pending or confirmed reservations. Inspection records may be corrected only while confirmed. A pending request does not expire automatically. Administrators resolve abandoned requests and record actual returns.
- The schedule uses minute inputs. Backend pricing uses elapsed seconds. An ambiguous or nonexistent local time must be changed. No payment gateway, exchange rate conversion, fees or financial settlement is implemented.
- The fresh project has no seed. Create inventory through the administration pages. Test fixtures stay in the in-memory test database.

## Remaining work before launch

Provide the real project settings, migrate and test against Supabase, verify Auth emails and redirects, run the two-connection race and browser suite on a host that supports them. Review brand, business contacts, licensed product photography and required company policies. The hosted system and real-world performance remain unverified. No cloud resources were provisioned or modified.

The UI uses a source-owned, customized shadcn-style Button and native labeled controls. Charting is limited to the requested activity and utilization measures. A large fleet may need a distinct-category query above the PostgREST row limit. Uploaded files use server-validated MIME, signature, length and generated paths. Administrative Storage APIs remain restricted to trusted administrators. Review file-size and request limits on the selected host. Refer to TEST_REPORT.md for sandbox limitations.