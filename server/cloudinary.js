// ==========================================================================
// BM COLLECTION — Cloudinary Signed Upload Helper (Zero Client Secret Leak)
// ==========================================================================

const crypto = require("crypto");

function getCloudinaryConfig() {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || "").trim();
  return { cloudName, apiKey, apiSecret };
}

function isCloudinaryConfigured() {
  const cfg = getCloudinaryConfig();
  return Boolean(cfg.cloudName && cfg.apiKey && cfg.apiSecret);
}

function signCloudinaryUpload({ folder = "bm-collection/catalog", resourceType = "image" } = {}) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret) {
    return { configured: false };
  }

  const safeType = resourceType === "video" ? "video" : "image";
  const cleanFolder = String(folder || "bm-collection/catalog").replace(/[^a-zA-Z0-9_/-]/g, "");
  const timestamp = Math.floor(Date.now() / 1000);

  // Parameters sorted alphabetically per Cloudinary signing specification
  const paramsToSign = `folder=${cleanFolder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  return {
    configured: true,
    cloudName,
    apiKey,
    timestamp,
    folder: cleanFolder,
    resourceType: safeType,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${safeType}/upload`
  };
}

module.exports = {
  isCloudinaryConfigured,
  signCloudinaryUpload
};
