# TradeFlow Platform

TradeFlow is the planned remodel of this independent AWS DevOps portfolio project. The product is a fictional B2B order and fulfillment platform for customers and warehouse operators in North America, Europe, and Asia-Pacific. The existing sample storefront is the starting point.

The target is a public application with authenticated access to operational tools and a $50 monthly AWS planning limit.

## Remodel roadmap

| Phase | Scope | Completion check |
| --- | --- | --- |
| 1. Application | Rework the existing Next.js and Spring Boot app around buyers, warehouse operators, and regional inventory. Build a responsive catalog, an order status view, and a fulfillment queue using synthetic data and Cognito sign-in. | A buyer can place an order and a warehouse operator can fulfill it using separate accounts. |
| 2. AWS infrastructure and deployment | Use Terraform to define a lean public environment and a temporary EKS lab. Reconcile existing deployment paths, retain Helm and Argo CD where they are used, and document DNS, TLS, and teardown. | The public app works over HTTPS and the EKS deployment can be brought up and removed from documented steps. |
| 3. CI/CD and security | Trace the GitHub Actions, Jenkins, and GitLab pipelines, then establish one release path. Keep alternate runners as runnable examples, reuse scan settings where practical, and publish scan evidence and release artifacts. | A release can be traced from commit through scans and an artifact to a deployed version. |
| 4. Operations and recovery | Connect metrics, logs, alerts, and cost controls to the order workflow. Verify access to operational tools and exercise diagnosis and recovery. | An order can be traced through logs and metrics, and a controlled recovery can be verified. Each retained tool has a tested access method or recorded output. |

### Release pipeline audit

This audit covers committed configuration on `tradeflow-remodel` and the
application chart on `origin/gitops-dev`. Pipeline execution, service access,
and live cluster state still need validation.

| Component | Build, scan, publish, and deploy behavior |
| --- | --- |
| GitHub Actions | `ci.yaml` builds and tests the app and runs Snyk, Trivy, and ZAP. Its push and PR triggers target `main`. `devsecops-ci.yaml` runs TruffleHog, SonarCloud, and repository-mode Trivy on historical branches or by manual dispatch. `deploy-app.yaml` calls `deploy_k8s.sh`, which pushes frontend and backend `latest` images to ECR, applies Kubernetes manifests, and restarts both workloads. The workflow defines a post-deploy ZAP scan. |
| Jenkins | Builds the Maven artifact and Docker images, runs security scans including SonarQube and Trivy, generates SBOMs with Syft, and signs images with Cosign. It pushes images to ECR and the frontend image to Docker Hub, uploads reports to S3, and pushes Helm values to `gitops-dev`. Nexus publishing is planned for the Jenkins lab. |
| GitLab CI | Builds both apps, runs Checkov, Gitleaks, SonarQube, dependency checks, Trivy, and ZAP, and publishes reports and a backend JAR to S3. It also pushes `latest` images to ECR and uses `kubectl` for direct deployment. Several scan jobs report findings without blocking the pipeline. |
| Argo CD | The `amazon-app` application watches `ops/helm/amazon-app` on `gitops-dev` and reconciles the `devsecops` namespace with automated sync, pruning, and self-healing. |

All three CI systems can publish the application’s `latest` images to ECR.
GitHub Actions and GitLab also attempt direct deployment. The direct app
manifests were removed in `f71c20b` after Helm superseded them, but both
deployment paths still reference those files. The GitHub Actions script can
publish images before reaching the missing manifests.

**Proposed EKS lab release path.** GitHub Actions builds, tests, and scans the
images, publishes approved images to ECR, and records their digests in the
GitOps branch. Argo CD owns deployment. Jenkins demonstrates publishing a Maven
artifact to Nexus. GitLab CI runs independent checks and publishes reports.
S3 stores release evidence. Public hosting is evaluated in AWS and Deployment.

**Before the repository rename.** Check the Jenkins clone URL and job
configuration, the Argo CD source URL and repository access, and the Terraform
drift detection build’s GitHub source. Verify GitHub Actions and AWS OIDC,
GitLab mirroring, and scanner integrations. Review ECR and Docker Hub image
names, the EKS cluster name, and SonarQube project keys as separate dependencies.

**First implementation change.** Add `tradeflow-remodel` to the pull request
base branches in `.github/workflows/ci.yaml` so PRs targeting the remodel
branch run the existing validation workflow. Verify the workflow and its scan
results on a test PR before changing publishing or deployment.

## Consolidation checklist

- [ ] Inventory the existing workflows, deployment targets, Helm values, Terraform environments, scheduled jobs, and tool dependencies before moving or deleting them.
- [ ] Identify which tools run with the public app, which start on demand, and which run as standalone examples. Record the access method and the result to show for each tool. Store credentials separately.
- [ ] Choose a single release workflow after checking its triggers, image publishing, and GitOps handoff. Preserve runnable Jenkins and GitLab examples with documented triggers.
- [ ] Consolidate duplicated settings and phase notes after checking references. Keep useful decisions, validation evidence, and runbooks with the feature they support. Preserve the original phase history in Git.
- [ ] Verify the public workflow, pipeline, operational tool access, and teardown, then measure AWS spend against the monthly target.
- [ ] Rename the repository after checking workflow references, GitOps source URLs, registry paths, and provider integrations.

## Existing lab implementations

| Area | Implementation explored |
| --- | --- |
| AWS infrastructure | EC2, networking, Terraform, Terragrunt, and Amazon EKS |
| Application delivery | Docker builds and CI examples using GitHub Actions, Jenkins, and GitLab CI |
| Kubernetes and GitOps | Helm and Argo CD deployment patterns |
| Operations | Cloud monitoring, observability with Prometheus/Grafana and ELK, and AWS cost controls |
| Security | Pipeline scanning, Kubernetes policy examples, and Linux hardening |

## Where to start

- [Jenkinsfile](Jenkinsfile) — pipeline configuration and an example of adding security checks to delivery.
- [Ansible hardening playbook](ops/ansible/playbooks/stig-baseline.yaml) — selected Linux host hardening settings.

## Security control demonstrations from Phase 20

Phase 20 adds examples of Kyverno admission policies, infrastructure configuration scanning with Trivy, and Ansible host hardening. These examples are informed by selected DISA STIG and NIST practices. They are **not** evidence of a formal assessment, certification, or production-wide enforcement. Treat configuration in the repository as a lab implementation unless a corresponding validation result is available.

Disaster recovery is a planned follow-on phase.

Companion project: [baba-app](https://github.com/mkdevops89/baba-app), an in-progress AWS security and operations project.
