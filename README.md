# Accident Reconstructor

![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-live-2364aa)
![Mode C](https://img.shields.io/badge/deployment-Mode%20C-182026)
![License MIT](https://img.shields.io/badge/license-MIT-2f855a)

Live site:

https://baditaflorin.github.io/accident-reconstructor/

Repository:

https://github.com/baditaflorin/accident-reconstructor

Support:

https://www.paypal.com/paypalme/florinbadita

A 3D viewer for crash scenes, with a Go API for dashcam and phone videos. Not finished: it cannot measure a video yet.

## What Works Today

- On the live site, without a server: an invented example in 3D, and saving it as a JSON file. The page contacts no server until you type an address and press Connect.
- With your own server: sending videos, following the job, and seeing and saving its result.
- Not yet: measuring. The server reads the length of a video, not its picture. The track, the points, the cameras and the speed in a result are placeholders, made in `internal/reconstruction/estimate.go` from that length and the reference you type. This is so even when COLMAP is installed. Do not use such a result as evidence.

![Accident Reconstructor screenshot](docs/screenshot.png)

## Quickstart

```sh
npm install
make build
make test
make smoke
make pages-preview
```

## Backend

```sh
go run ./cmd/server
```

The API defaults to:

http://localhost:8080

Type this address into "Address of your server" on the page and press Connect.

## Architecture

```mermaid
flowchart LR
  U["Browser user"] --> P["GitHub Pages static frontend"]
  P --> N["nginx on host port 25342"]
  N --> A["Docker Go API :8080"]
  A --> T["COLMAP / OpenCV adapters / GDAL / FFmpeg / Ollama"]
  A --> S["Case artifact volume"]
```

Architecture docs:

https://github.com/baditaflorin/accident-reconstructor/blob/main/docs/architecture.md

ADRs:

https://github.com/baditaflorin/accident-reconstructor/tree/main/docs/adr

API contract:

https://github.com/baditaflorin/accident-reconstructor/blob/main/api/openapi.yaml

Deploy guide:

https://github.com/baditaflorin/accident-reconstructor/blob/main/deploy/README.md

## Local Hooks

```sh
make install-hooks
```

The hooks run local checks only. This repository intentionally does not use GitHub Actions.

## Legal Note

This tool is an aid for organizing and explaining evidence. It does not certify legal admissibility, assign fault, or replace a qualified reconstruction expert.
