import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import sharp from 'sharp';

const reference = /^graphic:([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/;
export function graphicId(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('graphic:')) return;
  const id = reference.exec(value)?.[1];
  if (!id) throw new BadRequestException('Invalid graphic reference.');
  return id;
}
let client: S3Client | undefined;
function storage(id: string) {
  graphicId('graphic:' + id);
  const {
    GRAPHICS_ENDPOINT: endpoint,
    GRAPHICS_BUCKET: Bucket,
    GRAPHICS_ACCESS_KEY: accessKeyId,
    GRAPHICS_SECRET_KEY: secretAccessKey,
  } = process.env;
  if (
    !endpoint ||
    !Bucket ||
    !accessKeyId ||
    !secretAccessKey ||
    (!endpoint.startsWith('https://') &&
      (process.env.NODE_ENV === 'production' ||
        !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(endpoint)))
  )
    throw new ServiceUnavailableException(
      'Private graphics storage is not configured.',
    );
  client ??= new S3Client({
    endpoint,
    region: process.env.GRAPHICS_REGION || 'us-east-1',
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
    maxAttempts: 2,
  });
  return {
    client,
    params: { Bucket, Key: 'assessment-graphics/' + id + '.webp' },
  };
}
export async function normalizeGraphic(buffer: Buffer, generated = false) {
  try {
    const image = sharp(buffer, {
      limitInputPixels: 25000000,
      failOn: 'error',
    });
    const metadata = await image.metadata();
    if (
      !(generated ? ['svg'] : ['jpeg', 'png', 'webp']).includes(
        metadata.format ?? '',
      ) ||
      (metadata.pages ?? 1) > 1
    )
      throw Error();
    const result = await image
      .rotate()
      .resize({
        width: 1000,
        height: 1000,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer({ resolveWithObject: true });
    if (result.data.length > 250000) throw Error();
    return result;
  } catch {
    throw new BadRequestException(
      'Use a still JPEG, PNG or WebP diagram under 25 megapixels. Crop large or complex images before uploading.',
    );
  }
}
export async function putGraphic(id: string, body: Buffer) {
  const { client, params } = storage(id);
  try {
    await client.send(
      new PutObjectCommand({
        ...params,
        Body: body,
        ContentType: 'image/webp',
      }),
    );
  } catch {
    throw new ServiceUnavailableException(
      'Could not save the diagram to private storage.',
    );
  }
}
export async function readGraphic(id: string) {
  const { client, params } = storage(id);
  try {
    const result = await client.send(new GetObjectCommand(params));
    if (!result.Body || !result.ContentLength || result.ContentLength > 250000)
      throw Error();
    return (
      'data:image/webp;base64,' +
      Buffer.from(await result.Body.transformToByteArray()).toString('base64')
    );
  } catch {
    throw new ServiceUnavailableException(
      'A question graphic could not be loaded. Please retry.',
    );
  }
}
type Visual = {
  stimulus?: { content: string };
  options: { imageUrl?: string }[];
};
export async function renderGraphics(items: Visual[], read = readGraphic) {
  const ids = new Set<string>();
  for (const item of items)
    for (const uri of [
      item.stimulus?.content,
      ...item.options.map((o) => o.imageUrl),
    ]) {
      const key = graphicId(uri);
      if (key) ids.add(key);
    }
  const values = new Map<string, string>();
  const queue = [...ids];
  while (queue.length)
    await Promise.all(
      queue
        .splice(0, 5)
        .map(async (key) => values.set('graphic:' + key, await read(key))),
    );
  for (const item of items) {
    if (item.stimulus)
      item.stimulus.content =
        values.get(item.stimulus.content) ?? item.stimulus.content;
    for (const option of item.options)
      if (option.imageUrl)
        option.imageUrl = values.get(option.imageUrl) ?? option.imageUrl;
  }
}
