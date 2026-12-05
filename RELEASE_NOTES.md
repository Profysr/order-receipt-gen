# Amz Order Preview — v1.2.1

## What's new

- **Settings page: choose your data folder** — Added a settings page that lets you set a user-defined location for app data, plus data management functions to move/manage it.
- **Order preview capture reworked** — Replaced the html-to-image step with Windows capture provided by the Electron app (hidden-window rendering), added zoom reset and a bitmap height limit for more reliable previews.
- **Amazon Ember fonts** — Bundled the Amazon Ember (Regular + Bold) webfonts and applied them to the Order Preview so output matches Amazon's look.
- **US marketplace flag** — Added a US flag to the order preview header with refreshed preview styles.
- **Order form labels** — Cleaned up sender/destination field labels in the OrderForm component.

## Removed / changed

- **Tray icon removed** — The background tray icon and its behavior were removed; window close behavior is now simpler and more predictable.
- **Cleanup** — Removed temporary benchmark/probe pages and renamed preview files.

## Installation

Download the latest `Amz.Order.Preview.Setup.1.2.1.exe` from the GitHub Releases page.
