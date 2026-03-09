.PHONY: build check lint format test generate clean

build:
	npm run build

check:
	npm run check

lint:
	npm run lint
	npm run format

format:
	npm run format:fix

test:
	npm test

generate:
	npm run generate

clean:
	rm -rf dist
