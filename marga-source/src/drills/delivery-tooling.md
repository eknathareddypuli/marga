## Apps never apply
level: junior
A Flux Kustomization for apps stays not ready.

```text
$ flux get kustomizations
apps False no matches for kind "ServiceMonitor"
infra True Applied revision
```
? What is the fix?
+ Add dependsOn so apps wait for the infrastructure Kustomization that installs the CRDs
- Delete the apps folder
- Restart the nodes
why: The CRD must exist before resources that use it..

## Two thousand pods at once
level: junior
A nightly workflow fills the cluster and delays other services.

```text
$ kubectl get pods -n batch --no-headers | wc -l
2043
```
? What should you set?
+ A parallelism limit, resource requests and a TTL for finished pods
- A bigger image
- A longer name
why: Limits stop a fan out from taking every node..

## A failure nobody can reproduce
level: mid
A job fails only in the CI service and each fix needs a commit and a long wait.

```text
$ git log --oneline | head -3
fix ci again
fix ci
try again
```
? What is a good change?
+ Move the steps into code that runs the same way locally, such as Dagger functions
- Add more CI minutes
- Disable the test
why: The same command locally shortens the loop.. This is the safest first step.

## Two hundred update pull requests
level: mid
An update bot opened two hundred pull requests in a day.

```text
$ gh pr list --author app/renovate | wc -l
214
```
? What configuration helps?
+ A schedule, a limit on open pull requests, grouping and a minimum release age
- Close every pull request
- Turn off tests
why: Controlled flow keeps updates reviewable.. This is the safest first step.

## ImagePullBackOff during scale up
level: senior
New pods cannot pull images during a traffic peak.

```text
$ kubectl describe pod shop-web-7d | grep -i toomanyrequests
rate limit exceeded
```
? What is the lasting fix?
+ Pull through a private proxy cache such as Harbor and mirror critical images
- Retry faster
- Use latest tags
why: Your own registry removes the public rate limit risk..
