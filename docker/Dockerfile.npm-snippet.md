# npm install in service Dockerfiles

Copy `docker/npm-docker.rc` to `/root/.npmrc` before `npm install`, and use BuildKit cache:

```dockerfile
COPY docker/npm-docker.rc /root/.npmrc
RUN --mount=type=cache,target=/root/.npm \
    npm install --omit=dev --no-audit --no-fund
```

Requires BuildKit (`DOCKER_BUILDKIT=1`).
