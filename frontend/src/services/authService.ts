import { User, UserSettings } from '../types';
import { apiRequest, API_CONFIG } from '../config/api';
import { clearAppStorage, AUTH_KEY } from '../utils/storage';
import { getUserTimezone } from '../utils/dates';

export class AuthService {
 static getCurrentUser(): User | null {
 const authData = localStorage.getItem(AUTH_KEY);
 if (!authData) {
 return null;
 }

 try {
 const { token, user } = JSON.parse(authData);
 if (token && user) {
 return user;
 }
 } catch (error) {
 console.error('Error parsing auth data:', error);
 localStorage.removeItem(AUTH_KEY);
 }

 return null;
 }

 /**
 * Updates the cached user (keeping the token) so a page reload starts from the
 * latest server state instead of the snapshot taken at login.
 */
 private static cachedToken(): string | null {
 try {
 const parsed = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
 return typeof parsed?.token === 'string' ? parsed.token : null;
 } catch {
 return null;
 }
 }

 /**
 * Writes are bound to the session that sent the request: if another sign-in (e.g. in
 * another tab) replaced the cached session meanwhile, a late response must not touch it.
 */
 private static updateCachedUser(update: (user: User) => User, expectedToken: string | null): void {
 const authData = localStorage.getItem(AUTH_KEY);
 if (!authData) return;
 try {
 const parsed = JSON.parse(authData);
 if (!parsed?.token || !parsed?.user) return;
 if (expectedToken !== null && parsed.token !== expectedToken) return;
 localStorage.setItem(AUTH_KEY, JSON.stringify({ ...parsed, user: update(parsed.user) }));
 } catch {
 // Corrupt cache is handled by getCurrentUser()
 }
 }

 static async login(email: string, password: string): Promise<User> {
 try {
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.LOGIN, {
 method: 'POST',
 body: JSON.stringify({ email, password, timezone: getUserTimezone() }),
 });

 if (!data.success || !data.user) {
 throw new Error(data.message || 'Login failed');
 }

 localStorage.setItem(AUTH_KEY, JSON.stringify({
 token: data.token,
 user: data.user
 }));

 return data.user;
 } catch (error) {
 console.error('AuthService: Login error:', error);
 throw error;
 }
 }

 static async register(name: string, email: string, password: string, ageConfirmed = true): Promise<User> {
 try {
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.REGISTER, {
 method: 'POST',
 body: JSON.stringify({ name, email, password, ageConfirmed, timezone: getUserTimezone() }),
 });

 if (!data.success || !data.user) {
 throw new Error(data.message || 'Registration failed');
 }

 localStorage.setItem(AUTH_KEY, JSON.stringify({
 token: data.token,
 user: data.user
 }));

 return data.user;
 } catch (error) {
 console.error('AuthService: Registration error:', error);
 throw error;
 }
 }

 static logout(): void {
 clearAppStorage();
 }

 static async resetPassword(email: string): Promise<void> {
 try {
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.FORGOT_PASSWORD, {
 method: 'POST',
 body: JSON.stringify({ email }),
 });

 if (!data.success) {
 throw new Error(data.message || 'Password reset failed');
 }
 } catch (error) {
 console.error('Password reset error:', error);
 throw error;
 }
 }

 static async confirmResetPassword(token: string, newPassword: string): Promise<void> {
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD, {
 method: 'POST',
 body: JSON.stringify({ token, password: newPassword })
 });
 if (!data.success) {
 throw new Error(data.message || 'Password reset failed');
 }
 }

 static getAuthToken(): string | null {
 const authData = localStorage.getItem(AUTH_KEY);
 if (!authData) return null;

 try {
 const { token } = JSON.parse(authData);
 return token;
 } catch {
 return null;
 }
 }

 static async updateSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
 try {
 const sessionToken = AuthService.cachedToken();
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.SETTINGS, {
 method: 'PUT',
 body: JSON.stringify({ settings }),
 });

 if (!data.success || !data.settings) {
 throw new Error(data.message || 'Settings update failed');
 }

 const saved = data.settings as UserSettings;
 AuthService.updateCachedUser((user) => ({ ...user, settings: { ...user.settings, ...saved } }), sessionToken);
 return saved;
 } catch (error) {
 console.error('Settings update error:', error);
 throw error;
 }
 }

 static async getCurrentUserFromAPI(): Promise<User> {
 try {
 const sessionToken = AuthService.cachedToken();
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.ME);

 if (!data.success || !data.user) {
 throw new Error(data.message || 'Failed to get user data');
 }

 const freshUser = data.user as User;
 AuthService.updateCachedUser(() => freshUser, sessionToken);
 return freshUser;
 } catch (error) {
 console.error('Get current user error:', error);
 throw error;
 }
 }

 static async setupAppLock(pin: string, password?: string, timeoutMinutes = 5): Promise<void> {
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.APP_LOCK_SETUP, {
 method: 'POST',
 body: JSON.stringify({ pin, password, timeoutMinutes })
 });
 if (!data.success) {
 throw new Error(data.message || 'Failed to setup app lock');
 }
 }

 static async verifyAppLock(pin: string): Promise<{ success: boolean; message?: string; lockedSeconds?: number }> {
 const data = await apiRequest<{ success: boolean; message?: string; lockedSeconds?: number }>(
 API_CONFIG.ENDPOINTS.AUTH.APP_LOCK_VERIFY,
 {
 method: 'POST',
 body: JSON.stringify({ pin })
 }
 );
 return data;
 }

 static async disableAppLock(password?: string, pin?: string): Promise<void> {
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.APP_LOCK_DISABLE, {
 method: 'POST',
 body: JSON.stringify({ password, pin })
 });
 if (!data.success) {
 throw new Error(data.message || 'Failed to disable app lock');
 }
 }

 static async downloadAllData(): Promise<void> {
 const token = this.getAuthToken();
 const res = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.EXPORT_DATA}`, {
 headers: {
 ...(token ? { Authorization: `Bearer ${token}` } : {})
 }
 });
 if (!res.ok) {
 throw new Error('Failed to export data');
 }
 const blob = await res.blob();
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = `minddiary_backup_${new Date().toISOString().slice(0, 10)}.json`;
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);
 URL.revokeObjectURL(url);
 }

 /**
 * Re-reads the user from the server and pushes the fresh settings to every
 * useSettings() instance (used after server-only changes such as App Lock).
 */
 /**
 * Applies a server-confirmed App Lock change locally right away (cache + every settings
 * consumer), so a failed follow-up /auth/me refresh can't leave a stale lock state.
 */
 static applyAppLockState(enabled: boolean): void {
 const user = AuthService.getCurrentUser();
 AuthService.updateCachedUser((u) => ({ ...u, settings: { ...u.settings, appLockEnabled: enabled } as UserSettings }), AuthService.cachedToken());
 window.dispatchEvent(
 new CustomEvent('minddiary_sync_server_settings', {
 detail: { settings: { appLockEnabled: enabled }, userId: user?.id }
 })
 );
 }

 static async refreshSettingsFromServer(): Promise<void> {
 const sessionToken = AuthService.cachedToken();
 const user = await AuthService.getCurrentUserFromAPI();
 if (user.settings && AuthService.cachedToken() === sessionToken) {
 window.dispatchEvent(
 new CustomEvent('minddiary_sync_server_settings', {
 detail: { settings: user.settings, userId: user.id }
 })
 );
 }
 }

 static async changePassword(currentPassword: string, newPassword: string): Promise<void> {
 const sessionToken = AuthService.cachedToken();
 const data = await apiRequest<{ success: boolean; message?: string; token?: string }>(
 API_CONFIG.ENDPOINTS.AUTH.CHANGE_PASSWORD,
 {
 method: 'POST',
 body: JSON.stringify({ currentPassword, newPassword })
 }
 );
 if (!data.success || !data.token) {
 throw new Error(data.message || 'Failed to change password');
 }
 // Other sessions are revoked server-side; keep this one signed in with the new token
 const authData = localStorage.getItem(AUTH_KEY);
 if (authData) {
 try {
 const parsed = JSON.parse(authData);
 // Only replace the token of the session that made this request
 if (parsed?.token === sessionToken) {
 localStorage.setItem(AUTH_KEY, JSON.stringify({ ...parsed, token: data.token }));
 }
 } catch {
 // ignore corrupt cache
 }
 }
 }

 static async logoutAllDevices(): Promise<void> {
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.LOGOUT_ALL, { method: 'POST' });
 if (!data.success) {
 throw new Error(data.message || 'Failed to sign out of all devices');
 }
 this.logout();
 }

 static async deleteAccount(password: string): Promise<void> {
 const data = await apiRequest(API_CONFIG.ENDPOINTS.AUTH.DELETE_ACCOUNT, {
 method: 'POST',
 body: JSON.stringify({ password })
 });
 if (!data.success) {
 throw new Error(data.message || 'Failed to delete account');
 }
 // Permanent deletion: also purge local drafts and flags, not just the session
 clearAppStorage({ preserveDrafts: false });
 }
}
