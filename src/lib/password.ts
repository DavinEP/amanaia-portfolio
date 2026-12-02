import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

export function passwordPolicyError(loginId: string, password: string): string | null {
  if (password.length < 12 || password.length > 128) {
    return "Kata sandi harus 12–128 karakter.";
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Kata sandi harus berisi huruf dan angka.";
  }
  if (password === loginId) {
    return "Kata sandi tidak boleh sama dengan email masuk.";
  }
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
