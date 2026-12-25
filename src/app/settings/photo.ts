const SIZE = 160;

// Cuts the middle of a picture into a small square: the whole photo would take
// most of the space the browser gives.
export async function photoFrom(file: File): Promise<string> {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas');
  // JPEG has no transparency, and it would turn black.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(
    picture,
    (picture.width - side) / 2,
    (picture.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  picture.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
