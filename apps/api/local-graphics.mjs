// Local development only. Read the same private storage settings as Docker Compose.
import { readFile } from 'node:fs/promises';
import {
  S3Client,
  HeadBucketCommand,
  CreateBucketCommand,
} from '@aws-sdk/client-s3';
import { checkTarget } from './prisma/development-assessment.mjs';
checkTarget(process.env.DATABASE_URL, process.env.NODE_ENV);
const compose = await readFile(
  new URL('../../docker/docker-compose.dev.yml', import.meta.url),
  'utf8',
);
const accessKeyId = compose.match(/^\s+MINIO_ROOT_USER: (\S+)\s*$/m)?.[1];
const secretAccessKey = compose.match(
  /^\s+MINIO_ROOT_PASSWORD: (\S+)\s*$/m,
)?.[1];
if (!accessKeyId || !secretAccessKey)
  throw Error('Check the development MinIO configuration.');
const endpoint = 'http://127.0.0.1:9000';
const Bucket = 'iqmeridian-assessment-graphics';
const store = new S3Client({
  region: 'us-east-1',
  endpoint,
  forcePathStyle: true,
  credentials: { accessKeyId, secretAccessKey },
});
try {
  await store.send(new HeadBucketCommand({ Bucket }));
} catch (error) {
  if (error.$metadata?.httpStatusCode !== 404) throw error;
  await store.send(new CreateBucketCommand({ Bucket }));
} finally {
  store.destroy();
}
if (process.argv.includes('--check'))
  console.log('Local graphics storage is available.');
else {
  Object.assign(process.env, {
    GRAPHICS_ENDPOINT: endpoint,
    GRAPHICS_BUCKET: Bucket,
    GRAPHICS_REGION: 'us-east-1',
    GRAPHICS_ACCESS_KEY: accessKeyId,
    GRAPHICS_SECRET_KEY: secretAccessKey,
  });
  if (process.argv.includes('--console-mail'))
    process.env.EMAIL_DELIVERY_MODE = 'console';
  await import('./dist/main.js');
}
