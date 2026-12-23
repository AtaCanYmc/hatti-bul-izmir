.PHONY: help install install-web typecheck lint test test-watch build dataset-build benchmark character-sample story-sample story-benchmark story-corpus web-dev web-build web-typecheck e2e check clean

help:
	@echo "HATTI BUL: Izmir — Make targets"
	@echo "  make install       Install root dependencies"
	@echo "  make install-web   Install apps/web dependencies"
	@echo "  make typecheck     Run root TypeScript typecheck"
	@echo "  make lint          Run ESLint on src, tests and apps/web/src (hooks rules, layer boundaries)"
	@echo "  make test          Run Vitest test suite"
	@echo "  make test-watch    Run Vitest in watch mode"
	@echo "  make build         Build root TypeScript output"
	@echo "  make dataset-build Regenerate versioned Izmir 5-mode dataset bundle"
	@echo "  make character-sample Report validity and variety of 1,000 story characters"
	@echo "  make story-sample  Refresh the story report and Turkish proofreading sheet"
	@echo "  make story-benchmark Measure 2,000 story journeys per rule family"
	@echo "  make story-corpus  Refresh the balanced story corpus and playtest links"
	@echo "  make web-dev       Start apps/web Vite dev server"
	@echo "  make web-typecheck Run apps/web TypeScript typecheck"
	@echo "  make web-build     Build apps/web production bundle"
	@echo "  make e2e           Build web and run Playwright E2E (Chromium, Firefox, WebKit, mobile)"
	@echo "  make check         Run full verification (root + web)"
	@echo "  make clean         Remove build outputs (dist, apps/web/dist)"

install:
	npm ci

install-web:
	cd apps/web && npm ci

typecheck:
	npm run typecheck

lint:
	npm run lint

test:
	npm test

test-watch:
	npm run test:watch

build:
	npm run build

dataset-build: build
	node dist/pipeline/cli.js

benchmark: build
	node dist/challenges/benchmarkCli.js 1000

character-sample: build
	node dist/characters/sampleCli.js 1000

story-sample: build
	node dist/stories/sampleCli.js docs/roadmaps/story-03-story-sample.json docs/roadmaps/story-03-proofreading.md

story-benchmark: build
	node dist/stories/journeyBenchmarkCli.js docs/roadmaps/story-04-benchmark.json docs/roadmaps/story-04-benchmark.md

story-corpus: build
	node dist/stories/corpusCli.js docs/playtests/story-corpus.json docs/playtests/story-corpus.md

web-dev:
	cd apps/web && npm run dev

web-typecheck:
	cd apps/web && npm run typecheck

web-build:
	cd apps/web && npm run build

e2e: web-build
	cd apps/web && npm run e2e

check: typecheck lint test build web-typecheck web-build

clean:
	rm -rf dist apps/web/dist
