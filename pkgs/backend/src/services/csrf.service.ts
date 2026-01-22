const DEMO_CSRF_TOKEN = "csrf-demo-token";

export class CsrfService {
  private readonly tokensByUserId = new Map<string, string>([
    ["user-demo-001", DEMO_CSRF_TOKEN],
  ]);

  validateToken(userId: string, token: string | undefined): boolean {
    if (!token) {
      return false;
    }
    return this.tokensByUserId.get(userId) === token;
  }
}
