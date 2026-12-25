# C++, WebAssembly & RapidFuzz Status

## Current Implementation Status

**Honest Verification Notice:** During the repository audit (`docs/PROJECT_AUDIT.md`, finding `AUD-C01`), no C++ source files (`.cpp`, `.h`, `.hpp`), `CMakeLists.txt`, `Makefile`, RapidFuzz package, or compiled `.wasm` binary were found in this repository.

The active fuzzy matching engine runs in **pure TypeScript** (`lib/matching-engine.ts`) using:

- `myersBitParallelSimilarity()` — Eugene Myers' 64-bit bit-parallel Levenshtein distance implemented with JavaScript `BigInt` bitmasks.
- `tokenSortSimilarity()` — delimiter-tokenized sorted comparison fallback for strings longer than 64 characters.
- `computeStringSimilarity()` — returns the maximum score across raw, token-sorted, and canonically normalized strings.

Runtime telemetry accurately reports `rapidFuzzWasmAccelerated: false` and displays `TS BIT-PARALLEL ENGINE` in the header HUD.

## Build Configuration

`next.config.mjs` retains Webpack's `experiments.asyncWebAssembly: true` flag so a future WASM module can be integrated without changing Next.js build settings. No Emscripten (`emcc`) toolchain is required to build, test, or deploy the current application.

## Environment Check (Observed 2026-12-26)

- `node`: `v24.13.0`
- `npm`: `11.3.0`
- `g++`: installed (`C:\MinGW\bin\g++.exe` and LLVM-MinGW)
- `emcc` (Emscripten): **not installed**

## Roadmap for Optional WASM / RapidFuzz Integration

If a future contributor adds a C++/RapidFuzz WebAssembly module:

1. Add C++ source files (e.g. `native/rapidfuzz_matcher.cpp`) and a reproducible build script (e.g. `scripts/build-wasm.sh` using pinned Emscripten SDK + pinned RapidFuzz header-only tag).
2. Commit or publish the compiled `.wasm` and JS glue artifact under `public/wasm/` so hosting platforms without `emcc` (such as Vercel) can serve it reliably.
3. Serve `.wasm` assets with `Content-Type: application/wasm`.
4. Wrap initialization inside a bundled Web Worker (`new Worker(new URL(..., import.meta.url))`) with automatic fallback to `myersBitParallelSimilarity()` on load failure or CSP restriction.
5. Set `rapidFuzzWasmAccelerated: true` **only** after verifying the loaded WASM module handles real calls, and benchmark both paths on identical datasets before claiming speedup metrics.
