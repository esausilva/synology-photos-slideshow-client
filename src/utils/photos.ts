import { API_DELETE_PHOTOS } from '~/constants/routes';
import { httpPostJson } from './http';

export function extractPhotoFileName(url: string): string {
  const { pathname } = new URL(url);
  const fileName = pathname.slice(pathname.lastIndexOf('/') + 1);
  if (!fileName) throw new Error('Photo URL is missing a filename.');
  return decodeURIComponent(fileName);
}

export function extractPhotoPath(url: string, apiBaseUrl: string): string {
  const photoUrl = new URL(url);
  const assetRoot = new URL(`${apiBaseUrl}/slideshow/`);
  if (
    photoUrl.origin !== assetRoot.origin ||
    !photoUrl.pathname.startsWith(assetRoot.pathname) ||
    photoUrl.pathname === assetRoot.pathname
  ) {
    throw new Error('Photo URL is outside the slideshow folder.');
  }
  return decodeURIComponent(photoUrl.pathname.slice(assetRoot.pathname.length));
}

export async function deletePhotos(
  apiBaseUrl: string,
  photoPaths: string[],
  signalRConnectionId?: string | null,
): Promise<Set<string>> {
  const response = await httpPostJson(`${apiBaseUrl}${API_DELETE_PHOTOS}`, {
    photoPaths,
    signalRConnectionId,
  });

  if (!response.ok) {
    throw new Error(`API Error (${response.status}): ${response.statusText}`);
  }

  const { unmatchedPhotos } = (await response.json()) as {
    unmatchedPhotos: string[];
  };
  if (!Array.isArray(unmatchedPhotos)) {
    throw new Error('Invalid photo deletion response.');
  }

  return new Set(unmatchedPhotos);
}
