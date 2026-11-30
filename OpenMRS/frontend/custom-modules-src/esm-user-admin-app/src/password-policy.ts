/**
 * Replica las reglas por defecto de OpenMRS (global properties security.password*):
 * mínimo 8 caracteres, mayúsculas y minúsculas, al menos un dígito y distinta del usuario.
 * El servidor valida igual; esto solo sirve para avisar antes de enviar.
 */
export function validatePassword(password: string, username: string): string | null {
  if (password.length < 8) {
    return 'passwordTooShort';
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return 'passwordNeedsUpperAndLower';
  }
  if (!/\d/.test(password)) {
    return 'passwordNeedsDigit';
  }
  if (username && password.toLowerCase() === username.toLowerCase()) {
    return 'passwordMatchesUsername';
  }
  return null;
}
