/** A square of 256 pixels. It also removes the place and date hidden in photos. */
export async function shrink(file: File): Promise<Blob | null> {
  const image = await createImageBitmap(file);
  const size = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  canvas.getContext("2d")!.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 256, 256);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
}
