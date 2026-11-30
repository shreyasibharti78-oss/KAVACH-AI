import sharp from 'sharp';

/**
 * Compute a 64-bit perceptual difference hash (dHash) and a normalized
 * 64-dim visual feature vector from an image buffer using sharp.
 */
export const computePerceptualSignature = async (buffer) => {
  // Validate image metadata first
  const metadata = await sharp(buffer).metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error('Invalid image file.');
  }

  // 9x8 grayscale for 64-bit dHash
  const { data: grayData } = await sharp(buffer)
    .resize(9, 8, { fit: 'fill' })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bitString = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const left = grayData[row * 9 + col];
      const right = grayData[row * 9 + col + 1];
      bitString += left > right ? '1' : '0';
    }
  }

  // Convert 64-bit binary string to 16-char hex string
  let hexHash = '';
  for (let i = 0; i < 64; i += 4) {
    hexHash += parseInt(bitString.slice(i, i + 4), 2).toString(16);
  }

  // 4x4 RGB grid (48 dims) + 16-bin grayscale luminance histogram (16 dims) = 64-dim vector
  const { data: rgbData } = await sharp(buffer)
    .resize(4, 4, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgbFeatures = Array.from(rgbData).map((v) => v / 255);

  const { data: histPixels } = await sharp(buffer)
    .resize(32, 32, { fit: 'fill' })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bins = new Array(16).fill(0);
  for (const val of histPixels) {
    const binIdx = Math.min(15, Math.floor(val / 16));
    bins[binIdx] += 1;
  }
  const totalPixels = histPixels.length || 1;
  const histFeatures = bins.map((count) => count / totalPixels);

  const rawVector = [...rgbFeatures, ...histFeatures];
  const norm = Math.sqrt(rawVector.reduce((acc, v) => acc + v * v, 0)) || 1;
  const embeddingVector = rawVector.map((v) => Number((v / norm).toFixed(5)));

  return {
    imageHash: hexHash,
    embeddingVector,
    dimensions: { width: metadata.width, height: metadata.height },
    format: metadata.format,
  };
};

/**
 * Compute Hamming similarity (0-100) between two 16-char hex perceptual hashes.
 */
export const computeHashSimilarity = (hashA, hashB) => {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 0;
  let matchingBits = 0;
  const totalBits = hashA.length * 4;

  for (let i = 0; i < hashA.length; i++) {
    const xor = parseInt(hashA[i], 16) ^ parseInt(hashB[i], 16);
    // Count zero bits in 4-bit nibble
    let diff = 0;
    for (let b = 0; b < 4; b++) {
      if ((xor >> b) & 1) diff++;
    }
    matchingBits += 4 - diff;
  }

  return (matchingBits / totalBits) * 100;
};

/**
 * Compute cosine similarity (0-100) between two normalized embedding vectors.
 */
export const computeVectorSimilarity = (vecA, vecB) => {
  if (!vecA?.length || !vecB?.length || vecA.length !== vecB.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (!denom) return 0;
  return Math.max(0, Math.min(100, (dot / denom) * 100));
};

/**
 * Combined perceptual + embedding similarity score and label.
 */
export const evaluateSimilarity = (imgA, imgB) => {
  const hashSim = computeHashSimilarity(imgA.imageHash, imgB.imageHash);
  const vecSim = computeVectorSimilarity(imgA.embeddingVector, imgB.embeddingVector);
  const score = vecSim > 0 ? Number((hashSim * 0.65 + vecSim * 0.35).toFixed(1)) : Number(hashSim.toFixed(1));

  let detectionStatus = 'Low Similarity';
  if (score >= 85) detectionStatus = 'High Similarity';
  else if (score >= 65) detectionStatus = 'Medium Similarity';

  return { score, hashSim: Number(hashSim.toFixed(1)), vecSim: Number(vecSim.toFixed(1)), detectionStatus };
};
