export function downloadCouponPng(image: HTMLImageElement, day: number): void {
  if (!image.complete || !image.naturalWidth || !image.naturalHeight) {
    throw new Error('Coupon image is not loaded')
  }

  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not create coupon canvas')

  context.drawImage(image, 0, 0)
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = `kupon-${day}.png`
  link.click()
}
