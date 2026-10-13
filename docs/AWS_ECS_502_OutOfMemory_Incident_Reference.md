# AWS ECS Backend 502 Error --- Incident Analysis and Recovery Guide

**Application:** Zubin Event Management\
**AWS Region:** Asia Pacific (Hong Kong), `ap-east-1`\
**ECS Cluster:** `zubin-eventmanagement-cluster`\
**ECS Service:** `zubin-eventmanagement-backend-service`\
**Backend target group:** `zubin-emb-tg`\
**Backend container port:** `3001`\
**Date observed:** 13 October 2026\
**Status:** Deployment succeeded after increasing task memory; verify
the event API and monitor memory to confirm lasting resolution.

------------------------------------------------------------------------

## 1. Summary in simple terms

The backend application was running inside an AWS ECS Fargate container.
The task definition had only **512 MiB (0.5 GiB) of memory** available
to the entire task.

When the backend used more memory than the task could provide, AWS
stopped the container. The task showed this error:

``` text
OutOfMemoryError: container killed due to memory usage
Exit code: 1
```

When the backend container was stopped or unavailable, the load balancer
could not always get a valid response from it. The event-list API then
showed **502 Bad Gateway**.

The event-list API may use more memory than login or user-list
requests---for example, if it retrieves many events or performs a large
database query---but this specific cause has **not yet been proven**.
The confirmed finding is that the container was killed because of memory
usage.

The task definition was updated from revision **53** to revision **54**.
The ECS service screen then showed **Deployment status: Success**, with
**1 desired task and 1 running task**.

That confirms the deployment succeeded. It does not, by itself, prove
that the event API is permanently fixed. Verify the event API, target
health, and memory usage.

## 2. What happened and what the evidence means

### Evidence observed

1.  **Event-list API:** Returned `502 Bad Gateway`; login and user-list
    APIs continued to work.
2.  **Target group `zubin-emb-tg`:** Showed 2 targets, with 1 healthy
    and 1 draining. A draining target is commonly being removed from
    service during a task replacement or deployment. This alone did not
    establish the root cause.
3.  **ECS stopped task:** The console displayed:
    -   `OutOfMemoryError: container killed due to memory usage`
    -   `Exit code: 1`
    -   Essential container exited.
4.  **Task definition revision 53:** Showed:
    -   Task CPU: `256 units (0.25 vCPU)`
    -   Task memory: `512 MiB (0.5 GiB)`
    -   Container CPU: `0`
    -   Container hard/soft memory limits: `- / -` (no separate
        container limit displayed).
5.  **After the change:** ECS service showed task definition revision
    `54`, deployment status `Success`, and `1 running` task.

### Why some APIs worked while the event API failed

Different API endpoints can consume different amounts of memory. Login
may process a small amount of data, while an event-list endpoint may
query more records or load related data. The memory shortage could
therefore become visible on one endpoint first.

This is a plausible explanation, not proof that the event query alone
caused the memory spike. Other requests, background jobs, or general
application memory growth could also contribute.

## 3. What the 502 error means

A `502 Bad Gateway` means a gateway or load balancer did not receive a
valid response from the backend for that request.

In this incident, the container out-of-memory error provides a likely
explanation: when the container was killed, the backend could not
process requests normally. The ALB may then have returned a 502.

A 502 does not automatically mean the database is down. Login and
user-list success also do not guarantee that every database query is
healthy.

## 4. Recovery steps taken

1.  Opened **ECS → Clusters → `zubin-eventmanagement-cluster` → Services
    → `zubin-eventmanagement-backend-service` → Tasks**.
2.  Selected a stopped backend task and inspected the container error.
3.  Found `OutOfMemoryError: container killed due to memory usage`.
4.  Opened **ECS → Task definitions →
    `zubin-eventmanagement-backend-task` → revision 53**.
5.  Confirmed task memory was `512 MiB`.
6.  Created a new task definition revision, **revision 54**, increasing
    task memory.
7.  Updated the ECS service to use revision 54.
8.  Confirmed the ECS console reported **Deployment status: Success**
    and **1 running task**.

**Important:** The final screenshot confirms revision 54 was deployed
successfully, but does not show the new task-memory value. Record the
exact memory value from revision 54 in this document after verifying it
in the console.

## 5. Checklist if the same issue happens again

### A. Check the ECS task error first

1.  Open AWS Console and select region `ap-east-1` (Hong Kong).
2.  Go to **ECS → Clusters → `zubin-eventmanagement-cluster`**.
3.  Open service `zubin-eventmanagement-backend-service`.
4.  Select **Tasks**.
5.  Open a stopped task and inspect its stopped reason and container
    status.

Look for messages such as: -
`OutOfMemoryError: container killed due to memory usage` -
`Essential container in task exited` - Exit code and container logs
around the failure time.

If the task is stopped, inspect the **Events** tab and recent deployment
history too.

### B. Check the task definition resources

1.  Go to **ECS → Task definitions →
    `zubin-eventmanagement-backend-task`**.
2.  Open the revision currently used by the service.
3.  Check **Task CPU** and **Task memory**.
4.  Check container memory settings separately.
5.  Compare the current values with the last known working revision.

Do not assume the revision number or memory value will always be the
same as this incident.

### C. Check target group health

1.  Go to **EC2 → Target Groups → `zubin-emb-tg`**.
2.  Open **Targets**.
3.  Check how many targets are Healthy, Unhealthy, Initial, or Draining.
4.  If a target is unhealthy, inspect its health-check details and
    compare its IP with the ECS task's private IP.

A draining target can be normal during deployment; do not manually
deregister targets just because they are draining.

### D. Check application logs and memory metrics

1.  Open the ECS service **Logs** tab or the associated CloudWatch log
    group.
2.  Inspect logs immediately before the container stopped.
3.  Search for memory errors, event-controller exceptions, MongoDB
    timeouts, and large query/aggregation failures.
4.  In ECS **Health and metrics** and/or CloudWatch, inspect task memory
    utilization around the failure.
5.  Check whether the task is repeatedly restarting.

### E. Check the event endpoint specifically

-   Reproduce the failing event-list request and note its timestamp.
-   Inspect the backend logs at that exact time.
-   Check whether the event query retrieves an unbounded number of
    records, performs a large aggregation, populates large related
    documents, or lacks pagination.
-   Compare event-list behavior with login and user-list requests.

Do not assume MongoDB is unavailable solely because the event API
returns 502.

## 6. What to verify after recovery

Use this checklist after any memory change or redeployment:

-   [ ] ECS service is Active.
-   [ ] The task definition revision shown on the service is the
    intended revision.
-   [ ] At least one backend task remains Running without repeated
    restarts.
-   [ ] The backend target in `zubin-emb-tg` is Healthy.
-   [ ] The event-list API returns successfully.
-   [ ] Login and user-list APIs still work.
-   [ ] Task memory remains stable during repeated event-list requests.
-   [ ] CloudWatch logs show no new out-of-memory error.

If the task is still running out of memory, investigate application
memory use and query behavior before repeatedly increasing task memory.
Choose a supported Fargate CPU/memory combination and consider the cost
impact before making a larger change.

## 7. Relevant endpoints and resources

-   **ECS cluster:** `zubin-eventmanagement-cluster`
-   **ECS backend service:** `zubin-eventmanagement-backend-service`
-   **Task definition family:** `zubin-eventmanagement-backend-task`
-   **Backend target group:** `zubin-emb-tg`
-   **Backend port:** `3001`
-   **API health endpoint documented for the deployment:**
    `GET /api/health`
-   **Database health endpoint documented for the deployment:**
    `GET /api/health/db`

Use the production health endpoints only if they are deployed and
accessible. Do not paste database URIs, passwords, JWT secrets, or other
credentials into incident notes or client messages.

## 8. Simple client update

> We identified a resource issue affecting the backend service. The
> service was running with insufficient memory for its workload, which
> caused the backend container to stop unexpectedly and led to errors
> when loading the event list.
>
> We increased the available memory and deployed an updated
> configuration. AWS now reports that the deployment completed
> successfully and the backend task is running.
>
> We are verifying the event-list functionality and monitoring the
> service to ensure it remains stable.

Use the wording "the event list is working again" only after you have
personally tested the event-list API or application and confirmed it
succeeds.

## 9. Technical conclusion

**Confirmed:** ECS reported that the backend container was killed
because of memory usage. Task definition revision 53 had 512 MiB of task
memory. Revision 54 was deployed successfully and the service showed one
running task.

**Likely relationship:** Container termination made the backend
temporarily unavailable, which is consistent with the event-list API
returning 502.

**Still to verify:** The exact memory setting in revision 54, successful
event-list API responses after deployment, stable memory utilization,
and the underlying reason for the memory spike.

**Recommended follow-up:** Monitor memory during event-list requests and
review the event endpoint's MongoDB query/pagination and application
memory behavior to reduce the chance of recurrence.
