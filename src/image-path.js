// Keep the original extension so map.jpg and map.png never share an output.
// Paths here are relative to public/, before adding the deployment base.
export function protectedPath(file) {
  return file !== 'favicon.svg' && /[.](?:png|apng|jpe?g|webp|gif|avif|svg|tiff?)$/i.test(file)
    ? file + '.limg' : file;
}

export function imageResolver(enabled) {
  return enabled === true ? protectedPath : path => path;
}
