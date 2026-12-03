// Images live in the main process's userData folder and are served to the renderer over the amz-img:// scheme.
const IMAGE_ORIGIN = 'amz-img://local/'

export function imageUrl(path) {
  return path ? `${IMAGE_ORIGIN}${String(path).replace(/^\/+/, '')}` : ''
}
