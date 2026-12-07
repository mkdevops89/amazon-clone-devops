# TradeFlow Platform

TradeFlow is the planned remodel of this independent AWS DevOps portfolio project. The product is a fictional B2B order and fulfillment platform for customers and warehouse operators in North America, Europe, and Asia-Pacific. The existing sample storefront is the starting point.

The target is a public app that can be demonstrated in an interview, with authenticated access to the operational tools during a demo and a $50 monthly AWS planning limit.

## Remodel roadmap

| Phase | Scope | Completion check |
| --- | --- | --- |
| 1. Application and demo workflow | Rework the existing Next.js and Spring Boot app around buyers, warehouse operators, and regional inventory. Keep one repeatable order-to-fulfillment flow with demo data and Cognito sign-in. | A buyer can place an order and an operator can fulfill it using separate demo accounts. |
| 2. AWS infrastructure and deployment | Use Terraform to define a lean public environment and a temporary EKS lab. Reconcile existing deployment paths, retain Helm and Argo CD where they are used, and document DNS, TLS, and teardown. | The public app works over HTTPS and the EKS deployment can be brought up and removed from documented steps. |
| 3. CI/CD and security | Trace the GitHub Actions, Jenkins, and GitLab pipelines, then establish one release path. Keep alternate runners as runnable examples, reuse scan settings where practical, and connect scan evidence and artifact publishing to the demo. | A release can be traced from commit through scans and an artifact to a deployed version. |
| 4. Operations and interview readiness | Connect metrics, logs, alerts, and cost controls to the order workflow. Verify access to the tools from earlier phases and rehearse diagnosis and recovery. | A timed demo covers order placement, release evidence, logs and metrics, and recovery. Each retained tool has a tested way to open its UI or show its output. |

## Consolidation checklist

- [ ] Inventory the existing workflows, deployment targets, Helm values, Terraform environments, scheduled jobs, and tool dependencies before moving or deleting them.
- [ ] Identify which tools run with the public app, which start for an interview, and which run as standalone examples. Record the access method and the result to show for each tool. Store credentials separately.
- [ ] Choose a single release workflow after checking its triggers, image publishing, and GitOps handoff. Preserve runnable Jenkins and GitLab examples with documented triggers.
- [ ] Consolidate duplicated settings and phase notes after checking references. Keep useful decisions, validation evidence, and runbooks with the feature they support. Preserve the original phase history in Git.
- [ ] Verify the public workflow, pipeline, demo access, and teardown, then measure AWS spend against the monthly target.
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
