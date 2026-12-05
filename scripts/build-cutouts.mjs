import sharp from 'sharp';

// The generated alpha masks supply segmentation only. All visible RGB comes
// from the original photographs; no generated face or certificate is used.
for (const name of ['portrait', 'curtain']) {
  const original = `public/${name}.webp`;
  const segmentation = `assets/cutout-masks/${name}-alpha.png`;
  const { width, height } = await sharp(original).metadata();
  const { width: maskWidth, height: maskHeight } = await sharp(segmentation).metadata();
  if (width !== maskWidth || height !== maskHeight) throw new Error(`${name}: mask size mismatch`);

  const { data: alpha, info: alphaInfo } = await sharp(segmentation)
    .extractChannel(0)
    .linear(1.12, -18)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { data: rgb, info: rgbInfo } = await sharp(original).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (alphaInfo.channels !== 1 || alpha.length !== width * height) throw new Error(`${name}: alpha channel mismatch`);
  if (rgbInfo.channels !== 3 || rgb.length !== width * height * 3) throw new Error(`${name}: RGB channel mismatch`);
  const rgba = Buffer.alloc(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel++) {
    rgba[pixel * 4] = rgb[pixel * 3];
    rgba[pixel * 4 + 1] = rgb[pixel * 3 + 1];
    rgba[pixel * 4 + 2] = rgb[pixel * 3 + 2];
    rgba[pixel * 4 + 3] = alpha[pixel];
  }
  const output = `public/${name}-cutout-v2.webp`;
  await sharp(rgba, { raw: { width, height, channels: 4 } })
    .webp({ quality: 94, alphaQuality: 100, effort: 6 })
    .toFile(output);

  const decodedAlpha = await sharp(output).extractChannel('alpha').raw().toBuffer();
  const at = (x, y) => decodedAlpha[y * width + x];
  if (at(512, 300) < 245 || at(500, 1000) < 245 || at(512, 40) > 8 || at(100, 400) > 8) {
    throw new Error(`${name}: cutout transparency check failed`);
  }

  console.log(`${name}: preserved original RGB and applied transparent mask (${width}x${height})`);
}
