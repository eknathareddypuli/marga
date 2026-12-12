---
title: Kubernetes disaster recovery
summary: RPO and RTO tiers, etcd snapshot and restore, Velero commands and a restore drill checklist.
module: k8s-dr
---

## Recovery strategies

| Strategy | Recovery speed | Cost |
|----------|----------------|------|
| Backup and restore | Hours | Lowest |
| Pilot light | Tens of minutes | Low |
| Warm standby | Minutes | Medium |
| Active active | Near zero | Highest |

## Definitions

| Term | Meaning |
|------|---------|
| RPO | How much data you can lose, as time |
| RTO | How long you can be down |
| Blast radius | What one failure or mistake can reach |

## etcd commands

| Job | Command |
|-----|---------|
| Snapshot | `etcdctl snapshot save FILE` with the TLS flags |
| Check | `etcdutl snapshot status FILE --write-out=table` |
| Restore | `etcdutl snapshot restore FILE --data-dir DIR` |

## Velero commands

| Job | Command |
|-----|---------|
| Backup a namespace | `velero backup create NAME --include-namespaces NS` |
| List backups | `velero backup get` |
| Restore | `velero restore create --from-backup NAME` |
| Test elsewhere | `--namespace-mappings old:new` |

## Drill checklist

| Check | Question |
|-------|----------|
| Time | Did recovery meet the RTO |
| Data | How old was the newest restored record |
| Keys | Are secrets and encryption keys in the recovery place |
| Images | Can the registry serve images there |
| Report | Was the plan updated |

## Handy commands

```bash
velero backup get
```

```bash
kubectl get volumesnapshot -A
```

```bash
kubectl get pods -A --field-selector=status.phase!=Running
```

## Recovery warnings

> **Warning:** A backup you have never restored is a hope, not a backup. Schedule restore drills and record the time they take.

> **Warning:** Keep backups outside the cluster and the account they protect. If an attacker or a mistake can delete both, you have one copy.

> **Warning:** A snapshot is not a backup by itself. It usually lives in the same failure domain as the volume.

> **Warning:** Restoring etcd on a live cluster can roll back every object. Follow the full procedure and stop the API servers first.

## More commands

```bash
velero backup get
```

```bash
velero restore create --from-backup NAME
```

```bash
kubectl get volumesnapshot -A
```
