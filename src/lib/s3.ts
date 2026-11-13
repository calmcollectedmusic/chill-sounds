import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

function credentials() {
  return {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || process.env.AWS_S3_ACCESS_KEY || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || process.env.AWS_S3_SECRET_KEY || "",
  }
}

export function s3Bucket() {
  return process.env.S3_BUCKET_NAME || process.env.AWS_S3_BUCKET || "chill-sounds-music-catalog"
}

export async function getPresignedFileUrl(fileKey: string, expiresInSeconds = 300) {
  const { accessKeyId, secretAccessKey } = credentials()
  if (!accessKeyId || !secretAccessKey) {
    throw new Error("Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY")
  }
  const region = "us-east-2"
  const client = new S3Client({
    region,
    endpoint: "https://s3.us-east-2.amazonaws.com",
    credentials: { accessKeyId, secretAccessKey },
  })
  const command = new GetObjectCommand({
    Bucket: s3Bucket(),
    Key: fileKey,
  })
  return getSignedUrl(client, command, { expiresIn: expiresInSeconds })
}
