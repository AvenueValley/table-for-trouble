# Table for Trouble — build with GNU Make + tsc 7 + Oxlint. No bundler.
# The Relate WASM glue is loaded at runtime from public/relate/ (static files),
# never bundled (DESIGN.md §3). Compiled app modules are plain ES modules.

SHELL := /bin/bash
ROOT := $(patsubst %/,%,$(dir $(abspath $(lastword $(MAKEFILE_LIST)))))
NODE_MODULES := $(ROOT)/node_modules
TSC := $(NODE_MODULES)/.bin/tsc
OXLINT := $(NODE_MODULES)/.bin/oxlint
WASM_PKG := $(NODE_MODULES)/@relate/relate-wasm
PUBLIC := $(ROOT)/public
BUILD := $(ROOT)/build

# The four entries relate.js needs beside itself, served unchanged.
ENGINE_FILES := relate.js relate_bg.wasm trap.js snippets

.PHONY: all build dev test lint clean stores serve check

all: build

TS_SOURCES := $(shell find $(ROOT)/src $(ROOT)/scripts $(ROOT)/tests -name '*.ts' 2>/dev/null)

## Compile TypeScript to build/, then assemble the static site under public/.
build: $(PUBLIC)/app/main.js $(PUBLIC)/relate/relate.js

# A single compile step: tsc 7 (NodeNext) emits .js with relative .js
# specifiers straight to build/. All three outputs share this one run.
$(BUILD)/src/main.js $(BUILD)/tests/run.js $(BUILD)/scripts/build-store.js: $(TS_SOURCES) $(ROOT)/tsconfig.json
	$(TSC) -p $(ROOT)/tsconfig.json

# Copy compiled app modules into public/app/ (browser loads them as ES modules).
$(PUBLIC)/app/main.js: $(BUILD)/src/main.js
	mkdir -p $(PUBLIC)/app
	cp -R $(BUILD)/src/. $(PUBLIC)/app/

# Serve the engine's own files unchanged. A bundler breaks their relative imports.
$(PUBLIC)/relate/relate.js:
	mkdir -p $(PUBLIC)/relate
	cp -R $(addprefix $(WASM_PKG)/,$(ENGINE_FILES)) $(PUBLIC)/relate/

## Build the committed .rl stores judges can open (Node client).
stores: $(BUILD)/scripts/build-store.js
	node $(BUILD)/scripts/build-store.js

## Run the headless test suite against the real WASM engine.
test: $(BUILD)/tests/run.js
	node $(BUILD)/tests/run.js

## Lint with Oxlint. spike/ is throwaway research, excluded.
lint:
	$(OXLINT) src scripts tests .agents --deny-warnings

## Type-check only (no emit).
check:
	$(TSC) -p $(ROOT)/tsconfig.json --noEmit

## Local dev server: static files, correct .wasm MIME, no bundler.
## Uses a tiny Node server (scripts/serve.js).
dev: build
	node $(ROOT)/scripts/serve.js

## Remove generated artifacts (NOT the committed .rl stores judges inspect).
clean:
	rm -rf $(BUILD) $(PUBLIC)/app $(PUBLIC)/relate
