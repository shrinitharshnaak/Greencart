// utils/calculateEcoScore.js

/**
 * Calculates a sustainability score (0-100) based on product factors.
 * @param {Object} factors - Product eco-factors
 * @returns {number} - Calculated score
 */
module.exports = function calculateEcoScore(factors) {
  let score = 0;

  const lower = (str) => (str || "").toString().trim().toLowerCase();

  const material = lower(factors.material);
  const energy = lower(factors.energy);
  const packaging = lower(factors.packaging);
  const transport = lower(factors.transport);
  const waste = lower(factors.waste);
  const certified = !!factors.certified;

  // 1. MATERIAL (Max 25 points)
  if (material === "recycled") score += 25;
  else if (material === "organic") score += 20;
  else if (material === "synthetic") score += 5;
  else score += 10;

  // 2. ENERGY (Max 25 points)
  if (energy === "renewable") score += 25;
  else if (energy === "fossil") score += 10;
  else score += 15; // default/neutral

  // 3. PACKAGING (Max 20 points)
  if (packaging === "biodegradable") score += 20;
  else if (packaging === "recyclable") score += 15;
  else if (packaging === "plastic") score += 5;
  else score += 10;

  // 4. TRANSPORT (Max 15 points)
  if (transport === "local") score += 15;
  else if (transport === "regional") score += 10;
  else if (transport === "international") score += 5;
  else score += 8;

  // 5. WASTE/DISPOSAL (Max 15 points)
  if (waste === "low") score += 15;
  else if (waste === "moderate") score += 10;
  else if (waste === "high") score += 5;
  else score += 8;

  // Bonus for Certification
  if (certified) score += 10;

  // Clamp score to 100
  return Math.min(score, 100);
};
