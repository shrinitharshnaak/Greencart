module.exports = function calculateEcoScore(factors) {
  let score = 50;
  if (factors.material === 'recycled') score += 20;
  else if (factors.material === 'organic') score += 15;
  else if (factors.material === 'synthetic') score -= 10;
  if (factors.energy === 'renewable') score += 15;
  else if (factors.energy === 'fossil') score -= 15;
  if (factors.packaging === 'biodegradable') score += 10;
  else if (factors.packaging === 'plastic') score -= 10;
  if (factors.transport === 'local') score += 10;
  else if (factors.transport === 'international') score -= 5;
  if (factors.waste === 'low') score += 10;
  else if (factors.waste === 'high') score -= 10;
  if (factors.certified) score += 5;
  return Math.max(0, Math.min(100, score));
};