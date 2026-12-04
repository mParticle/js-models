<img src="https://static.mparticle.com/sdk/mp_logo_black.svg" width="280"><br>

# mParticle JS Models

A collection of TypeScript/JavaScript models for mParticle services, managed as an [npm workspaces](https://docs.npmjs.com/cli/using-npm/workspaces) monorepo. Each package is versioned and published to npm on its own.

## Packages

| Package | Path | Description |
| --- | --- | --- |
| [`@mparticle/event-models`](https://www.npmjs.com/package/@mparticle/event-models) | [packages/events](packages/events) | Event interfaces for mParticle services |
| [`@mparticle/data-planning-models`](https://www.npmjs.com/package/@mparticle/data-planning-models) | [packages/data-planning](packages/data-planning) | Data Planning interfaces for mParticle services |
| [`@mparticle/model-translation`](https://www.npmjs.com/package/@mparticle/model-translation) | [packages/model-translation](packages/model-translation) | Tools for converting events into Data Transfer Objects |
| [`@mparticle/mp-config-json-schema`](https://www.npmjs.com/package/@mparticle/mp-config-json-schema) | [packages/mp-config-schema](packages/mp-config-schema) | JSON Schema for validating an `mp.config.json` file |

See each package's README for usage.

## Publish process

Run `npm run pub -- <package-dir>=<bump> …` locally to publish; it replaces `lerna publish` and publishes each named package at its own version.

## License

Copyright 2018 mParticle, Inc.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
