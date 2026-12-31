import fs from "fs";
import path from "path";
import zlib from "zlib";
import {
  publicUploadsDir as publicDir,
  secureUploadsDir as secureDir,
} from "../services/storageService.js";

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (buffer) => {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    c = crcTable[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const makeChunk = (type, data) => {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
};

const generateGraphicPng = (width, height, palette) => {
  const { bg, accent, panel, stripe } = palette;
  const rowLength = width * 4 + 1;
  const raw = Buffer.alloc(rowLength * height);

  for (let y = 0; y < height; y++) {
    const rowStart = y * rowLength;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 4;
      let color = bg;

      const inHeader = y < Math.floor(height * 0.24);
      const inCard =
        x > width * 0.08 &&
        x < width * 0.92 &&
        y > height * 0.3 &&
        y < height * 0.88;
      const inAvatarBox =
        x > width * 0.12 &&
        x < width * 0.32 &&
        y > height * 0.38 &&
        y < height * 0.78;
      const inBar1 =
        x > width * 0.38 &&
        x < width * 0.84 &&
        y > height * 0.42 &&
        y < height * 0.49;
      const inBar2 =
        x > width * 0.38 &&
        x < width * 0.72 &&
        y > height * 0.56 &&
        y < height * 0.62;
      const inBar3 =
        x > width * 0.38 &&
        x < width * 0.62 &&
        y > height * 0.69 &&
        y < height * 0.74;

      if (inHeader) color = accent;
      else if (inAvatarBox) color = stripe;
      else if (inBar1 || inBar2 || inBar3) color = accent;
      else if (inCard) color = panel;

      raw[idx] = color[0];
      raw[idx + 1] = color[1];
      raw[idx + 2] = color[2];
      raw[idx + 3] = 255;
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
};

export const ensureDemoAssets = () => {
  fs.mkdirSync(publicDir, { recursive: true });
  fs.mkdirSync(secureDir, { recursive: true });

  const secureSpecs = [
    {
      name: "demo-id-front.png",
      palette: {
        bg: [238, 243, 248],
        accent: [15, 41, 66],
        panel: [255, 255, 255],
        stripe: [13, 110, 253],
      },
    },
    {
      name: "demo-id-back.png",
      palette: {
        bg: [238, 243, 248],
        accent: [30, 58, 95],
        panel: [255, 255, 255],
        stripe: [15, 118, 110],
      },
    },
    {
      name: "demo-id-selfie.png",
      palette: {
        bg: [241, 245, 249],
        accent: [15, 118, 110],
        panel: [255, 255, 255],
        stripe: [13, 110, 253],
      },
    },
  ];

  const publicSpecs = [
    {
      name: "demo-portfolio-1.png",
      palette: {
        bg: [235, 243, 255],
        accent: [13, 110, 253],
        panel: [255, 255, 255],
        stripe: [15, 41, 66],
      },
    },
    {
      name: "demo-portfolio-2.png",
      palette: {
        bg: [230, 247, 245],
        accent: [15, 118, 110],
        panel: [255, 255, 255],
        stripe: [15, 41, 66],
      },
    },
  ];

  for (const spec of secureSpecs) {
    const dest = path.join(secureDir, spec.name);
    if (!fs.existsSync(dest)) {
      fs.writeFileSync(dest, generateGraphicPng(480, 300, spec.palette));
    }
  }

  for (const spec of publicSpecs) {
    const dest = path.join(publicDir, spec.name);
    if (!fs.existsSync(dest)) {
      fs.writeFileSync(dest, generateGraphicPng(480, 300, spec.palette));
    }
  }
};
