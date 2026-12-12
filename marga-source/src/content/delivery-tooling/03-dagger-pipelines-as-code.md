---
title: Dagger: pipelines as code
minutes: 12
summary: Write build and test pipelines in a real language with Dagger, run the same pipeline on a laptop and in CI, and use its cache to speed up repeated runs.
---

Most CI systems define pipelines in YAML that only run on the server. Dagger lets you write the pipeline as functions in Go, Python or TypeScript and run them anywhere a container engine exists.

## What you will learn

- The Dagger engine and functions
- Containers, directories and secrets as objects
- Caching and reuse
- Calling pipelines from CI
- When Dagger is the wrong tool

## Functions that run containers

A Dagger **function** takes inputs, runs steps in containers and returns a result such as a directory, a container or a string. You call it with `dagger call`. The engine runs each step in an isolated container and tracks the inputs, so unchanged steps can be reused.

```python
import dagger
from dagger import dag, function, object_type

@object_type
class Ci:
    @function
    async def test(self, src: dagger.Directory) -> str:
        return await (
            dag.container().from_("python:3.12-slim")
            .with_directory("/app", src).with_workdir("/app")
            .with_exec(["pip", "install", "-r", "requirements.txt"])
            .with_exec(["pytest", "-q"])
            .stdout()
        )
```

```bash
dagger call test --src=.
```

## Secrets and caching

Pass secrets as `Secret` values so they are not written into image layers or logs. Mount cache volumes for package downloads. The engine caches steps by their inputs, and a persistent cache between CI runs makes the pipeline much faster.

## CI as a trigger

The CI file installs the Dagger CLI and runs `dagger call`. Because the logic lives in code, developers can reproduce a failed job locally with the same command.

## Limits

Dagger needs a container engine and adds a layer to learn. For a short, simple pipeline a plain CI file is easier. It helps most when pipelines are long, shared between repositories or hard to debug.

```diagram
title: One pipeline, two places to run it
node: code | Pipeline code | 0 | 1 | Functions in a language. | Hard to read if huge. | store
node: eng | Dagger engine | 1 | 1 | Runs containers. | Needs a container runtime. | process
node: lap | Laptop run | 2 | 0 | Same command. | Local cache differs. | service
node: ci | CI run | 2 | 2 | Same command. | Cold cache is slow. | service
edge: code | eng
edge: eng | lap
edge: eng | ci
```

## Incident: Failures nobody could reproduce

> **Incident:** A job failed only in CI and each debugging attempt cost a fifteen minute wait.

```console
$ dagger call test --src=.
..................F
FAILED tests/test_config.py::test_env - KeyError: 'API_URL'
(this is a simulated illustration, not a real incident)
```

A team kept its build logic in a long CI YAML file with shell steps. A test failed only on the server. Developers could not run the same steps locally, so every attempt needed a commit and a wait. They rewrote the steps as Dagger functions, ran dagger call test locally, found a missing environment variable in a minute, and kept CI as a thin wrapper.

## Common mistakes

- Putting secrets into image layers or logs
- Using Dagger for a three line pipeline
- Starting every CI run with an empty cache
- Writing one giant function instead of small reusable ones

```quiz
Q: What does a Dagger function return?
+ A result such as a directory, container or string
- A cluster :: No.
- A DNS record :: No.
- A node :: No.
> Functions take inputs and return values.

Q: What is the main benefit?
+ The same pipeline runs locally and in CI
- No containers needed :: No.
- Free hosting :: No.
- No tests needed :: No.
> Reproducible runs help debugging.

Q: How should you pass a secret?
+ As a Secret value
- In an image layer :: No.
- In a log line :: No.
- In the repository :: No.
> Secret values stay out of layers and logs.

Q: When is a plain CI file better?
+ For a short, simple pipeline
- For every pipeline :: No.
- Never :: No.
- Only on laptops :: No.
> Dagger adds a layer to learn.
```

```cards
Dagger function :: A pipeline step written in code
Engine :: The runtime that executes containers
Cache volume :: Persistent cache between runs
dagger call :: Runs a function from the command line
```
