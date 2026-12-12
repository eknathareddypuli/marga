## Checkout returns 502: three layers deep
id: ms-checkout-502
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: A web proxy, an app and a database pooler each hide one fault. Fix them in request order.
@@ story
Customers see 502 Bad Gateway on checkout after last night release. The request goes through nginx, then the app, then PgBouncer to the database. Each layer has a separate mistake, and the second only shows once the first is fixed.
@@ goals
- Layer 1: nginx sends traffic to the app port 8080
- Layer 2: the app uses the current database host db-primary
- Layer 3: the pooler allows 1000 client connections
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- proxy.conf: s#127.0.0.1:8081#127.0.0.1:8080#
@@ world
{"cwd": "/home/user/ms-checkout-502"}
@@ file /home/user/ms-checkout-502/symptoms.md
# Checkout 502
Request path: browser -> nginx (proxy.conf) -> app (app.env) -> pooler (pgbouncer.ini) -> database

1. nginx error log: connect() failed (111: Connection refused) while connecting to upstream 127.0.0.1:8081
2. After that is fixed the app log says: could not translate host name db-old to address
3. After that is fixed the pooler says: no more connections allowed (max_client_conn)

@@ file /home/user/ms-checkout-502/proxy.conf
server {
  listen 80;
  location / { proxy_pass http://127.0.0.1:8081; }
}

@@ file /home/user/ms-checkout-502/app.env
APP_PORT=8080
DB_HOST=db-old
DB_PORT=6432

@@ file /home/user/ms-checkout-502/pgbouncer.ini
[pgbouncer]
max_client_conn = 20
default_pool_size = 20

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-checkout-502/proxy.conf",
  "label": "nginx sends traffic to the app port 8080",
  "re": "proxy_pass http://127\\.0\\.0\\.1:8080"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-checkout-502/proxy.conf",
  "label": "nginx sends traffic to the app port 8080 (old value removed)",
  "re": "8081",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-checkout-502/app.env",
  "label": "the app uses the current database host db-primary",
  "re": "DB_HOST=db-primary"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-checkout-502/app.env",
  "label": "the app uses the current database host db-primary (old value removed)",
  "re": "db-old",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-checkout-502/pgbouncer.ini",
  "label": "the pooler allows 1000 client connections",
  "re": "max_client_conn = 1000"
 }
]
@@ explain
Faults hide behind each other: a connection refused at the proxy stops the request before it can show the DNS error, which stops it before it can show the pooler limit. Read the path from the outside in, change one thing, retest, and read the next log.
@@ solution
cat symptoms.md
cat proxy.conf
sed -i 's#127.0.0.1:8081#127.0.0.1:8080#' proxy.conf
cat app.env
sed -i 's#DB_HOST=db-old#DB_HOST=db-primary#' app.env
cat pgbouncer.ini
sed -i 's#max_client_conn = 20#max_client_conn = 1000#' pgbouncer.ini
cat proxy.conf


## Ingress up, page still 503
id: ms-ingress-service-port
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: An Ingress, a Service and a Deployment disagree on names and ports.
@@ story
The shop site returns 503 from the ingress. The Ingress names a Service port, the Service targets a container port, and the Deployment readiness probe checks a path. Fix them from the Ingress inwards.
@@ goals
- Layer 1: the Ingress uses the port name http
- Layer 2: the Service forwards to container port 8080
- Layer 3: the readiness probe uses the real path /ready
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- ingress.yaml: s#name: web-http#name: http#
@@ world
{"cwd": "/home/user/ms-ingress-service-port"}
@@ file /home/user/ms-ingress-service-port/symptoms.md
# Shop 503
Path: Ingress (ingress.yaml) -> Service (service.yaml) -> Pod (deployment.yaml)

1. ingress controller log: service "shop/web" has no endpoints for port "http"
2. kubectl describe service: targetPort 3000, but the container listens on 8080
3. Pod events: Readiness probe failed: HTTP probe failed with statuscode: 404 on /healthz

@@ file /home/user/ms-ingress-service-port/ingress.yaml
spec:
  rules:
  - host: shop.example.com
    http:
      paths:
      - path: /
        backend:
          service:
            name: web
            port:
              name: web-http

@@ file /home/user/ms-ingress-service-port/service.yaml
spec:
  selector:
    app: web
  ports:
  - name: http
    port: 80
    targetPort: 3000

@@ file /home/user/ms-ingress-service-port/deployment.yaml
containers:
- name: web
  ports:
  - containerPort: 8080
  readinessProbe:
    httpGet: {path: /healthz, port: 8080}

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-ingress-service-port/ingress.yaml",
  "label": "the Ingress uses the port name http",
  "re": "name: http$"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-ingress-service-port/ingress.yaml",
  "label": "the Ingress uses the port name http (old value removed)",
  "re": "web-http",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-ingress-service-port/service.yaml",
  "label": "the Service forwards to container port 8080",
  "re": "targetPort: 8080"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-ingress-service-port/service.yaml",
  "label": "the Service forwards to container port 8080 (old value removed)",
  "re": "3000",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-ingress-service-port/deployment.yaml",
  "label": "the readiness probe uses the real path /ready",
  "re": "path: /ready"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-ingress-service-port/deployment.yaml",
  "label": "the readiness probe uses the real path /ready (old value removed)",
  "re": "/healthz",
  "not": true
 }
]
@@ explain
Ingress, Service and Pod each carry a name or a port, and all must match. A missing endpoint list means the Service selects no ready pods, which can be a port, a label or a probe problem.
@@ solution
cat symptoms.md
cat ingress.yaml
sed -i 's#name: web-http#name: http#' ingress.yaml
cat service.yaml
sed -i 's#targetPort: 3000#targetPort: 8080#' service.yaml
cat deployment.yaml
sed -i 's#path: /healthz#path: /ready#' deployment.yaml
cat ingress.yaml


## Orders stuck in the queue
id: ms-queue-backlog
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: A consumer, its broker settings and its autoscaler all contribute to a growing backlog.
@@ story
The order queue has 400000 messages waiting. The consumer deployment, its broker settings and its autoscaler each have a fault. Fix them in the order that the data flows.
@@ goals
- Layer 1: the worker connects to the broker port 5672
- Layer 2: the autoscaler keeps at least 4 workers
- Layer 3: the prefetch is raised to 20
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- worker.env: s#broker:5673#broker:5672#
@@ world
{"cwd": "/home/user/ms-queue-backlog"}
@@ file /home/user/ms-queue-backlog/symptoms.md
# Queue backlog
Flow: producer -> broker -> consumer (worker.env) -> autoscaler (hpa.yaml) -> deployment (deploy.yaml)

1. worker log: connection refused to amqp://broker:5673
2. After the fix, consumers run but only 1 pod exists, since the HPA minReplicas is 1 and scales on CPU
3. Pods are limited to 1 message at a time (prefetch 1)

@@ file /home/user/ms-queue-backlog/worker.env
BROKER_URL=amqp://broker:5673
PREFETCH=1

@@ file /home/user/ms-queue-backlog/hpa.yaml
spec:
  minReplicas: 1
  maxReplicas: 20
  metrics:
  - type: Resource
    resource: {name: cpu}

@@ file /home/user/ms-queue-backlog/deploy.yaml
env:
- name: PREFETCH
  value: "1"

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-queue-backlog/worker.env",
  "label": "the worker connects to the broker port 5672",
  "re": "broker:5672"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-queue-backlog/worker.env",
  "label": "the worker connects to the broker port 5672 (old value removed)",
  "re": "5673",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-queue-backlog/hpa.yaml",
  "label": "the autoscaler keeps at least 4 workers",
  "re": "minReplicas: 4"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-queue-backlog/deploy.yaml",
  "label": "the prefetch is raised to 20",
  "re": "value: \"20\""
 },
 {
  "t": "contains",
  "path": "/home/user/ms-queue-backlog/deploy.yaml",
  "label": "the prefetch is raised to 20 (old value removed)",
  "re": "\"1\"",
  "not": true
 }
]
@@ explain
A backlog is a rate problem. Check that consumers can connect, that enough of them run, and that each processes a useful number at a time. Queue depth is a better scaling signal than CPU for this kind of worker.
@@ solution
cat symptoms.md
cat worker.env
sed -i 's#broker:5673#broker:5672#' worker.env
cat hpa.yaml
sed -i 's#minReplicas: 1#minReplicas: 4#' hpa.yaml
cat deploy.yaml
sed -i 's#value: "1"#value: "20"#' deploy.yaml
cat worker.env


## Login takes eight seconds
id: ms-slow-login
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: DNS search settings, a timeout and a missing index add up to a slow login.
@@ story
Users wait about eight seconds to log in. The delay comes from three places: slow name lookups in the pod, a client timeout that hides retries, and a missing index on the users table.
@@ goals
- Layer 1: the resolver uses ndots:2
- Layer 2: the client timeout is 3s
- Layer 3: the migration adds an index on email concurrently
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- resolv.conf: s#ndots:5#ndots:2#
@@ world
{"cwd": "/home/user/ms-slow-login"}
@@ file /home/user/ms-slow-login/symptoms.md
# Slow login
Path: app -> DNS (resolv.conf) -> app config (app.yaml) -> database (migration.sql)

1. strace shows each lookup trying five search domains before the right name (ndots:5)
2. The HTTP client timeout is 30 s, so slow dependencies are not cut off
3. The query SELECT * FROM users WHERE email = ? does a sequential scan

@@ file /home/user/ms-slow-login/resolv.conf
search shop.svc.cluster.local svc.cluster.local cluster.local
options ndots:5

@@ file /home/user/ms-slow-login/app.yaml
http:
  timeout: 30s
  retries: 3

@@ file /home/user/ms-slow-login/migration.sql
-- add the missing index

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-slow-login/resolv.conf",
  "label": "the resolver uses ndots:2",
  "re": "ndots:2"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-slow-login/resolv.conf",
  "label": "the resolver uses ndots:2 (old value removed)",
  "re": "ndots:5",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-slow-login/app.yaml",
  "label": "the client timeout is 3s",
  "re": "timeout: 3s"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-slow-login/app.yaml",
  "label": "the client timeout is 3s (old value removed)",
  "re": "30s",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-slow-login/migration.sql",
  "label": "the migration adds an index on email concurrently",
  "re": "CREATE INDEX CONCURRENTLY\\s+\\w+\\s+ON\\s+users\\s*\\(\\s*email"
 }
]
@@ explain
Latency is the sum of many small waits. Fix each: fewer useless lookups, a sensible timeout so a failure is fast and visible, and an index for the common query.
@@ solution
cat symptoms.md
cat resolv.conf
sed -i 's#ndots:5#ndots:2#' resolv.conf
cat app.yaml
sed -i 's#timeout: 30s#timeout: 3s#' app.yaml
cat migration.sql
sed -i '$a CREATE INDEX CONCURRENTLY users_email_idx ON users (email);' migration.sql
cat resolv.conf


## Pod crash loop: config, secret and probe
id: ms-crashloop-config
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: A missing config key, a wrong secret name and a slow readiness probe stack up.
@@ story
The api pod restarts forever. Kubernetes shows three different messages over time as you fix each one.
@@ goals
- Layer 1: the ConfigMap defines LOG_LEVEL
- Layer 2: the pod references the real secret api-credentials
- Layer 3: the liveness probe waits 30 seconds
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- configmap.yaml: $a \  LOG_LEVEL: "info"
@@ world
{"cwd": "/home/user/ms-crashloop-config"}
@@ file /home/user/ms-crashloop-config/symptoms.md
# CrashLoopBackOff
Order: configmap.yaml -> deployment.yaml (secret) -> deployment.yaml (probe)

1. Error: configmap key "LOG_LEVEL" not found
2. After that: secret "api-creds" not found (the secret is named api-credentials)
3. After that: liveness probe failed, initialDelaySeconds is 1 and the app takes 20 s to start

@@ file /home/user/ms-crashloop-config/configmap.yaml
data:
  PORT: "8080"

@@ file /home/user/ms-crashloop-config/secretref.yaml
envFrom:
- secretRef:
    name: api-creds

@@ file /home/user/ms-crashloop-config/probe.yaml
livenessProbe:
  httpGet: {path: /health, port: 8080}
  initialDelaySeconds: 1

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-crashloop-config/configmap.yaml",
  "label": "the ConfigMap defines LOG_LEVEL",
  "re": "LOG_LEVEL:\\s*\"info\""
 },
 {
  "t": "contains",
  "path": "/home/user/ms-crashloop-config/secretref.yaml",
  "label": "the pod references the real secret api-credentials",
  "re": "name: api-credentials"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-crashloop-config/secretref.yaml",
  "label": "the pod references the real secret api-credentials (old value removed)",
  "re": "api-creds\\b(?!entials)",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-crashloop-config/probe.yaml",
  "label": "the liveness probe waits 30 seconds",
  "re": "initialDelaySeconds: 30"
 }
]
@@ explain
A pod can fail for several independent reasons, and the error you see is only the first. Fix in order and read the new event each time.
@@ solution
cat symptoms.md
cat configmap.yaml
sed -i '$a \  LOG_LEVEL: "info"' configmap.yaml
cat secretref.yaml
sed -i 's#api-creds#api-credentials#' secretref.yaml
cat probe.yaml
sed -i 's#initialDelaySeconds: 1#initialDelaySeconds: 30#' probe.yaml
cat configmap.yaml


## Canary rollout returns 503s
id: ms-mesh-canary-503
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: A weight rule, a missing subset and strict mTLS combine to break a mesh canary.
@@ story
You set a 90/10 canary in the mesh and now 10 percent of calls fail with 503. The weights, the subset label and the mTLS mode all need attention.
@@ goals
- Layer 1: the weights add up to 100
- Layer 2: the v2 subset selects version: v2
- Layer 3: mTLS is permissive while legacy clients migrate
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- virtualservice.yaml: s#weight: 20#weight: 10#
@@ world
{"cwd": "/home/user/ms-mesh-canary-503"}
@@ file /home/user/ms-mesh-canary-503/symptoms.md
# Mesh canary 503
Files: virtualservice.yaml, destinationrule.yaml, peerauth.yaml

1. istioctl analyze: weights sum to 110
2. 503 UC: subset v2 selects version: v-2, but pods are labelled version: v2
3. Pods in namespace legacy fail: client without sidecar rejected by STRICT mTLS

@@ file /home/user/ms-mesh-canary-503/virtualservice.yaml
http:
- route:
  - destination: {host: web, subset: v1}
    weight: 90
  - destination: {host: web, subset: v2}
    weight: 20

@@ file /home/user/ms-mesh-canary-503/destinationrule.yaml
subsets:
- name: v1
  labels: {version: v1}
- name: v2
  labels: {version: v-2}

@@ file /home/user/ms-mesh-canary-503/peerauth.yaml
spec:
  mtls:
    mode: STRICT

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-mesh-canary-503/virtualservice.yaml",
  "label": "the weights add up to 100",
  "re": "weight: 10$"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-mesh-canary-503/virtualservice.yaml",
  "label": "the weights add up to 100 (old value removed)",
  "re": "weight: 20",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-mesh-canary-503/destinationrule.yaml",
  "label": "the v2 subset selects version: v2",
  "re": "version: v2\\}"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-mesh-canary-503/destinationrule.yaml",
  "label": "the v2 subset selects version: v2 (old value removed)",
  "re": "v-2",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-mesh-canary-503/peerauth.yaml",
  "label": "mTLS is permissive while legacy clients migrate",
  "re": "mode: PERMISSIVE"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-mesh-canary-503/peerauth.yaml",
  "label": "mTLS is permissive while legacy clients migrate (old value removed)",
  "re": "STRICT",
  "not": true
 }
]
@@ explain
Mesh rules are validated by name and label, so small typos produce 503s rather than clear errors. Use analyze tools, and use permissive mode while unmeshed clients still exist.
@@ solution
cat symptoms.md
cat virtualservice.yaml
sed -i 's#weight: 20#weight: 10#' virtualservice.yaml
cat destinationrule.yaml
sed -i 's#version: v-2#version: v2#' destinationrule.yaml
cat peerauth.yaml
sed -i 's#mode: STRICT#mode: PERMISSIVE#' peerauth.yaml
cat virtualservice.yaml


## Load balancer marks every target unhealthy
id: ms-lb-health-chain
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: A security group, a target port and a health check path disagree.
@@ story
After a Terraform change, the load balancer shows all targets unhealthy. The security group, the target group port and the health check path each differ from what the app does.
@@ goals
- Layer 1: the security group allows port 8080
- Layer 2: the target group uses port 8080
- Layer 3: the health check path is /health
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- sg.tf: s#from_port = 80#from_port = 8080#; s#to_port   = 80#to_port   = 8080#
@@ world
{"cwd": "/home/user/ms-lb-health-chain"}
@@ file /home/user/ms-lb-health-chain/symptoms.md
# Unhealthy targets
Files: sg.tf, tg.tf, healthcheck.tf

1. Health checks time out: the instance security group allows 80, not 8080
2. After that: the target group points to port 80 while the app is on 8080
3. After that: 404 on /healthz, the app serves /health

@@ file /home/user/ms-lb-health-chain/sg.tf
ingress {
  from_port = 80
  to_port   = 80
  protocol  = "tcp"
}

@@ file /home/user/ms-lb-health-chain/tg.tf
resource "aws_lb_target_group" "app" {
  port     = 80
  protocol = "HTTP"
}

@@ file /home/user/ms-lb-health-chain/healthcheck.tf
health_check {
  path = "/healthz"
}

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-lb-health-chain/sg.tf",
  "label": "the security group allows port 8080",
  "re": "from_port = 8080"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-lb-health-chain/sg.tf",
  "label": "the security group allows port 8080 (old value removed)",
  "re": "from_port = 80\\b",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-lb-health-chain/tg.tf",
  "label": "the target group uses port 8080",
  "re": "port\\s+= 8080"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-lb-health-chain/tg.tf",
  "label": "the target group uses port 8080 (old value removed)",
  "re": "port\\s+= 80\\b",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-lb-health-chain/healthcheck.tf",
  "label": "the health check path is /health",
  "re": "path = \"/health\""
 },
 {
  "t": "contains",
  "path": "/home/user/ms-lb-health-chain/healthcheck.tf",
  "label": "the health check path is /health (old value removed)",
  "re": "/healthz",
  "not": true
 }
]
@@ explain
Three layers each have a port or path. A health check needs network access, the right port and the right path, in that order. Terraform plan shows what changes, but only a request shows what is true.
@@ solution
cat symptoms.md
cat sg.tf
sed -i 's#from_port = 80#from_port = 8080#; s#to_port   = 80#to_port   = 8080#' sg.tf
cat tg.tf
sed -i 's#port     = 80#port     = 8080#' tg.tf
cat healthcheck.tf
sed -i 's#/healthz#/health#' healthcheck.tf
cat sg.tf


## Certificate renewed but site still shows the old one
id: ms-cert-renewal
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: A renewal hook, an nginx path and a reload step break the chain.
@@ story
The new certificate was issued, yet browsers still see the expired one. The hook that copies it, the nginx file path and the reload each have a fault.
@@ goals
- Layer 1: the hook copies to fullchain.pem
- Layer 2: nginx reads fullchain.pem
- Layer 3: the hook tests and reloads nginx
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- renew-hook.sh: s#fullchian#fullchain#
@@ world
{"cwd": "/home/user/ms-cert-renewal"}
@@ file /home/user/ms-cert-renewal/symptoms.md
# Old certificate served
Files: renew-hook.sh, nginx-ssl.conf, cron

1. The hook copies to /etc/ssl/site/fullchian.pem (typo)
2. nginx reads /etc/ssl/site/privkey.pem and an old fullchain path
3. The hook never reloads nginx

@@ file /home/user/ms-cert-renewal/renew-hook.sh
#!/bin/sh
cp /etc/letsencrypt/live/site/fullchain.pem /etc/ssl/site/fullchian.pem

@@ file /home/user/ms-cert-renewal/nginx-ssl.conf
ssl_certificate     /etc/ssl/site/old-fullchain.pem;
ssl_certificate_key /etc/ssl/site/privkey.pem;

@@ file /home/user/ms-cert-renewal/reload.sh
#!/bin/sh
# reload after renewal

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-cert-renewal/renew-hook.sh",
  "label": "the hook copies to fullchain.pem",
  "re": "site/fullchain\\.pem"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-cert-renewal/renew-hook.sh",
  "label": "the hook copies to fullchain.pem (old value removed)",
  "re": "fullchian",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-cert-renewal/nginx-ssl.conf",
  "label": "nginx reads fullchain.pem",
  "re": "ssl_certificate\\s+/etc/ssl/site/fullchain\\.pem"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-cert-renewal/nginx-ssl.conf",
  "label": "nginx reads fullchain.pem (old value removed)",
  "re": "old-fullchain",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-cert-renewal/reload.sh",
  "label": "the hook tests and reloads nginx",
  "re": "nginx -t\\s+&&\\s+systemctl reload nginx"
 }
]
@@ explain
Renewal is a chain: issue, copy, reference, reload. A break anywhere keeps the old certificate in use. Always test the configuration and reload, and monitor the certificate the world sees.
@@ solution
cat symptoms.md
cat renew-hook.sh
sed -i 's#fullchian#fullchain#' renew-hook.sh
cat nginx-ssl.conf
sed -i 's#old-fullchain#fullchain#' nginx-ssl.conf
cat reload.sh
sed -i '$a nginx -t \&\& systemctl reload nginx' reload.sh
cat renew-hook.sh


## Disk fills overnight and takes the database down
id: ms-disk-full-cascade
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: Debug logging, missing rotation and a late alert let the disk fill.
@@ story
The server ran out of disk at 03:00. A debug log level, no rotation rule and an alert threshold of 99 percent combined to cause it.
@@ goals
- Layer 1: production logs at info level
- Layer 2: logs rotate daily, keep 7 and compress
- Layer 3: the disk alert fires at 80 percent
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- app.conf: s#level = debug#level = info#
@@ world
{"cwd": "/home/user/ms-disk-full-cascade"}
@@ file /home/user/ms-disk-full-cascade/symptoms.md
# Disk full
Files: app.conf, logrotate-app, alert.yaml

1. app.conf sets level=debug in production, writing 20 GB a day
2. logrotate has no rotate or maxsize, so the log grows without bound
3. The disk alert fires at 99 percent, too late to act

@@ file /home/user/ms-disk-full-cascade/app.conf
[logging]
level = debug

@@ file /home/user/ms-disk-full-cascade/logrotate-app
/var/log/app/app.log {
  daily
}

@@ file /home/user/ms-disk-full-cascade/alert.yaml
- alert: DiskFull
  expr: disk_used_percent > 99

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-disk-full-cascade/app.conf",
  "label": "production logs at info level",
  "re": "level = info"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-disk-full-cascade/app.conf",
  "label": "production logs at info level (old value removed)",
  "re": "debug",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-disk-full-cascade/logrotate-app",
  "label": "logs rotate daily, keep 7 and compress",
  "re": "rotate 7"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-disk-full-cascade/alert.yaml",
  "label": "the disk alert fires at 80 percent",
  "re": "disk_used_percent > 80"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-disk-full-cascade/alert.yaml",
  "label": "the disk alert fires at 80 percent (old value removed)",
  "re": "> 99",
  "not": true
 }
]
@@ explain
Disks fill because of rates. Reduce the rate of writes, bound the retention, and alert early enough to act. Any one fix helps; all three prevent the repeat.
@@ solution
cat symptoms.md
cat app.conf
sed -i 's#level = debug#level = info#' app.conf
cat logrotate-app
sed -i 's#daily#daily\n  rotate 7\n  compress\n  maxsize 500M#' logrotate-app
cat alert.yaml
sed -i 's#> 99#> 80#' alert.yaml
cat app.conf


## After failover the app still writes to the old primary
id: ms-db-failover-stale
module: multi
level: Advanced
minutes: 18
lesson: 
engine: Simulated Linux shell with configuration files from several layers
summary: A hard-coded IP, a DNS TTL and a pooler setting make a failover ineffective.
@@ story
The database failed over to a replica, but the app keeps erroring with read-only transaction errors. It connects by IP, DNS has a long TTL, and the pooler keeps old connections.
@@ goals
- Layer 1: the app connects by the stable name
- Layer 2: the record has a short TTL of 30 seconds
- Layer 3: the pooler recycles connections and checks them
@@ hints
- Start with `cat symptoms.md`. It lists the request path from the outside in.
- Fix one layer at a time and read the next file. A fix in one layer shows the next fault.
- app.env: s#DB_HOST=10.0.2.10#DB_HOST=db-primary.internal#
@@ world
{"cwd": "/home/user/ms-db-failover-stale"}
@@ file /home/user/ms-db-failover-stale/symptoms.md
# Stale primary
Files: app.env, dns-record.txt, pgbouncer.ini

1. DB_HOST is the old primary IP 10.0.2.10
2. The DNS record db-primary has TTL 3600
3. server_lifetime in the pooler is 0 (connections never recycled) and server_check_query is empty

@@ file /home/user/ms-db-failover-stale/app.env
DB_HOST=10.0.2.10
DB_PORT=5432

@@ file /home/user/ms-db-failover-stale/dns-record.txt
db-primary.internal. 3600 IN A 10.0.2.11

@@ file /home/user/ms-db-failover-stale/pgbouncer.ini
[pgbouncer]
server_lifetime = 0
server_check_query =

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/ms-db-failover-stale/app.env",
  "label": "the app connects by the stable name",
  "re": "DB_HOST=db-primary\\.internal"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-db-failover-stale/app.env",
  "label": "the app connects by the stable name (old value removed)",
  "re": "10\\.0\\.2\\.10",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-db-failover-stale/dns-record.txt",
  "label": "the record has a short TTL of 30 seconds",
  "re": "IN A.*|db-primary\\.internal\\. 30 IN A"
 },
 {
  "t": "contains",
  "path": "/home/user/ms-db-failover-stale/dns-record.txt",
  "label": "the record has a short TTL of 30 seconds (old value removed)",
  "re": "3600",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/ms-db-failover-stale/pgbouncer.ini",
  "label": "the pooler recycles connections and checks them",
  "re": "server_check_query = select 1"
 }
]
@@ explain
A failover only helps if clients follow it: use names, keep TTLs short, and make poolers drop broken connections. Test the whole path with a rehearsed failover.
@@ solution
cat symptoms.md
cat app.env
sed -i 's#DB_HOST=10.0.2.10#DB_HOST=db-primary.internal#' app.env
cat dns-record.txt
sed -i 's#3600#30#' dns-record.txt
cat pgbouncer.ini
sed -i 's#server_lifetime = 0#server_lifetime = 600#; s#server_check_query =#server_check_query = select 1#' pgbouncer.ini
cat app.env


## Capstone ticket OPS-4412: the nightly backup stopped
id: cap-ticket-backup
module: multi
level: Advanced
minutes: 40
lesson: 
engine: Simulated Linux shell with a ticket and several files
summary: A ticket, four faults across a script, its schedule, its config and a permission, and one decoy that must stay untouched.
@@ story
Ticket OPS-4412, opened Monday: the nightly backup has not produced an archive since Thursday and nobody was alerted. Read the ticket and the notes the previous owner left, find every reason, and fix them. Two people already tried and changed nothing useful, so read before you edit. One file in the folder looks suspicious but is correct, and changing it will fail the check.
@@ goals
- backup.sh can be run by its owner
- the schedule points at the real script path and runs at 02:30
- the config sends archives to /srv/backups, the folder that exists
- the retention setting keeps 14 days, as the ticket requires
- notes.md was left alone
@@ hints
- Read ticket.md first, then list the folder with ls -l. The ticket gives the order: can it run, is it scheduled, where does it write, how long does it keep.
- Compare the path in schedule.txt with the real location of backup.sh, and compare the destination in backup.conf with the directories that exist under /srv.
- The retention line is a number of days. notes.md explains an old value, but the ticket sets the new one. Do not edit notes.md.
- Set the mode with chmod u+x backup.sh. Use sed -i on backup.conf and schedule.txt, then run cat on both to confirm.
@@ world
{"cwd": "/home/user/cap-ticket-backup"}
@@ file /home/user/cap-ticket-backup/ticket.md
# OPS-4412
Nightly backup has not produced an archive since Thursday.
Requirements from the owner:
- runs every night at 02:30
- archives go to /srv/backups
- keep 14 days of archives
- no alert was sent, so also check the script can be run at all

@@ file /home/user/cap-ticket-backup/notes.md
# Notes from the previous owner
Retention used to be 7 days. That was fine when disks were small.
The archive folder was /srv/old-backups before the disk move.
This file is only history. Nothing here needs to change.

@@ file /home/user/cap-ticket-backup/backup.sh mode=644
#!/bin/sh
. /home/user/cap-ticket-backup/backup.conf
echo "backing up to $DEST, keeping $KEEP_DAYS days"

@@ file /home/user/cap-ticket-backup/backup.conf
DEST=/srv/old-backups
KEEP_DAYS=7

@@ file /home/user/cap-ticket-backup/schedule.txt
30 3 * * * /home/user/backups/backup.sh

@@ checks
[
 {
  "t": "mode",
  "path": "/home/user/cap-ticket-backup/backup.sh",
  "mode": "744",
  "label": "backup.sh can be run by its owner (mode 744)"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-backup/schedule.txt",
  "label": "schedule runs at 02:30 on the real script path",
  "re": "^30 2 \\* \\* \\* /home/user/cap-ticket-backup/backup\\.sh"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-backup/backup.conf",
  "label": "archives go to /srv/backups",
  "re": "DEST=/srv/backups\\b"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-backup/backup.conf",
  "label": "retention is 14 days",
  "re": "KEEP_DAYS=14\\b"
 },
 {
  "t": "unchanged",
  "path": "/home/user/cap-ticket-backup/notes.md",
  "label": "notes.md was left alone"
 }
]
@@ explain
Four separate faults hid behind one symptom, and a silent failure is the worst kind because nothing says which stage broke. Work down the ticket in the order the job runs: can it start, is it scheduled, where does it write, how long does it keep. The decoy matters too: notes.md describes history, and editing it changes nothing but your risk. Real tickets are like this, so read first, change only what the requirement names, and confirm each change with cat.
@@ solution
cat ticket.md
ls -l
chmod 744 backup.sh
sed -i 's#/home/user/backups/backup.sh#/home/user/cap-ticket-backup/backup.sh#' schedule.txt
sed -i 's#^30 3 #30 2 #' schedule.txt
sed -i 's#DEST=/srv/old-backups#DEST=/srv/backups#' backup.conf
sed -i 's#KEEP_DAYS=7#KEEP_DAYS=14#' backup.conf
cat schedule.txt backup.conf


## Capstone ticket OPS-5107: the shop stack will not come up
id: cap-ticket-compose
module: multi
level: Advanced
minutes: 45
lesson: 
engine: Simulated Linux shell with a ticket and several files
summary: A Compose file, an env file and a proxy config disagree. Four faults, one decoy, hints locked until you have tried.
@@ story
Ticket OPS-5107: after the weekend release the shop stack starts but the site shows a gateway error. The stack has a web container, an api container and a proxy in front. The previous change touched ports, a variable name, the start order and a health check. Read the ticket, trace one request from the proxy inwards, and fix every fault. The file README.md is correct and must not be changed.
@@ goals
- the proxy forwards to the api on port 8080
- the api reads the variable name DATABASE_URL that the code expects
- the api waits for the database before it starts
- the health check calls /health, the real path
- README.md was left alone
@@ hints
- Trace one request in order: proxy.conf names the upstream, compose.yml names the ports, api.env names the settings the code reads.
- The code reads DATABASE_URL (see app-notes.txt). Compare that with the name in api.env.
- depends_on belongs in the api service and must name db. The health check path must match the one in app-notes.txt.
- Use sed -i for each fix, then cat the three files and read them as one request path.
@@ world
{"cwd": "/home/user/cap-ticket-compose"}
@@ file /home/user/cap-ticket-compose/ticket.md
# OPS-5107
Site shows 502 after the weekend release.
Path: browser -> proxy -> api -> db
Fix every layer. Do not change the README.

@@ file /home/user/cap-ticket-compose/README.md
# Shop stack
The api listens on 8080. The database is the service called db.
This file is documentation and is correct.

@@ file /home/user/cap-ticket-compose/app-notes.txt
The api reads DATABASE_URL.
The health endpoint is /health.

@@ file /home/user/cap-ticket-compose/proxy.conf
upstream api { server api:8000; }
server { listen 80; location / { proxy_pass http://api; } }

@@ file /home/user/cap-ticket-compose/api.env
DB_URL=postgres://db:5432/shop

@@ file /home/user/cap-ticket-compose/compose.yml
services:
  api:
    image: shop-api:2.4
    env_file: api.env
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/healthz"]
  db:
    image: postgres:17

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-compose/proxy.conf",
  "label": "the proxy forwards to api on 8080",
  "re": "server api:8080"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-compose/api.env",
  "label": "api.env uses DATABASE_URL",
  "re": "^DATABASE_URL="
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-compose/api.env",
  "label": "DB_URL",
  "re": "^DB_URL=",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-compose/compose.yml",
  "label": "the api waits for db",
  "re": "depends_on:\\s*\\n\\s+- db"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-compose/compose.yml",
  "label": "health check calls /health",
  "re": "localhost:8080/health\\\""
 },
 {
  "t": "unchanged",
  "path": "/home/user/cap-ticket-compose/README.md",
  "label": "README.md was left alone"
 }
]
@@ explain
A request crosses three files, and each file is right on its own terms. The proxy pointed at a port the api does not use, the env file named a variable the code never reads, the start order was missing, and the health check asked for a path that does not exist. None of these shows in the others, so trace one request from the edge inwards and check each hand-off. The README is the decoy: it was correct, and a fix that rewrites documentation to match a bug is a fix in the wrong place.
@@ solution
cat ticket.md
cat proxy.conf api.env compose.yml
sed -i 's#api:8000#api:8080#' proxy.conf
sed -i 's#^DB_URL=#DATABASE_URL=#' api.env
sed -i 's#/healthz#/health#' compose.yml
sed -i 's#    env_file: api.env#    env_file: api.env\n    depends_on:\n      - db#' compose.yml
cat compose.yml


## Capstone ticket OPS-6230: the plan wants to destroy production
id: cap-ticket-terraform
module: multi
level: Advanced
minutes: 40
lesson: 
engine: Simulated Linux shell with a ticket and several files
summary: Four faults in a small Terraform folder, one of which would delete a database. A decoy file must stay as it is.
@@ story
Ticket OPS-6230: the weekly plan shows one resource being destroyed and recreated, a tag policy failing, and a variable with no default. The destroy is the dangerous one. Read the ticket, find out why Terraform thinks the database is new, and fix all four faults without touching the file called versions.lock.txt, which pins the provider and is correct.
@@ goals
- the database resource keeps its old name so it is not recreated
- every resource carries the Owner tag
- the variable region has a default of eu-west-1
- the instance count matches the ticket (3)
- versions.lock.txt was left alone
@@ hints
- Terraform tracks a resource by its address. Compare the resource name in main.tf with the name listed in state.txt.
- The tag policy in ticket.md names the required tag. Add it where the tags block is missing it.
- A variable without a default prompts for a value. Add the default line inside the variable block.
- Fix with sed -i. Remember that renaming a resource without a moved block looks like a destroy and create.
@@ world
{"cwd": "/home/user/cap-ticket-terraform"}
@@ file /home/user/cap-ticket-terraform/ticket.md
# OPS-6230
Plan shows: aws_db_instance.main_db will be destroyed, aws_db_instance.primary will be created.
Policy: every resource must carry the tag Owner = "platform".
Capacity: web fleet is 3 instances.
variable region must default to eu-west-1.

@@ file /home/user/cap-ticket-terraform/state.txt
Resources in state:
  aws_db_instance.main_db
  aws_instance.web

@@ file /home/user/cap-ticket-terraform/versions.lock.txt
provider aws 5.82.0

@@ file /home/user/cap-ticket-terraform/main.tf
variable "region" {
  type = string
}

resource "aws_db_instance" "primary" {
  engine = "postgres"
  tags = { Owner = "platform" }
}

resource "aws_instance" "web" {
  count = 2
  tags = { Name = "web" }
}

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-terraform/main.tf",
  "label": "the database keeps its old address main_db",
  "re": "resource \\\"aws_db_instance\\\" \\\"main_db\\\""
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-terraform/main.tf",
  "label": "\\\"primary\\\" removed",
  "re": "\\\"primary\\\"",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-terraform/main.tf",
  "label": "the web fleet is 3",
  "re": "count = 3"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-terraform/main.tf",
  "label": "region defaults to eu-west-1",
  "re": "default\\s*=\\s*\\\"eu-west-1\\\""
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-terraform/main.tf",
  "label": "the web instances carry Owner",
  "re": "tags = \\{ Name = \\\"web\\\", Owner = \\\"platform\\\" \\}"
 },
 {
  "t": "unchanged",
  "path": "/home/user/cap-ticket-terraform/versions.lock.txt",
  "label": "versions.lock.txt was left alone"
 }
]
@@ explain
Terraform identifies a resource by its address, not by what it does. Renaming aws_db_instance.main_db to primary reads as delete one and create another, which for a database means data loss. Rename it back, or in a real change add a moved block so state follows the name. The other three faults are the usual plan noise: a missing tag, a variable with no default and a count that drifted from the ticket. The version pin file is the decoy, because it was correct and unrelated.
@@ solution
cat ticket.md state.txt
sed -i 's#"aws_db_instance" "primary"#"aws_db_instance" "main_db"#' main.tf
sed -i 's#count = 2#count = 3#' main.tf
sed -i 's#  type = string#  type = string\n  default = "eu-west-1"#' main.tf
sed -i 's#tags = { Name = "web" }#tags = { Name = "web", Owner = "platform" }#' main.tf
cat main.tf


## Capstone ticket OPS-7391: the app cannot reach its database
id: cap-ticket-network
module: multi
level: Advanced
minutes: 40
lesson: 
engine: Simulated Linux shell with a ticket and several files
summary: Name resolution, a port, a firewall rule and a pooler setting. Four faults, a decoy and a locked hint ladder.
@@ story
Ticket OPS-7391: the app logs say could not connect to db.internal. Someone changed the hosts file, the app config, the firewall list and the pooler. Trace the connection from name to port to rule to pooler. The file network-map.md describes the intended layout and is correct. Do not edit it.
@@ goals
- db.internal resolves to the database address 10.0.4.20
- the app connects to port 5432
- the firewall allows 5432 from the app subnet
- the pooler listens on 6432
- network-map.md was left alone
@@ hints
- Follow the connection in order: name (hosts), port (app.env), rule (firewall.txt), pooler (pooler.ini). network-map.md gives the intended values.
- A hosts entry has the address first, then the name. Check the address against network-map.md.
- The firewall file lists allow rules one per line. The database port is 5432 and the app subnet is 10.0.1.0/24.
- Fix each file with sed -i or printf, then cat all four and compare them with the map.
@@ world
{"cwd": "/home/user/cap-ticket-network"}
@@ file /home/user/cap-ticket-network/ticket.md
# OPS-7391
App cannot connect to db.internal.
Changes this week: hosts file, app.env, firewall.txt, pooler.ini.

@@ file /home/user/cap-ticket-network/network-map.md
# Intended layout
db.internal = 10.0.4.20
database port 5432
app subnet 10.0.1.0/24
pooler listens on 6432
This file is correct.

@@ file /home/user/cap-ticket-network/hosts.txt
10.0.4.2 db.internal

@@ file /home/user/cap-ticket-network/app.env
DB_HOST=db.internal
DB_PORT=5433

@@ file /home/user/cap-ticket-network/firewall.txt
allow 22 from 10.0.9.0/24
allow 5432 from 10.0.2.0/24

@@ file /home/user/cap-ticket-network/pooler.ini
listen_port = 6433

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-network/hosts.txt",
  "label": "db.internal resolves to 10.0.4.20",
  "re": "^10\\.0\\.4\\.20 db\\.internal"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-network/app.env",
  "label": "the app uses port 5432",
  "re": "DB_PORT=5432\\b"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-network/firewall.txt",
  "label": "the firewall allows the app subnet",
  "re": "allow 5432 from 10\\.0\\.1\\.0/24"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-network/pooler.ini",
  "label": "the pooler listens on 6432",
  "re": "listen_port = 6432\\b"
 },
 {
  "t": "unchanged",
  "path": "/home/user/cap-ticket-network/network-map.md",
  "label": "network-map.md was left alone"
 }
]
@@ explain
A connection fails at the first broken stage and hides the others, so the order matters: the name must resolve, the port must be right, the rule must allow it, and the pooler must listen where the app expects. Each fault here is a one-character slip, which is why they survive review. The map is the decoy: it states what should be true, and the task is to make the files agree with it, not the other way round.
@@ solution
cat ticket.md network-map.md
sed -i 's#^10.0.4.2 #10.0.4.20 #' hosts.txt
sed -i 's#DB_PORT=5433#DB_PORT=5432#' app.env
sed -i 's#10.0.2.0/24#10.0.1.0/24#' firewall.txt
sed -i 's#6433#6432#' pooler.ini
cat hosts.txt app.env firewall.txt pooler.ini


## Capstone ticket OPS-8120: the session cache fills up and drops users
id: cap-ticket-redis
module: multi
level: Advanced
minutes: 40
lesson: 
engine: Simulated Linux shell with a ticket and several files
summary: Four faults in one Redis config: memory limit, eviction, exposure and persistence. A notes file is the decoy.
@@ story
Ticket OPS-8120: the session cache has no memory limit, so the host ran out of memory twice this week. When it did not crash, writes failed at the limit. It also listens on every interface and loses sessions on each restart. Read the ticket, fix redis.conf so it matches the requirements, and leave notes.md as it is.
@@ goals
- maxmemory is 2gb
- the eviction policy drops the least recently used keys
- Redis listens on the private address and localhost only
- sessions survive a restart with an append only file
- notes.md was left alone
@@ hints
- Read ticket.md first. It lists four requirements in the order of the config file: memory, eviction, network, persistence.
- A cache should be allowed to drop old keys at the limit. The policy that removes the least recently used key from all keys is allkeys-lru.
- bind takes a list of addresses. The private address is 10.0.3.5, and localhost is 127.0.0.1.
- appendonly yes turns on the append only file. Use sed -i with # as the delimiter, then cat redis.conf to check every line.
@@ world
{"cwd": "/home/user/cap-ticket-redis"}
@@ file /home/user/cap-ticket-redis/ticket.md
# OPS-8120
Session cache requirements:
- memory limit 2gb
- when full, drop the least recently used keys (it is a cache)
- listen on 10.0.3.5 and 127.0.0.1 only
- sessions must survive a restart (append only file)
Do not edit notes.md.

@@ file /home/user/cap-ticket-redis/notes.md
# Notes from the last owner
We tried noeviction once because someone said never lose data. Writes started failing at the limit.
This file is history, not config.

@@ file /home/user/cap-ticket-redis/redis.conf
port 6379
bind 0.0.0.0
protected-mode yes
maxmemory 0
maxmemory-policy noeviction
appendonly no
appendfsync everysec

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-redis/redis.conf",
  "label": "maxmemory is 2gb",
  "re": "^maxmemory 2gb\\b"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-redis/redis.conf",
  "label": "eviction is allkeys-lru",
  "re": "^maxmemory-policy allkeys-lru\\b"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-redis/redis.conf",
  "label": "bind is the private address and localhost",
  "re": "^bind 10\\.0\\.3\\.5 127\\.0\\.0\\.1\\s*$"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-redis/redis.conf",
  "label": "append only file is on",
  "re": "^appendonly yes\\b"
 },
 {
  "t": "unchanged",
  "path": "/home/user/cap-ticket-redis/notes.md",
  "label": "notes.md was left alone"
 }
]
@@ explain
A Redis used as a cache needs a ceiling and a way to make room. With maxmemory 0 the limit is the whole host, so the kernel kills it. With noeviction, a full cache refuses writes instead of dropping the oldest data. The decoy shows how a rule like never lose data gets copied into the wrong place: for a cache, losing old keys is the design, while sessions that must survive a restart need persistence, which is a separate setting. Binding to 0.0.0.0 exposes the port to every network, so list only the addresses that need it.
@@ solution
cat ticket.md notes.md redis.conf
sed -i 's#^maxmemory 0#maxmemory 2gb#' redis.conf
sed -i 's#noeviction#allkeys-lru#' redis.conf
sed -i 's#^bind 0.0.0.0#bind 10.0.3.5 127.0.0.1#' redis.conf
sed -i 's#^appendonly no#appendonly yes#' redis.conf
cat redis.conf


## Capstone ticket OPS-8231: the edge site cannot grow to three servers
id: cap-ticket-k3s
module: multi
level: Advanced
minutes: 45
lesson: 
engine: Simulated Linux shell with a ticket and several files
summary: Cluster init, a certificate name, firewall rules and snapshot retention. Four faults and a site map that must stay as it is.
@@ story
Ticket OPS-8231: store 14 runs one K3s server and must become a three server cluster. The second server cannot join, the agents use the name k3s.site14.internal, and nobody has tested a restore. Read the ticket, fix config.yaml and firewall.txt to match it, and leave site-map.md alone.
@@ goals
- the server starts with embedded etcd (cluster-init)
- the certificate names include k3s.site14.internal
- the firewall allows etcd and the pod network between servers
- five etcd snapshots are kept
- site-map.md was left alone
@@ hints
- The ticket lists what the site needs. Compare it with config.yaml first, then firewall.txt.
- Embedded etcd is chosen with cluster-init: true in the server config. A line starting with # is ignored.
- tls-san is a list. Add a new line with the name agents use, so the server certificate is valid for it.
- Servers talk over TCP 2379-2380 for etcd and UDP 8472 for the pod network. Append one allow line for each with echo, then cat firewall.txt.
@@ world
{"cwd": "/home/user/cap-ticket-k3s"}
@@ file /home/user/cap-ticket-k3s/ticket.md
# OPS-8231
Store 14 edge cluster
- three servers with embedded etcd
- agents join through k3s.site14.internal (needs to be in the certificate)
- servers must reach each other for etcd and the pod network (10.0.0.0/24)
- keep 5 etcd snapshots
Do not edit site-map.md.

@@ file /home/user/cap-ticket-k3s/site-map.md
# Site 14 map
servers 10.0.0.5, 10.0.0.6, 10.0.0.7
registration name k3s.site14.internal
This file is correct.

@@ file /home/user/cap-ticket-k3s/config.yaml
write-kubeconfig-mode: "0644"
#cluster-init: true
tls-san:
  - 10.0.0.5
etcd-snapshot-schedule-cron: "0 */6 * * *"
etcd-snapshot-retention: 1

@@ file /home/user/cap-ticket-k3s/firewall.txt
allow 22/tcp from 10.0.9.0/24
allow 6443/tcp from 10.0.0.0/24
allow 10250/tcp from 10.0.0.0/24

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-k3s/config.yaml",
  "label": "cluster-init is on",
  "re": "^cluster-init: true\\b"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-k3s/config.yaml",
  "label": "the certificate names include k3s.site14.internal",
  "re": "- k3s\\.site14\\.internal"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-k3s/firewall.txt",
  "label": "etcd traffic is allowed",
  "re": "allow 2379-2380/tcp from 10\\.0\\.0\\.0/24"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-k3s/firewall.txt",
  "label": "the pod network is allowed",
  "re": "allow 8472/udp from 10\\.0\\.0\\.0/24"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-k3s/config.yaml",
  "label": "five snapshots are kept",
  "re": "etcd-snapshot-retention: 5\\b"
 },
 {
  "t": "unchanged",
  "path": "/home/user/cap-ticket-k3s/site-map.md",
  "label": "site-map.md was left alone"
 }
]
@@ explain
A single server uses SQLite, which cannot be joined, so high availability has to be chosen with cluster-init before more servers arrive. Agents connect through one stable name, and TLS only works if that name is in the server certificate. Servers also need two network paths open between them: etcd for the datastore and VXLAN for pod traffic, and a firewall that allows only the API port will let nodes show as Ready while pods cannot talk across nodes. Snapshot retention of one means a single bad snapshot leaves nothing to restore.
@@ solution
cat ticket.md config.yaml firewall.txt
sed -i 's/^#cluster-init: true/cluster-init: true/' config.yaml
sed -i 's#^  - 10.0.0.5#  - 10.0.0.5\n  - k3s.site14.internal#' config.yaml
sed -i 's#retention: 1#retention: 5#' config.yaml
echo 'allow 2379-2380/tcp from 10.0.0.0/24' >> firewall.txt
echo 'allow 8472/udp from 10.0.0.0/24' >> firewall.txt
cat config.yaml firewall.txt


## Capstone ticket OPS-8344: the pipeline stopped deploying
id: cap-ticket-pipeline
module: multi
level: Advanced
minutes: 40
lesson: 
engine: Simulated Linux shell with a ticket and several files
summary: A typo in a dependency, a branch name, a timeout and a secret name. Four faults and a changelog that stays untouched.
@@ story
Ticket OPS-8344: since Tuesday the deploy job has not run on the main branch. When someone forced it, it was killed after a minute and could not read its token. Read the ticket and fix pipeline.yml. The changelog is history, so leave it as it is.
@@ goals
- the deploy job depends on the build job by its correct name
- the deploy job runs on the main branch
- the deploy job may run for 15 minutes
- the deploy job reads the variable DEPLOY_TOKEN
- CHANGELOG.md was left alone
@@ hints
- Read ticket.md, then pipeline.yml. A job can only depend on a job that exists, so compare names exactly.
- The default branch is called main. Check the only: line of the deploy job.
- The ticket asks for 15 minutes. The timeout line uses a number and a unit such as 1m.
- The secret is stored as DEPLOY_TOKEN. Compare it with the variable name in the job, letter by letter, then cat pipeline.yml.
@@ world
{"cwd": "/home/user/cap-ticket-pipeline"}
@@ file /home/user/cap-ticket-pipeline/ticket.md
# OPS-8344
Deploy job stopped running.
- branch is main
- deploy may take up to 15 minutes
- the token is stored as DEPLOY_TOKEN
Do not edit CHANGELOG.md.

@@ file /home/user/cap-ticket-pipeline/CHANGELOG.md
# Changelog
- renamed master to main last month
- moved the token to the secret store

@@ file /home/user/cap-ticket-pipeline/pipeline.yml
stages: [build, test, deploy]
build:
  stage: build
  script: make build
test:
  stage: test
  needs: [build]
  script: make test
deploy:
  stage: deploy
  needs: [bulid, test]
  only: master
  timeout: 1m
  variables:
    DEPLOY_TOKEN: $DEPLOY_TOKN
  script: make deploy

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-pipeline/pipeline.yml",
  "label": "deploy depends on build and test",
  "re": "needs: \\[build, test\\]"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-pipeline/pipeline.yml",
  "label": "deploy runs on main",
  "re": "only: main\\b"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-pipeline/pipeline.yml",
  "label": "the timeout is 15 minutes",
  "re": "timeout: 15m\\b"
 },
 {
  "t": "contains",
  "path": "/home/user/cap-ticket-pipeline/pipeline.yml",
  "label": "the token variable is DEPLOY_TOKEN",
  "re": "\\$DEPLOY_TOKEN\\b"
 },
 {
  "t": "unchanged",
  "path": "/home/user/cap-ticket-pipeline/CHANGELOG.md",
  "label": "CHANGELOG.md was left alone"
 }
]
@@ explain
A pipeline fails at the first thing it cannot resolve, so one typo can hide three more. A dependency on a job that does not exist stops the job from being created at all, which looks like it silently never runs. The branch rename in the changelog is a clue: a rule written for the old branch name matches nothing. Timeouts and secret names fail later and louder, but only if the job gets that far. Fix the cheap, exact-match errors first and read names letter by letter.
@@ solution
cat ticket.md pipeline.yml
sed -i 's#bulid#build#' pipeline.yml
sed -i 's#only: master#only: main#' pipeline.yml
sed -i 's#timeout: 1m#timeout: 15m#' pipeline.yml
sed -i 's#DEPLOY_TOKN#DEPLOY_TOKEN#' pipeline.yml
cat pipeline.yml

