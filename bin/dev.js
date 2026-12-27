#!/usr/bin/env -S node --import tsx
import oclif from '@oclif/core';

await oclif.execute({ type: 'esm', development: true, dir: import.meta.url });
