/**
 * Email validation (RFC 5322 simplified)
 */
export const validateEmail = (email: string): { valid: boolean; error?: string } => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) return { valid: false, error: 'Email is required' };
  if (!emailRegex.test(email)) return { valid: false, error: 'Invalid email format' };
  return { valid: true };
};

/**
 * Password validation
 * Requirements: 8+ chars, 1 uppercase, 1 number
 */
export const validatePassword = (password: string): { valid: boolean; error?: string } => {
  if (!password) return { valid: false, error: 'Password is required' };
  if (password.length < 8) return { valid: false, error: 'Password must be at least 8 characters' };
  if (!/[A-Z]/.test(password)) return { valid: false, error: 'Password must contain at least one uppercase letter' };
  if (!/[0-9]/.test(password)) return { valid: false, error: 'Password must contain at least one number' };
  return { valid: true };
};

/**
 * Username validation
 * Requirements: 3-20 chars, alphanumeric + underscore
 */
export const validateUsername = (username: string): { valid: boolean; error?: string } => {
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  if (!username) return { valid: false, error: 'Username is required' };
  if (!usernameRegex.test(username)) {
    return {
      valid: false,
      error: 'Username must be 3-20 characters (alphanumeric and underscore only)',
    };
  }
  return { valid: true };
};

/**
 * Password match validation
 */
export const validatePasswordMatch = (
  password: string,
  confirmPassword: string
): { valid: boolean; error?: string } => {
  if (password !== confirmPassword) {
    return { valid: false, error: 'Passwords do not match' };
  }
  return { valid: true };
};

/**
 * Registration form validation
 */
export const validateRegistrationForm = (data: {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}): { valid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  const usernameVal = validateUsername(data.username);
  if (!usernameVal.valid) errors.username = usernameVal.error!;

  const emailVal = validateEmail(data.email);
  if (!emailVal.valid) errors.email = emailVal.error!;

  const passwordVal = validatePassword(data.password);
  if (!passwordVal.valid) errors.password = passwordVal.error!;

  const matchVal = validatePasswordMatch(data.password, data.confirmPassword);
  if (!matchVal.valid) errors.confirmPassword = matchVal.error!;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Login form validation
 */
export const validateLoginForm = (data: {
  email: string;
  password: string;
}): { valid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  const emailVal = validateEmail(data.email);
  if (!emailVal.valid) errors.email = emailVal.error!;

  if (!data.password) errors.password = 'Password is required';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Get password strength (for UI feedback)
 */
export const getPasswordStrength = (password: string): 'weak' | 'fair' | 'good' | 'strong' => {
  let strength = 0;

  if (password.length >= 8) strength++;
  if (password.length >= 12) strength++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[!@#$%^&*]/.test(password)) strength++;

  if (strength <= 1) return 'weak';
  if (strength <= 2) return 'fair';
  if (strength <= 3) return 'good';
  return 'strong';
};
