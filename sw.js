'use strict';
/* Versioned precache. Each release has its own cache, so a cached file always matches the release it belongs to.
   Install saves only the core and is quick. The rest is saved in the background (and on demand as it is used),
   so a first visit on a slow phone is not blocked by tens of megabytes. */
const CACHE = 'marga-4ceff022';
const CORE = ["./","index.html","offline.html","icon-192.png","apple-touch-icon.png","assets/app.css","assets/bundle.js","assets/app.js","assets/data.js","assets/i18n.js","assets/voice.js","assets/counter.js","assets/calc.js","assets/a11y.js","assets/extras.js","assets/net.js","assets/search.js","assets/yaml.js","assets/explainers.js","assets/lab.js","assets/more.js","assets/placement.js","assets/tracks.js","assets/broken.js","assets/labs-ui.js","assets/termlabs-ui.js","assets/features.js","assets/badges.js","assets/choose.js","assets/compare.js","assets/skilllab.js","assets/casefile.js","assets/sdlab.js","assets/safeexpr.js","assets/widgets.js","assets/diagrams.js","assets/plans.js","assets/replay.js","assets/portfolio.js","assets/guided.js","assets/handbook.js","assets/share.js","assets/vmlinux.js","assets/challenge-core.js","assets/challenge.js","assets/workshop.js","assets/interviewlab.js","assets/roadmap.js","assets/searchpage.js","assets/guide.js","assets/explain-out.js","assets/designs.js","assets/crosslinks.js","assets/cloudcompare.js","assets/learn.js","assets/tour.js","assets/motion.js","assets/studio.js","assets/guru.js","assets/journey.js","assets/home.js","assets/polish.js","assets/r60.js","assets/r61.js","assets/r62.js","assets/r63.js","assets/r64.js","assets/r65.js","assets/r66.js","assets/r67.js","assets/r68.js","assets/r70.js","assets/r71.js","assets/r73.js","icon.svg","manifest.webmanifest","assets/fonts/bricolage-grotesque.woff2","assets/fonts/source-serif-4.woff2","assets/fonts/source-serif-4-italic.woff2","assets/fonts/jetbrains-mono.woff2"];
const REST = ["assets/lessons/linux.js","assets/lessons/git.js","assets/lessons/bash.js","assets/lessons/python.js","assets/lessons/networking.js","assets/lessons/docker.js","assets/lessons/cicd.js","assets/lessons/kubernetes.js","assets/lessons/terraform.js","assets/lessons/cloud.js","assets/lessons/observability.js","assets/lessons/sre.js","assets/lessons/security.js","assets/lessons/ansible.js","assets/lessons/databases.js","assets/lessons/go.js","assets/lessons/helm.js","assets/lessons/cloud-iam.js","assets/lessons/k8s-ops.js","assets/lessons/argocd.js","assets/lessons/llm.js","assets/lessons/prompting.js","assets/lessons/claude-skills.js","assets/lessons/mcp.js","assets/lessons/system-design.js","assets/lessons/mlops.js","assets/lessons/aiops.js","assets/lessons/aiops-practice.js","assets/lessons/virtualization.js","assets/lessons/storage.js","assets/lessons/kubevirt.js","assets/lessons/ceph.js","assets/lessons/vault.js","assets/lessons/sql-ops.js","assets/lessons/gpu-serving.js","assets/lessons/openstack.js","assets/lessons/baremetal.js","assets/lessons/service-mesh.js","assets/lessons/proxies.js","assets/lessons/messaging.js","assets/lessons/cfn-bicep.js","assets/lessons/gcp.js","assets/lessons/platform.js","assets/lessons/k8s-exam.js","assets/lessons/k8s-control-plane.js","assets/lessons/k8s-lifecycle.js","assets/lessons/k8s-network.js","assets/lessons/k8s-resources.js","assets/lessons/k8s-security.js","assets/lessons/obs-deep.js","assets/lessons/k8s-supply-chain.js","assets/lessons/iac-beyond.js","assets/lessons/leadership.js","assets/lessons/ai-infra.js","assets/lessons/rust-infra.js","assets/lessons/db-ops.js","assets/lessons/python-ops.js","assets/lessons/data-platform.js","assets/lessons/multi-cloud.js","assets/lessons/platform-tools.js","assets/lessons/finops.js","assets/lessons/secrets-pki.js","assets/lessons/linux-internals.js","assets/lessons/troubleshooting-scenarios.js","assets/lessons/reliability-practice.js","assets/lessons/infra-design.js","assets/lessons/agent-platforms.js","assets/lessons/cilium-ebpf.js","assets/lessons/ai-serving-k8s.js","assets/lessons/delivery-tooling.js","assets/lessons/policy-as-code.js","assets/lessons/k8s-autoscaling.js","assets/lessons/k8s-dr.js","assets/lessons/devsecops-pipeline.js","assets/lessons/k8s-databases.js","assets/lessons/cloud-networking.js","assets/lessons/linux-perf.js","assets/lessons/k3s-edge.js","assets/lessons/caching.js","assets/lessons/ai-observability.js","assets/lessons/backup-recovery.js","assets/lessons/golden-images.js","assets/lessons/fleet-os-lifecycle.js","assets/term-fs.js","assets/term-parse.js","assets/term-exec.js","assets/term-cmds.js","assets/term-text.js","assets/term-awk.js","assets/term-jq.js","assets/term-sys.js","assets/term-net.js","assets/term-k8s.js","assets/term-docker.js","assets/term-cloud.js","assets/term-iac.js","assets/term-helm.js","assets/term-infra.js","assets/term-hw.js","assets/term-labs.js","assets/i18n/te.js","assets/i18n/hi.js","assets/i18n/ta.js","assets/i18n/kn.js","assets/i18n/ml.js","assets/i18n/bn.js","assets/i18n/es.js","assets/i18n/de.js","assets/i18n/fr.js","assets/i18n/pt.js","assets/i18n/mr.js","assets/i18n/id.js","assets/i18n/gu.js","assets/i18n/ru.js","cheatsheets/","shots/diagram.webp","shots/lab.webp","shots/path.webp","shots/today.webp","cheatsheets/agent-platforms.html","cheatsheets/ai-infra.html","cheatsheets/ai-observability.html","cheatsheets/ai-serving-k8s.html","cheatsheets/aiops-practice.html","cheatsheets/aiops.html","cheatsheets/ansible.html","cheatsheets/argocd.html","cheatsheets/aws.html","cheatsheets/azure.html","cheatsheets/backup-recovery.html","cheatsheets/baremetal.html","cheatsheets/bash.html","cheatsheets/caching.html","cheatsheets/ceph.html","cheatsheets/cfn-bicep.html","cheatsheets/cicd.html","cheatsheets/cilium-ebpf.html","cheatsheets/claude-skills.html","cheatsheets/cloud-iam.html","cheatsheets/cloud-networking.html","cheatsheets/data-platform.html","cheatsheets/databases.html","cheatsheets/db-ops.html","cheatsheets/delivery-tooling.html","cheatsheets/devsecops-pipeline.html","cheatsheets/docker.html","cheatsheets/finops.html","cheatsheets/fleet-os-lifecycle.html","cheatsheets/gcp.html","cheatsheets/git.html","cheatsheets/go.html","cheatsheets/golden-images.html","cheatsheets/gpu-serving.html","cheatsheets/helm-beginners.html","cheatsheets/helm.html","cheatsheets/iac-beyond.html","cheatsheets/infra-design.html","cheatsheets/k3s-edge.html","cheatsheets/k8s-autoscaling.html","cheatsheets/k8s-control-plane.html","cheatsheets/k8s-databases.html","cheatsheets/k8s-dr.html","cheatsheets/k8s-exam.html","cheatsheets/k8s-lifecycle.html","cheatsheets/k8s-network.html","cheatsheets/k8s-ops.html","cheatsheets/k8s-resources.html","cheatsheets/k8s-security.html","cheatsheets/k8s-supply-chain.html","cheatsheets/kubernetes.html","cheatsheets/kubevirt.html","cheatsheets/leadership.html","cheatsheets/linux-internals.html","cheatsheets/linux-perf.html","cheatsheets/linux.html","cheatsheets/llm.html","cheatsheets/mcp.html","cheatsheets/messaging.html","cheatsheets/mlops.html","cheatsheets/multi-cloud.html","cheatsheets/networking.html","cheatsheets/obs-deep.html","cheatsheets/openstack.html","cheatsheets/platform-tools.html","cheatsheets/platform.html","cheatsheets/policy-as-code.html","cheatsheets/prometheus.html","cheatsheets/prompting.html","cheatsheets/proxies.html","cheatsheets/python-ops.html","cheatsheets/python.html","cheatsheets/reliability-practice.html","cheatsheets/rust-infra.html","cheatsheets/secrets-pki.html","cheatsheets/security.html","cheatsheets/service-mesh.html","cheatsheets/sql-ops.html","cheatsheets/sre.html","cheatsheets/storage.html","cheatsheets/system-design.html","cheatsheets/systemd.html","cheatsheets/terraform.html","cheatsheets/troubleshooting-scenarios.html","cheatsheets/vault.html","cheatsheets/virtualization.html"];
let warming = null;

function put(c, url) {
  return fetch(new Request(url, { cache: 'reload' })).then((res) => { if (!res || !res.ok) throw new Error(url); return c.put(url, res); });
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => put(c, u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function status() {
  return caches.open(CACHE).then((c) => c.keys()).then((ks) => {
    const have = new Set(ks.map((r) => new URL(r.url).pathname));
    const need = CORE.concat(REST).map((u) => new URL(u, self.registration.scope).pathname);
    return { type: 'status', total: need.length, cached: need.filter((p) => have.has(p)).length, warming: !!warming };
  });
}
function tell(msg) { return self.clients.matchAll().then((cs) => cs.forEach((c) => c.postMessage(msg))); }

/* Save the remaining files a few at a time. A failure is skipped and retried on the next call. */
function warm() {
  if (warming) return warming;
  warming = caches.open(CACHE).then((c) => c.keys().then((ks) => {
    const have = new Set(ks.map((r) => new URL(r.url).pathname));
    const todo = REST.filter((u) => !have.has(new URL(u, self.registration.scope).pathname));
    let i = 0;
    const worker = () => i >= todo.length ? Promise.resolve() : put(c, todo[i++]).catch(() => null).then(worker);
    return Promise.all([worker(), worker(), worker(), worker()]);
  })).then(() => status()).then((s) => tell(s)).catch(() => null).then(() => { warming = null; });
  return warming;
}

self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.type === 'warm') event.waitUntil(warm());
  if (d.type === 'status') event.waitUntil(status().then((s) => event.source && event.source.postMessage(s)));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit; /* versioned: the copy is the one that shipped with this release */
      return fetch(req).then((res) => {
        if (res && res.ok && !/^bytes/.test(req.headers.get('range') || '')) c.put(req, res.clone());
        return res;
      }).catch(() => {
        if (req.mode === 'navigate') {
          const p = new URL(req.url).pathname.replace(/index\.html$/, '');
          const scope = new URL(self.registration.scope).pathname;
          return p === scope ? c.match('index.html') : c.match('offline.html');
        }
        return Response.error();
      });
    }))
  );
});
