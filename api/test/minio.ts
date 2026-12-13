import { CreateBucketCommand, PutBucketPolicyCommand, S3Client } from '@aws-sdk/client-s3';
import { MinioContainer } from '@testcontainers/minio';
import { inject } from 'vitest';

export const minioImage = 'alpine/minio:RELEASE.2025-10-15T17-29-55Z';
export const testBucket = 'nortly-test';
export const minioAccessKey = 'nortly-test-key';
export const minioSecretKey = 'nortly-test-secret';

export interface StartedMinio {
  endpoint: string;
  stop: () => Promise<void>;
}

export function s3Client(endpoint: string): S3Client {
  return new S3Client({
    endpoint,
    region: 'us-east-1',
    forcePathStyle: true,
    credentials: { accessKeyId: minioAccessKey, secretAccessKey: minioSecretKey },
  });
}

const avatarsReadPolicy = JSON.stringify({
  Version: '2012-10-17',
  Statement: [
    {
      Effect: 'Allow',
      Principal: { AWS: ['*'] },
      Action: ['s3:GetObject'],
      Resource: [`arn:aws:s3:::${testBucket}/avatars/*`],
    },
  ],
});

async function prepareBucket(endpoint: string): Promise<void> {
  const client = s3Client(endpoint);
  try {
    await client.send(new CreateBucketCommand({ Bucket: testBucket }));
    await client.send(
      new PutBucketPolicyCommand({ Bucket: testBucket, Policy: avatarsReadPolicy }),
    );
  } finally {
    client.destroy();
  }
}

export async function startMinio(): Promise<StartedMinio> {
  const container = await new MinioContainer(minioImage)
    .withUsername(minioAccessKey)
    .withPassword(minioSecretKey)
    .withUser('root')
    .start();
  const endpoint = container.getConnectionUrl();
  try {
    await prepareBucket(endpoint);
  } catch (error) {
    await container.stop();
    throw error;
  }
  return {
    endpoint,
    stop: async () => {
      await container.stop();
    },
  };
}

export function minioEnv(): Record<string, string> {
  const endpoint = inject('TEST_S3_ENDPOINT');
  return {
    S3_ENDPOINT: endpoint,
    S3_BUCKET: testBucket,
    S3_ACCESS_KEY_ID: minioAccessKey,
    S3_SECRET_ACCESS_KEY: minioSecretKey,
    STORAGE_PUBLIC_URL: `${endpoint}/${testBucket}`,
  };
}
