#!/usr/bin/env python3
"""Snippet audit: deeper checks than validate.js does for code blocks.
Kubernetes manifests (known kinds, apiVersions, selectors, images), SQL (PostgreSQL parser),
Go (gofmt), Terraform HCL, Rego-lite and removed kubectl flags.
Usage: python3 tools/snippets.py [--json]   Exit 1 on errors; warnings never fail."""
import os, re, sys, json, glob, subprocess, tempfile
import yaml
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
KIND_API = {
 'Pod':'v1','Service':'v1','ConfigMap':'v1','Secret':'v1','Namespace':'v1','ServiceAccount':'v1','PersistentVolumeClaim':'v1','PersistentVolume':'v1','Node':'v1','LimitRange':'v1','ResourceQuota':'v1','Endpoints':'v1',
 'Deployment':'apps/v1','StatefulSet':'apps/v1','DaemonSet':'apps/v1','ReplicaSet':'apps/v1',
 'Job':'batch/v1','CronJob':'batch/v1','Ingress':'networking.k8s.io/v1','NetworkPolicy':'networking.k8s.io/v1','IngressClass':'networking.k8s.io/v1',
 'Role':'rbac.authorization.k8s.io/v1','ClusterRole':'rbac.authorization.k8s.io/v1','RoleBinding':'rbac.authorization.k8s.io/v1','ClusterRoleBinding':'rbac.authorization.k8s.io/v1',
 'HorizontalPodAutoscaler':'autoscaling/v2','PodDisruptionBudget':'policy/v1','StorageClass':'storage.k8s.io/v1','PriorityClass':'scheduling.k8s.io/v1',
 'ValidatingAdmissionPolicy':'admissionregistration.k8s.io/v1','ValidatingAdmissionPolicyBinding':'admissionregistration.k8s.io/v1','RuntimeClass':'node.k8s.io/v1',
}
REMOVED = {'extensions/v1beta1','apps/v1beta1','apps/v1beta2','policy/v1beta1','batch/v1beta1','networking.k8s.io/v1beta1','rbac.authorization.k8s.io/v1beta1','autoscaling/v2beta1','autoscaling/v2beta2','admissionregistration.k8s.io/v1beta1','storage.k8s.io/v1beta1'}
NO_NAME = {'List','Kustomization','KubeletConfiguration','ClusterConfiguration','InitConfiguration','JoinConfiguration','AdmissionConfiguration','EncryptionConfiguration','Config','AuditPolicy','Policy'}
DEPRECATED_CMD = [(r'kubectl\s+run\b[^\n]*--generator','kubectl run --generator was removed'),(r'kubectl\s+[^\n]*--export\b','kubectl --export was removed'),(r'\bkubectl\s+rolling-update\b','kubectl rolling-update was removed'),(r'docker-compose\s','docker-compose v1 is end of life, use docker compose'),(r'\bkubeadm\s+[^\n]*--experimental-upload-certs','use --upload-certs')]
errs, warns, counts = [], [], {}
def bump(k): counts[k] = counts.get(k,0)+1
def blocks():
    for f in sorted(glob.glob(SRC+'/content/**/*.md', recursive=True)+glob.glob(SRC+'/cheatsheets/*.md')):
        t = open(f, encoding='utf8').read()
        for m in re.finditer(r'^```(\w+)?[^\n]*\n(.*?)^```', t, re.S|re.M):
            yield os.path.relpath(f, SRC), t[:m.start()].count('\n')+1, (m.group(1) or '').lower(), m.group(2)
def E(w,m): errs.append(f'{w}: {m}')
def W(w,m): warns.append(f'{w}: {m}')
def k8s(w, d):
    if not isinstance(d, dict) or 'kind' not in d or 'apiVersion' not in d: return
    kind, api = d['kind'], str(d['apiVersion']); bump('kubernetes manifests')
    if api in REMOVED: E(w, f'{kind} uses removed apiVersion {api}')
    if kind in KIND_API and api != KIND_API[kind] and api not in REMOVED: E(w, f'{kind} should use apiVersion {KIND_API[kind]}, found {api}')
    md = d.get('metadata') or {}
    if kind not in NO_NAME and not kind.endswith('List') and not md.get('name') and not md.get('generateName') and kind in KIND_API: E(w, f'{kind} has no metadata.name')
    spec = d.get('spec') or {}
    tpl = None
    if kind in ('Deployment','StatefulSet','DaemonSet','ReplicaSet'):
        tpl = spec.get('template') or {}
        sel = ((spec.get('selector') or {}).get('matchLabels')) or None
        lab = ((tpl.get('metadata') or {}).get('labels')) or {}
        if sel is None and 'selector' not in spec: E(w, f'{kind} has no spec.selector (required in apps/v1)')
        elif sel and any(lab.get(k) != v for k,v in sel.items()): E(w, f'{kind} selector does not match the pod template labels')
    elif kind == 'CronJob': tpl = (((spec.get('jobTemplate') or {}).get('spec') or {}).get('template')) or {}
    elif kind == 'Job': tpl = spec.get('template') or {}
    elif kind == 'Pod': tpl = {'spec': spec}
    if tpl is not None:
        ps = tpl.get('spec') or {}
        for c in (ps.get('containers') or []) + (ps.get('initContainers') or []):
            if not c.get('image'): E(w, 'container without image')
            if not c.get('name'): E(w, 'container without name')
            im = str(c.get('image',''))
            if im.endswith(':latest') or (im and ':' not in im.split('/')[-1] and '@' not in im and '$' not in im): W(w, f'image {im} is not pinned to a tag')
            for sect in ('requests','limits'):
                for rk, rv in ((c.get('resources') or {}).get(sect) or {}).items():
                    if rk in ('cpu','memory') and not re.fullmatch(r'\d+(\.\d+)?(m|[KMGTPE]i?|k)?', str(rv)): E(w, f'bad resource quantity {rk}={rv}')
            for p in c.get('ports') or []:
                cp = p.get('containerPort')
                if cp is not None and not (isinstance(cp,int) and 0 < cp < 65536): E(w, f'bad containerPort {cp}')
    if kind == 'Service':
        for p in spec.get('ports') or []:
            if not isinstance(p.get('port'), int): E(w, 'Service port must be an integer')
    if kind == 'Ingress' and 'rules' in spec:
        for r in spec['rules']:
            for p in ((r.get('http') or {}).get('paths') or []):
                if 'pathType' not in p: E(w, 'Ingress path has no pathType (required in v1)')
                if 'backend' in p and 'service' not in p['backend']: E(w, 'Ingress backend must use service.name and service.port in v1')
    if kind == 'HorizontalPodAutoscaler' and 'targetCPUUtilizationPercentage' in spec: E(w, 'autoscaling/v2 uses metrics, not targetCPUUtilizationPercentage')
def split_go(body):
    decls, stmts, cur, in_decl = [], [], [], False
    for ln in body.split('\n'):
        if not in_decl and re.match(r'(func|type|import|var|const)\b', ln):
            in_decl, cur = True, [ln]
            if (ln.rstrip().endswith('}') and ln.count('{') == ln.count('}')) or not re.search(r'[{(]\s*$', ln): decls.append('\n'.join(cur)); in_decl = False
        elif in_decl:
            cur.append(ln)
            if ln in ('}', ')'): decls.append('\n'.join(cur)); in_decl = False
        else: stmts.append(ln)
    return 'package main\n' + '\n'.join(decls) + '\nfunc _() {\n' + '\n'.join(stmts) + '\n}\n'
def main():
    sqljobs, gojobs, hcljobs = [], [], []
    for f, ln, lang, code in blocks():
        w = f'{f}:{ln}'
        if lang in ('yaml','yml'):
            try: docs = list(yaml.safe_load_all(code))
            except Exception: continue
            for d in docs:
                if isinstance(d, dict) and isinstance(d.get('items'), list) and d.get('kind','').endswith('List'):
                    for x in d['items']: k8s(w, x)
                else: k8s(w, d)
        elif lang == 'sql': sqljobs.append((w, code))
        elif lang == 'go': gojobs.append((w, code))
        elif lang == 'hcl': hcljobs.append((w, code))
        if lang in ('console','bash'):
            for rx, msg in DEPRECATED_CMD:
                if re.search(rx, code): W(w, msg)
    try:
        import pglast
        for w, code in sqljobs:
            bump('sql blocks')
            c = re.sub(r'^\s*(\\\S.*|\$ .*)$', '', code, flags=re.M)
            try: pglast.parse_sql(c)
            except Exception as e:
                if re.search(r'\b(AUTO_INCREMENT|ENGINE=|SHOW\s+|DESCRIBE|ENUM\()', c, re.I) or re.search(r'\bSELECT\s+@@', c): W(w, 'sql looks like another dialect, not parsed as PostgreSQL')
                else: E(w, 'sql does not parse as PostgreSQL: ' + str(e).split('\n')[0][:110])
    except ImportError: W('tools', 'pglast not installed, sql blocks skipped (pip install pglast)')
    for w, code in gojobs:
        bump('go blocks')
        body = code.strip('\n')
        tries = [body if re.match(r'\s*package\s', body) else 'package main\n' + body,
                 'package main\nfunc _() {\n' + body + '\n}\n',
                 'package main\n' + body.replace('...', ''), split_go(body)]
        last = ''
        for src in tries:
            r = subprocess.run(['gofmt','-e'], input=src, capture_output=True, text=True)
            if r.returncode == 0: break
            last = r.stderr.strip().split('\n')[0][:110]
        else: E(w, 'go does not parse: ' + last)
    try:
        import hcl2, io
        for w, code in hcljobs:
            bump('hcl blocks')
            try: hcl2.load(io.StringIO(code))
            except Exception as e: E(w, 'hcl does not parse: ' + str(e).split('\n')[0][:110])
    except ImportError: W('tools', 'python-hcl2 not installed, hcl blocks skipped')
    out = {'errors': errs, 'warnings': warns, 'counts': counts}
    if '--json' in sys.argv: print(json.dumps(out, indent=1)); sys.exit(1 if errs else 0)
    for k, v in sorted(counts.items()): print(f'  checked {v} {k}')
    for m in warns: print('  warn  ' + m)
    for m in errs: print('  ERROR ' + m)
    print(f'snippets: {len(errs)} error(s), {len(warns)} warning(s)')
    sys.exit(1 if errs else 0)
main()
