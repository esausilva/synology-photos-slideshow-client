# PROJECT AGENTS

NOTE TO AI: CLAUDE.md is a symlink to this file. When modifying this file, preserve all sections, including those intended for other AI tools. Do not overwrite the entire file; only edit relevant sections and specify if the operation is unique to which AI tool.

## Project Overview

Frontend client for a Synology NAS photo slideshow application. Built with React 19 and TypeScript, using TanStack Start for SSR and file-based routing. Displays photos downloaded from a Synology NAS as a full-screen slideshow with metadata overlays (date, location). Includes a gallery view for browsing thumbnails and a settings page for configuring slideshow behavior. Communicates with a companion C# .NET API via server functions (SSR) and SignalR (real-time browser updates).

## Commands

```bash
pnpm install          # Install dependencies
pnpm dev              # Dev server on port 3500 (sets NODE_TLS_REJECT_UNAUTHORIZED=0)
pnpm build            # Production build (Vite + tsc)
pnpm start            # Run SSR production server (.output/server/index.mjs)

pnpm biome check .    # Lint
pnpm biome format .   # Format
```

Environment variables (`.env`):
- `SERVER__API_BASE_URL` — backend API base URL used by server functions (SSR/Node.js context)
- `CLIENT__API_BASE_URL` — backend API base URL used by the browser (SignalR, client-side requests)

## Docker

```bash
# Local — run when developing/testing locally
docker-compose -f docker-compose.yaml -f docker-compose.local.yaml build
docker-compose -f docker-compose.yaml -f docker-compose.local.yaml up -d

# To deploy — run when pushing to Docker Hub
docker-compose build
docker push esausilva/synology.photos.slideshow.client:latest
```

## Release Tags

Use a `vMAJOR.MINOR.PATCH` tag. Bump the patch version for fixes, the minor version for backward-compatible features, or the major version for breaking changes.

From this repo, fetch the existing tags and confirm that `origin/main` points to the commit you want to release.

```bash
git fetch --tags origin
git tag --list 'v*.*.*' --sort=-version:refname
git log -1 --oneline origin/main
```

Review the commits from the preceding release tag through `origin/main`. Write a plain-text annotation in `tag-message.txt` using the `v1.0.0` tag format. Start with `Release vX.Y.Z - Short Release Summary`, add a brief overview, then list the changes in dash bullets under `Key Features & Highlights:`. Keep the annotation emoji-free.

```text
Release v1.2.3 - Short Release Summary

Briefly summarize what shipped in this release.

Key Features & Highlights:
- Feature or fix: Describe the change and its impact.
- Deployment or maintenance: Summarize related updates if applicable.
```

Replace the example version with the selected version in both the annotation and the commands. Create the annotated tag from the message file and review its contents before pushing.

```bash
release_tag=v1.2.3
git tag -a "$release_tag" origin/main -F tag-message.txt
git tag --list --format='%(contents)' "$release_tag"
git push origin "refs/tags/$release_tag"
```

Pushing a tag matching `v*.*.*` starts the **Build and Publish Docker Image** workflow. It builds `linux/amd64` and `linux/arm64` images from the tagged commit and publishes them to Docker Hub as `esausilva/synology.photos.slideshow.client`. For a stable tag such as `v1.2.3`, the image tags are `1.2.3`, `1.2`, `1`, and `latest`. [Workflow configuration](.github/workflows/docker-publish.yml)

Check the run for the tag in GitHub **Actions** and confirm that it succeeds before publishing the [GitHub release notes](#github-release-notes).

## GitHub Release Notes

Use the latest pushed release tag as the target and the preceding release tag on the same history as the comparison base. Review the full commit range and inspect the diff so the notes cover all changes that shipped, including fixes, features, dependencies, deployment, and documentation. Replace both example tags with the actual tags.

```bash
git fetch --tags origin
previous_tag=v1.1.0
release_tag=v1.2.3
git log --format='%h %s%n%b' "${previous_tag}..${release_tag}"
git diff --stat "$previous_tag" "$release_tag"
```

Use a title in the form `vX.Y.Z - Short Release Summary`. Follow the headings and bold bullet labels from the [v1.0.0 release](https://github.com/esausilva/synology-photos-slideshow-client/releases/tag/v1.0.0). Keep the title and body emoji-free. Group related changes in the bullets and use the actual version without the leading `v` in the versioned Docker pull command.

When a release contains breaking changes, include `## Breaking Changes` immediately after `## Overview`. Explain what existing users must change when upgrading, such as request fields, configuration keys, runtime versions, or deployment steps.

````markdown
## Overview

Summarize the release in a short paragraph.

## Breaking Changes

Include this section only when the release contains breaking changes. Describe the impact and the steps to upgrade.

## Key Capabilities

* **Change summary**: Describe the change and its impact.

## Docker Image

The image is available on Docker Hub.

```bash
docker pull esausilva/synology.photos.slideshow.client:1.2.3
docker pull esausilva/synology.photos.slideshow.client:latest
```
````

After the Docker publish workflow succeeds, save the reviewed notes to a Markdown file and publish them using the existing tag. Replace the example title and file path as needed.

```bash
release_title="$release_tag - Short Release Summary"
gh release create "$release_tag" --verify-tag --title "$release_title" --notes-file release-notes.md
```

## Commit Messages

- Start with a concise, imperative subject that describes the change. Use a plain subject such as `Fix random slideshow startup crash and slide selection`.
- For multi-part changes, leave a blank line after the subject and summarize the key changes in a `-` bullet list. A subject alone is enough for a simple change.
- Omit all Git trailers, including `Co-Authored-By` and `Signed-off-by`.

## Architecture

**Stack**: TanStack Start (Vite + Nitro + React 19) with TanStack Router for file-based routing and SSR via server functions.

### Data Flow

```
Route loader (browser)
  → createServerFn (runs on Node/Nitro)
    → HTTP request to C# API using SERVER__API_BASE_URL
      → Returns data; transforms image URLs to CLIENT__API_BASE_URL for browser use
        → Rendered via Suspense + Await (deferred, non-blocking)

SignalR (browser, CLIENT__API_BASE_URL/hubs/slideshow)
  → RefreshSlideshow / RefreshGallery events
    → router.invalidate() (debounced 1s) to re-trigger loaders

Favorites (automatic)
  → Drop photos into the 'favorites' folder on the NAS
    → API processes them and sends RefreshSlideshow signal
      → Client automatically updates the slideshow
```

### Key Files

- `src/router.tsx` — Router setup with `scrollRestoration: true`
- `src/routes/__root.tsx` — Root layout: `HeadContent`, `Scripts`, `ToastContainer`, Router devtools
- `src/routes/index.tsx` — Slideshow page; deferred loader calls `getSlides()`
- `src/routes/gallery.tsx` — Gallery page; deferred loader calls `getThumbnails()`
- `src/routes/settings.tsx` — Settings page; triggers photo refresh
- `src/server-functions/index.ts` — All `createServerFn()` definitions (`getSlides`, `getThumbnails`, `getApiBaseUrlForClient`)
- `src/hooks/useSlideshowSignalR.ts` — SignalR lifecycle, reconnect, event handling, returns `connectionId`
- `src/hooks/useRefreshNavigationBlock.ts` — Prevents navigating away from the settings page while a refresh is in progress
- `src/utils/data-access.ts` — IndexedDB helpers: `getSlideshowSettings()`, `upsertSlideshowSettings()`
- `src/utils/http.ts` — `httpRequest()` and `httpPostJson()` wrappers around fetch
- `src/contexts/` — `SlideshowMetadataContext` shares `apiBaseUrl` and `signalRConnectionId` down the tree

### Routing and SSR Pattern

Routes use `createFileRoute()`. Loaders call server functions with `defer()` so the initial render is non-blocking:

```typescript
loader: () => ({ slides: defer(getSlides()) })
// In component:
<Suspense fallback={<Skeleton />}>
  <Await promise={slides}>{(data) => <Slideshow slides={data} />}</Await>
</Suspense>
```

Server functions (`createServerFn`) run in the Node.js/Nitro context and have access to `process.env`. They are the only place to use `SERVER__API_BASE_URL`. Image URLs are rewritten to `CLIENT__API_BASE_URL` before returning so the browser can reach them.

### SignalR Events

| Event | Handler |
|---|---|
| `RefreshSlideshow` | Invalidate router (any route) |
| `PhotoProcessingError` | Show error toast |
| `RefreshGallery` | Invalidate router (gallery route only) |
| `ThumbnailsProcessingError` | Show error toast (gallery only) |

The `connectionId` returned by the hook is sent with delete/download requests so the backend can exclude the requesting client from receiving its own refresh signal.

### IndexedDB (Client Settings)

Database `SynologyPhotosSlideshow`, object store `Settings`, single record (key = 1). Stores: `random`, `intervalInMs`, `displayOverlay`. Auto-initialized with defaults on first access.

### CSS

CSS Modules with camelCase class names (enforced by Biome and Vite config). LightningCSS handles modern CSS features (nesting, etc.). Route-specific styles live in `src/routes/styles/`.

### Conventions

- Path alias `~/*` → `./src/*`
- Constants: `SCREAMING_SNAKE_CASE` (API endpoint paths, route names)
- All error toasts use `showErrorToast()` from `src/utils/` and require manual dismissal
- `routeTree.gen.ts` is auto-generated by TanStack Router — do not edit manually
