# 001 · Deployment fails during installation

**P1 · Fixed**

The Pages workflow uses pnpm 9. With the new `pnpm-workspace.yaml`, running `pnpm install --frozen-lockfile` on 9.15.9 fails with “packages field missing or empty” before CI can run checks.

A clean install should accept the root package and leave the lockfile unchanged.

Declared the root package and enabled the esbuild build script. Verified a frozen install with pnpm 9.15.9 in an isolated directory using the populated offline store. The lockfile was byte-for-byte unchanged.
