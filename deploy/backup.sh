#!/usr/bin/env bash
# Daily logical dump plus an EBS snapshot. Keeps the 7 newest snapshots.
set -euo pipefail
cd /opt/nortly
REGION=$(cat /opt/nortly/region)
export AWS_DEFAULT_REGION="$REGION"
BUCKET=$(aws ssm get-parameter --region "$REGION" --name /nortly-vestibular/config/backup-bucket --query Parameter.Value --output text)
STAMP=$(date -u +%Y%m%dT%H%M%SZ)

docker compose exec -T postgres pg_dump -U nortly --no-owner --no-acl nortly \
  | gzip \
  | aws s3 cp - "s3://${BUCKET}/postgres/cron-${STAMP}.sql.gz"
echo "dump s3://${BUCKET}/postgres/cron-${STAMP}.sql.gz"

TOKEN=$(curl -fsS -X PUT 'http://169.254.169.254/latest/api/token' -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')
INSTANCE_ID=$(curl -fsS -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/instance-id)
VOLUME_ID=$(aws ec2 describe-volumes --region "$REGION" \
  --filters "Name=attachment.instance-id,Values=${INSTANCE_ID}" \
  --query 'Volumes[0].VolumeId' --output text)
SNAP=$(aws ec2 create-snapshot --region "$REGION" --volume-id "$VOLUME_ID" \
  --description "nortly-vestibular ${STAMP}" \
  --tag-specifications 'ResourceType=snapshot,Tags=[{Key=Project,Value=nortly-vestibular},{Key=Name,Value=nortly-vestibular}]' \
  --query SnapshotId --output text)
echo "snapshot ${SNAP}"

OLD=$(aws ec2 describe-snapshots --region "$REGION" --owner-ids self \
  --filters Name=tag:Project,Values=nortly-vestibular \
  --query 'reverse(sort_by(Snapshots, &StartTime))[7:].SnapshotId' --output text)
for id in $OLD; do
  if [ -n "$id" ] && [ "$id" != 'None' ]; then
    aws ec2 delete-snapshot --region "$REGION" --snapshot-id "$id"
    echo "deleted snapshot ${id}"
  fi
done
