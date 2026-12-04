---
name: listing-qa
description: Check a storefront listing (Whop, Gumroad, Notion) against the product manifest and the claims rules before it goes live. Use before creating or editing any listing.
---

# Listing QA

## Inputs
- `products/storefronts/manifest.json` and the SKU id.
- The listing copy file (`products/storefronts/listings/<id>.md`) or the live listing (read via BrowserOS neo, read tier only).

## Checks
1. Name, price, interval and channel product type match the manifest.
2. Every valueStack item in the manifest is either in the listing or deliberately cut; nothing in the listing is missing from the payload.
3. No income, earnings, "passive", "autopilot", "guaranteed" or "replace your salary" promises.
4. Any compensated link has a disclosure adjacent to it and a non-affiliate alternative named.
5. Refund terms stated and consistent with the manifest/catalog.
6. readiness in the manifest is "payload complete" (or the listing says what is not shipped yet).

## Output
A pass/fail table with the exact line that fails and a corrected line. End with: "Human creates or edits the listing."
