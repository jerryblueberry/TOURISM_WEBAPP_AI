# Monthly restore drill

1. Provision a throwaway Postgres and empty uploads folder.
2. `pg_restore -d $TEST_DATABASE_URL backups/db-LATEST.dump`
3. Extract `uploads-LATEST.tgz` into the restore uploads path.
4. Boot API with `DATABASE_URL` + `UPLOAD_DIR` pointing at restore targets.
5. Hit `/readyz`, login admin, open one trek page + one uploaded image.
6. Record pass/fail, time-to-restore (RTO), and data age (RPO) in the ops log.

Target: **RPO ≤ 24h**, **RTO ≤ 4h**.
