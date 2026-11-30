import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
};

export function readR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

// One client per set of keys, so requests reuse its open connections instead
// of starting a new one each time.
const clients = new Map<string, S3Client>();

function client(config: R2Config): S3Client {
  const id = `${config.accountId}:${config.accessKeyId}`;
  let existing = clients.get(id);
  if (!existing) {
    existing = connect(config);
    clients.set(id, existing);
  }
  return existing;
}

function connect(config: R2Config): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // R2 does not accept the checksum headers newer SDK versions add by default.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

export async function listKeys(
  config: R2Config,
  prefix: string,
): Promise<string[]> {
  const s3 = client(config);
  const keys: string[] = [];
  let token: string | undefined;
  do {
    const page = await s3.send(
      new ListObjectsV2Command({
        Bucket: config.bucket,
        Prefix: prefix,
        ContinuationToken: token,
      }),
    );
    for (const item of page.Contents ?? []) {
      if (item.Key) keys.push(item.Key);
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return keys;
}

export async function putWebp(
  config: R2Config,
  key: string,
  body: Buffer,
): Promise<void> {
  await client(config).send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: body,
      ContentType: "image/webp",
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
}

// The stored bytes, or null when there is no such file.
export async function getBytes(
  config: R2Config,
  key: string,
): Promise<Uint8Array | null> {
  try {
    const found = await client(config).send(
      new GetObjectCommand({ Bucket: config.bucket, Key: key }),
    );
    return (await found.Body?.transformToByteArray()) ?? null;
  } catch (error) {
    if (error instanceof Error && error.name === "NoSuchKey") return null;
    throw error;
  }
}

export async function deleteKey(config: R2Config, key: string): Promise<void> {
  await client(config).send(
    new DeleteObjectCommand({ Bucket: config.bucket, Key: key }),
  );
}

// A record whose file name is its whole content, such as a work.
export async function putMarker(config: R2Config, key: string): Promise<void> {
  await client(config).send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: "",
      ContentType: "text/plain",
    }),
  );
}
