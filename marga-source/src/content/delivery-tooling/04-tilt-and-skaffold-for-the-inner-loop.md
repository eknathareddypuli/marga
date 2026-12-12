---
title: Tilt and Skaffold for the inner loop
minutes: 11
summary: Shorten the edit, build, deploy and see loop for Kubernetes apps with Tilt live updates or Skaffold dev, and avoid slow image rebuilds.
---

The inner loop is what a developer does many times a day: change code, run it, check the result. On Kubernetes the default loop of build, push, deploy is slow, so tools exist to shorten it.

## What you will learn

- Why the default loop is slow
- Tilt: Tiltfile, resources and live update
- Skaffold: skaffold dev and profiles
- Dependency layers and caching
- Sharing the setup across a team

## The slow loop

A typical change means building an image, pushing it, updating a manifest and waiting for pods to roll. Even with caching this can take minutes. Developers then avoid the real environment and bugs appear later.

## Tilt

A **Tiltfile** defines images, manifests and links. **Live update** copies changed files into the running container and restarts the process, without a new image.

```python
docker_build('shop/api', './api',
  live_update=[sync('./api/src', '/app/src'),
               run('pip install -r requirements.txt', trigger='requirements.txt')])
k8s_yaml('deploy/api.yaml')
k8s_resource('api', port_forwards=8080)
```

Tilt shows a dashboard with logs and status for every service, so a team sees the whole app in one place.

## Skaffold

`skaffold dev` watches files, builds, deploys and streams logs, and cleans up on exit. **Profiles** in skaffold.yaml change settings for local, dev and CI use. `skaffold run` and `skaffold render` also serve in pipelines.

## Keep builds fast

Order Dockerfile steps so dependency installation is a separate layer from source copy. Use the same base images locally and in CI. Develop against a local cluster such as kind, or a namespace in a shared dev cluster with quotas, and clean up after yourself.

```diagram
title: A short inner loop with live update
node: edit | Edit code | 0 | 1 | Save a file. | Wrong path synced. | process
node: sync | Sync into container | 1 | 1 | Copies changes. | Restart needed. | process
node: run | Running pod | 2 | 1 | New code runs. | Drift from image. | service
node: log | Logs and UI | 3 | 1 | See the result. | Noise from many services. | store
edge: edit | sync
edge: sync | run
edge: run | log
```

## Incident: Three minutes per change

> **Incident:** Developers stopped testing in Kubernetes because each edit needed a full image rebuild.

```console
$ tilt up
Tilt started on http://localhost:10350
api Live Update: syncing 1 file, restarting process
api Ready (2.1s)
(this is a simulated illustration, not a real incident)
```

A team required every change to build and push a full image before it could run in the cluster. The loop took three minutes, so developers tested only on laptops and found configuration bugs in staging. They added Tilt live update for the application code, kept dependency layers cached, and the loop dropped to a few seconds. Staging configuration bugs fell as people tested in a cluster daily.

## Common mistakes

- Rebuilding and pushing a full image for every edit
- Copying dependencies in the same layer as source code
- Leaving dev namespaces and clusters running without quotas
- Using different base images locally and in CI

```quiz
Q: What does Tilt live update do?
+ Syncs changed files into a running container
- Deletes the cluster :: No.
- Builds a new image each time :: No.
- Encrypts code :: No.
> It avoids a full image rebuild for small edits.

Q: What does skaffold dev do?
+ Watches files, builds, deploys and streams logs
- Only lints YAML :: No.
- Creates DNS :: No.
- Replaces Helm :: No.
> It runs the whole dev loop.

Q: Why separate dependency and source layers?
+ Dependency layers stay cached when code changes
- Layers are free :: No.
- It breaks builds :: No.
- It hides code :: No.
> Only the changed layer is rebuilt.

Q: Where should developers test?
+ A local cluster or a limited dev namespace
- Only production :: No.
- Only a laptop with no containers :: No.
- Nowhere :: No.
> A real cluster finds configuration issues early.
```

```cards
Tiltfile :: Tilt configuration in a Python like language
Live update :: Sync files into a running container
skaffold dev :: Watch, build, deploy and stream logs
Profile :: A named set of Skaffold settings
```
