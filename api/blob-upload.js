import { handleUpload } from '@vercel/blob/client';

const MAX_QUERY_BYTES = 50 * 1024 * 1024;
const QUERY_PREFIX = 'query/';
const IMAGE_TYPES = ['image/jpeg', 'image/png'];

function validQueryPath(pathname) {
  return typeof pathname === 'string'
    && pathname.startsWith(QUERY_PREFIX)
    && pathname.split('/').length === 2
    && !pathname.includes('..')
    && /\.(jpe?g|png)$/i.test(pathname);
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const jsonResponse = await handleUpload({
      body: request.body,
      request,
      token: process.env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname) => {
        if (!validQueryPath(pathname)) {
          throw new Error('Invalid query pathname');
        }
        return {
          allowedContentTypes: IMAGE_TYPES,
          maximumSizeInBytes: MAX_QUERY_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 15 * 60 * 1000,
          cacheControlMaxAge: 60,
        };
      },
    });
    return response.status(200).json(jsonResponse);
  } catch (error) {
    return response.status(400).json({
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
