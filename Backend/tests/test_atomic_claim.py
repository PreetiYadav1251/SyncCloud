from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from services.transfer_queue import (
    claim_next_job,
    inspect_pending_jobs,
    renew_job_lease,
    get_claimed_items,
)


TEST_JOB_ID = "03298577-2b5c-4b45-ae4c-e26c3c46c08a"

barrier = Barrier(2)


def attempt_claim(worker_id):

    barrier.wait(timeout=30)

    job = claim_next_job(worker_id)

    return worker_id, job


def main():

    print("=" * 60)
    print("SYNCCLOUD ATOMIC CLAIM TEST")
    print("=" * 60)

    pending_jobs = inspect_pending_jobs()

    print("Pending jobs:", len(pending_jobs))

    # Only test the known development job.

    if len(pending_jobs) != 1:
        raise RuntimeError(
            "Expected exactly one pending job."
        )

    if str(pending_jobs[0]["id"]) != TEST_JOB_ID:
        raise RuntimeError(
            "Unexpected job ID. Test stopped."
        )

    # Two workers attempt to claim simultaneously.

    with ThreadPoolExecutor(max_workers=2) as executor:

        future_a = executor.submit(
            attempt_claim,
            "atomic-test-worker-a"
        )

        future_b = executor.submit(
            attempt_claim,
            "atomic-test-worker-b"
        )

        results = [
            future_a.result(),
            future_b.result()
        ]

    successful_claims = []

    for worker_id, job in results:

        if job:

            print(
                f"{worker_id}: CLAIMED {job['id']}"
            )

            successful_claims.append(
                (worker_id, job)
            )

        else:

            print(
                f"{worker_id}: NO JOB AVAILABLE"
            )

    if len(successful_claims) != 1:
        raise RuntimeError(
            "Atomic claim test failed."
        )

    winner, job = successful_claims[0]

    if str(job["id"]) != TEST_JOB_ID:
        raise RuntimeError(
            "Unexpected claimed job."
        )

    print("-" * 60)
    print("Successful claims:", len(successful_claims))
    print("Winning worker:", winner)
    print("Job status:", job["status"])

    # Test heartbeat and lease renewal.

    renewed = renew_job_lease(
        job["id"],
        winner
    )

    print("Lease renewed:", renewed)

    if not renewed:
        raise RuntimeError(
            "Lease renewal failed."
        )

    # Check that the other worker cannot renew the lease.

    loser = (
        "atomic-test-worker-b"
        if winner == "atomic-test-worker-a"
        else "atomic-test-worker-a"
    )

    unauthorized_renewal = renew_job_lease(
        job["id"],
        loser
    )

    print(
        "Other worker lease renewal:",
        unauthorized_renewal
    )

    if unauthorized_renewal:
        raise RuntimeError(
            "Worker ownership validation failed."
        )

    # Test item retrieval.

    items = get_claimed_items(
        job["id"],
        winner
    )

    print("Claimed items:", len(items))

    if len(items) != 1:
        raise RuntimeError(
            "Unexpected number of claimed items."
        )

    for item in items:

        print(
            item["file_name"],
            "|",
            item["file_size"],
            "bytes |",
            item["status"]
        )

    other_items = get_claimed_items(
        job["id"],
        loser
    )

    print(
        "Other worker accessible items:",
        len(other_items)
    )

    if other_items:
        raise RuntimeError(
            "Item ownership validation failed."
        )

    print("=" * 60)
    print("ATOMIC CLAIM TEST PASSED")
    print("No cloud files uploaded or deleted.")
    print("Test job requires reset to pending.")
    print("=" * 60)


if __name__ == "__main__":
    main()