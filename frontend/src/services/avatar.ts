// Signed URLs are short-lived bearer links. Only sign an object in the current account folder.
export const PHOTO_URL_SECONDS = 300;
export function ownAvatar(owner: string | undefined, path: unknown): path is string {
  if (!owner || typeof path !== 'string') return false;
  const [folder,file,...extra]=path.split('/');
  return owner===folder && extra.length===0 && /^[a-z0-9_-]+[.](?:jpe?g|png|webp)$/i.test(file??'');
}
