const TOKEN_KEY = "admin-token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// api.ts ເອີ້ນ handler ນີ້ເມື່ອ backend ຕອບ AuthError (token ໝົດອາຍຸ/ບໍ່ຖືກຕ້ອງ)
// AuthProvider ລົງທະບຽນ handler ຕອນ mount ເພື່ອອັບເດດ state ໃຫ້ redirect ໄປໜ້າ login
let authErrorHandler: (() => void) | null = null;

export function setAuthErrorHandler(handler: () => void): void {
  authErrorHandler = handler;
}

export function notifyAuthError(): void {
  clearToken();
  authErrorHandler?.();
}
