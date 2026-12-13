# Media fixtures (plan 9 decision 18)

Made once by T-353 on 2026-12-13 with ffmpeg's own test sources (no outside picture or sound; nobody else's work):

- `phim.webm`: 2 s, 320 × 180, VP8 video of ffmpeg's `gradients` source and an Opus 440 Hz tone.
  `ffmpeg -f lavfi -i "gradients=s=320x180:d=2:r=12:speed=0.05,format=yuv420p" -f lavfi -i "sine=f=440:d=2" -c:v libvpx -b:v 60k -c:a libopus -b:a 24k -shortest phim.webm`
- `nha-tho-1995.jpg`: 480 × 320 JPEG, one frame of the `gradients` source (sand to navy).
  `ffmpeg -f lavfi -i "gradients=s=480x320:c0=0xd9b38c:c1=0x2a4256:x0=0:y0=0:x1=480:y1=320,format=yuvj420p" -frames:v 1 -q:v 6 nha-tho-1995.jpg`

`scripts/fake-church.ts` copies them into the fake church's `Ảnh & Video/Lịch sử/` as `phim.webm` and `nhà thờ 1995.jpg`.
