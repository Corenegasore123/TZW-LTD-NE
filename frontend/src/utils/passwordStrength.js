/** Matches backend auth validation (min 8, upper, lower, digit). */
export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'lower', label: 'One lowercase letter (a–z)', test: (p) => /[a-z]/.test(p) },
  { id: 'upper', label: 'One uppercase letter (A–Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'number', label: 'One number (0–9)', test: (p) => /\d/.test(p) },
];

export function checkPasswordStrength(password = '') {
  const checks = PASSWORD_RULES.map((rule) => ({
    ...rule,
    passed: rule.test(password),
  }));
  const score = checks.filter((c) => c.passed).length;
  const allPassed = score === checks.length;

  let strengthLabel = '';
  let strengthLevel = 0;
  if (password.length > 0) {
    if (score <= 1) {
      strengthLabel = 'Weak';
      strengthLevel = 1;
    } else if (score === 2) {
      strengthLabel = 'Fair';
      strengthLevel = 2;
    } else if (score === 3) {
      strengthLabel = 'Good';
      strengthLevel = 3;
    } else {
      strengthLabel = 'Strong';
      strengthLevel = 4;
    }
  }

  return { checks, score, allPassed, strengthLabel, strengthLevel };
}
