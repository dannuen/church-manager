// Test helper (plan-8 decision 12): puts an EXIF APP1 segment with one Orientation tag into a JPEG, as a phone does when
// it stores a photo sideways. No package, no binary fixture.
export function withOrientation(jpeg: Buffer, orientation: number): Buffer {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('not a JPEG')
  // TIFF, little endian, one IFD with one entry: tag 0x0112 (Orientation), type SHORT, count 1, the value; no next IFD.
  const tiff = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0, 0, 0, 0x01, 0x00, 0x12, 0x01, 0x03, 0x00, 0x01, 0, 0, 0, orientation, 0, 0, 0, 0, 0, 0, 0])
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff])
  const len = payload.length + 2
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1, len >> 8, len & 0xff]), payload, jpeg.subarray(2)])
}

// Plan 9 decision 18: an EXIF APP1 segment with a date taken (DateTimeOriginal, 'YYYY:MM:DD HH:mm:ss'), as a camera writes it.
// TIFF little endian: IFD0 with one entry pointing to the Exif IFD, which has one entry, the 20-byte date text.
export function withDateTaken(jpeg: Buffer, date: string): Buffer {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('not a JPEG')
  if (!/^\d{4}:\d\d:\d\d \d\d:\d\d:\d\d$/.test(date)) throw new Error('bad date')
  const tiff = Buffer.alloc(64)
  tiff.write('II', 0, 'latin1'); tiff.writeUInt16LE(0x2a, 2); tiff.writeUInt32LE(8, 4)
  tiff.writeUInt16LE(1, 8); tiff.writeUInt16LE(0x8769, 10); tiff.writeUInt16LE(4, 12); tiff.writeUInt32LE(1, 14); tiff.writeUInt32LE(26, 18)
  tiff.writeUInt16LE(1, 26); tiff.writeUInt16LE(0x9003, 28); tiff.writeUInt16LE(2, 30); tiff.writeUInt32LE(20, 32); tiff.writeUInt32LE(44, 36)
  tiff.write(date, 44, 'latin1') // the rest is already 0: the closing NUL and the next-IFD links
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff])
  const len = payload.length + 2
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1, len >> 8, len & 0xff]), payload, jpeg.subarray(2)])
}
