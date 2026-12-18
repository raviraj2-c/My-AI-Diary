import React, { useState, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useSettings } from '../../hooks/useSettings';
import { useAuth } from '../../contexts/AuthContext';
import { AuthService } from '../../services/authService';
import { UNLOCKED_KEY } from '../../utils/storage';
import { Card } from '../ui';
import { Button } from '../ui';
import { useToast } from '../common/Toast';
import {
 Lock,
 Unlock,
 Download,
 Trash2,
 ShieldCheck,
 ShieldAlert,
 ExternalLink,
 Clock,
 KeyRound,
 LogOut
} from 'lucide-react';

export const PrivacySettings: React.FC = () => {
 const { t } = useTranslation();
 // Settings render twice (mobile + desktop trees), so element ids must be unique per instance
 const uid = useId();
 const { settings, updateSettings } = useSettings();
 const { logout } = useAuth();
 const navigate = useNavigate();
 const toast = useToast();

 // App Lock PIN Setup state
 const [pin, setPin] = useState('');
 const [confirmPin, setConfirmPin] = useState('');
 const [accountPassword, setAccountPassword] = useState('');
 const [showPinSetup, setShowPinSetup] = useState(false);
 const [isSubmittingPin, setIsSubmittingPin] = useState(false);

 // Disable Lock state
 const [disablePassword, setDisablePassword] = useState('');
 const [showDisableModal, setShowDisableModal] = useState(false);

 // Password & sessions state
 const [currentPassword, setCurrentPassword] = useState('');
 const [newPassword, setNewPassword] = useState('');
 const [confirmNewPassword, setConfirmNewPassword] = useState('');
 const [isChangingPassword, setIsChangingPassword] = useState(false);
 const [isSigningOutAll, setIsSigningOutAll] = useState(false);

 // Export Data state
 const [isExporting, setIsExporting] = useState(false);

 // Delete Account state
 const [showDeleteModal, setShowDeleteModal] = useState(false);
 const [deletePassword, setDeletePassword] = useState('');
 const [isDeleting, setIsDeleting] = useState(false);

 const handleSetupPin = async (e: React.FormEvent) => {
 e.preventDefault();
 if (!/^\d{4,6}$/.test(pin)) {
 toast.error('PIN must be 4 to 6 numbers.');
 return;
 }
 if (pin !== confirmPin) {
 toast.error('PIN confirmation does not match.');
 return;
 }
 if (!accountPassword) {
 toast.error(t('settings.pinNeedsPassword'));
 return;
 }

 setIsSubmittingPin(true);
 try {
 await AuthService.setupAppLock(pin, accountPassword, settings.appLockTimeoutMinutes || 5);
 // appLockEnabled is server-managed (not a PUT /settings field): apply it now, then
 // reconcile with the server in the background (a refresh failure must not undo it)
 AuthService.applyAppLockState(true);
 AuthService.refreshSettingsFromServer().catch(() => undefined);
 // Store local hashed flag so lock screen knows
 sessionStorage.setItem(UNLOCKED_KEY, 'true');
 toast.success('App Lock PIN has been enabled.');
 setShowPinSetup(false);
 setPin('');
 setConfirmPin('');
 setAccountPassword('');
 } catch (err: unknown) {
 const msg = err instanceof Error ? err.message : 'Could not set up PIN';
 toast.error(msg);
 } finally {
 setIsSubmittingPin(false);
 }
 };

 const handleDisableLock = async (e: React.FormEvent) => {
 e.preventDefault();
 try {
 await AuthService.disableAppLock(disablePassword || undefined);
 AuthService.applyAppLockState(false);
 AuthService.refreshSettingsFromServer().catch(() => undefined);
 sessionStorage.removeItem(UNLOCKED_KEY);
 toast.info('App lock has been disabled.');
 setShowDisableModal(false);
 setDisablePassword('');
 } catch (err: unknown) {
 const msg = err instanceof Error ? err.message : 'Failed to disable lock';
 toast.error(msg);
 }
 };

 const handleChangePassword = async (e: React.FormEvent) => {
 e.preventDefault();
 if (newPassword.length < 8 || newPassword.length > 72 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
 toast.error(t('settings.passwordRules'));
 return;
 }
 if (newPassword !== confirmNewPassword) {
 toast.error(t('settings.passwordsDoNotMatch'));
 return;
 }
 setIsChangingPassword(true);
 try {
 await AuthService.changePassword(currentPassword, newPassword);
 toast.success(t('settings.passwordChanged'));
 setCurrentPassword('');
 setNewPassword('');
 setConfirmNewPassword('');
 } catch (err: unknown) {
 const msg = err instanceof Error ? err.message : 'Could not change password';
 toast.error(msg);
 } finally {
 setIsChangingPassword(false);
 }
 };

 const handleSignOutAll = async () => {
 setIsSigningOutAll(true);
 try {
 await AuthService.logoutAllDevices();
 logout();
 navigate('/');
 } catch (err: unknown) {
 const msg = err instanceof Error ? err.message : 'Could not sign out of all devices';
 toast.error(msg);
 setIsSigningOutAll(false);
 }
 };

 const handleDownloadData = async () => {
 setIsExporting(true);
 try {
 await AuthService.downloadAllData();
 toast.success('Complete data archive downloaded.');
 } catch {
 toast.error('Failed to export data.');
 } finally {
 setIsExporting(false);
 }
 };

 const handleDeleteAccount = async () => {
 if (!deletePassword) {
 toast.error('Please enter your password to confirm deletion.');
 return;
 }
 setIsDeleting(true);
 try {
 await AuthService.deleteAccount(deletePassword);
 toast.info('Your account and all associated data have been deleted.');
 logout();
 navigate('/');
 } catch (err: unknown) {
 const msg = err instanceof Error ? err.message : 'Deletion failed';
 toast.error(msg);
 setIsDeleting(false);
 }
 };

 return (
 <div className="space-y-6">
 {/* 1. App Lock & Inactivity Timeout */}
 <Card className="p-6 md:p-8 border-border space-y-6">
 <div className="flex items-center gap-3 pb-4 border-b border-border ">
 <div className="w-10 h-10 rounded-xl bg-accent-tint text-text flex items-center justify-center">
 <Lock className="h-5 w-5" />
 </div>
 <div>
 <h2 className="text-xl font-serif font-bold text-text ">{t('settings.appLockTitle')}</h2>
 <p className="text-xs text-muted">{t('settings.appLockDesc')}</p>
 </div>
 </div>

 <div className="space-y-5">
 <div className="flex items-center justify-between">
 <div>
 <p className="text-sm font-semibold text-text ">{t('settings.passcodeProtection')}</p>
 <p className="text-xs text-muted ">
 {t('settings.passcodeProtectionDesc')}
 </p>
 </div>
 {settings.appLockEnabled ? (
 <Button
 variant="outline"
 size="sm"
 icon={Unlock}
 onClick={() => setShowDisableModal(true)}
 >
 {t('settings.disablePin')}
 </Button>
 ) : (
 <Button
 variant="primary"
 size="sm"
 icon={Lock}
 onClick={() => setShowPinSetup(true)}
 >
 {t('settings.enablePin')}
 </Button>
 )}
 </div>

 {/* Auto-Lock Inactivity Timeout */}
 {settings.appLockEnabled && (
 <div className="pt-3 border-t border-border flex items-center justify-between">
 <div className="flex items-center gap-2">
 <Clock className="w-4 h-4 text-muted" />
 <label htmlFor={`${uid}-autolock-timeout`} className="text-xs font-medium text-text ">
 {t('settings.autoLockTimeout')}
 </label>
 </div>
 <select
 id={`${uid}-autolock-timeout`}
 value={settings.appLockTimeoutMinutes || 5}
 onChange={(e) => {
 const val = Number(e.target.value);
 updateSettings({ appLockTimeoutMinutes: val });
 toast.success(`Auto-lock set to ${val} minutes`);
 }}
 className="px-3 py-1.5 bg-surface border border-border rounded-xl text-xs text-text focus:ring-2 focus:ring-border outline-none"
 >
 <option value={1}>{t('settings.oneMinute')}</option>
 <option value={5}>{t('settings.fiveMinutes')}</option>
 <option value={15}>{t('settings.fifteenMinutes')}</option>
 <option value={30}>{t('settings.thirtyMinutes')}</option>
 </select>
 </div>
 )}

 {/* PIN Setup Form */}
 {showPinSetup && (
 <form onSubmit={handleSetupPin} className="p-4 rounded-2xl bg-accent-tint border border-border space-y-4 animate-fade-in">
 <h4 className="text-xs font-bold text-text uppercase tracking-wider">
 {t('settings.createPinTitle')}
 </h4>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label htmlFor={`${uid}-setup-pin`} className="block text-xs text-muted mb-1">
 {t('settings.newPin')}
 </label>
 <input
 id={`${uid}-setup-pin`}
 type="password"
 maxLength={6}
 value={pin}
 onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
 placeholder="4–6 digits"
 className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs text-text font-mono tracking-widest text-center focus:ring-2 focus:ring-border outline-none"
 required
 />
 </div>

 <div>
 <label htmlFor={`${uid}-confirm-pin`} className="block text-xs text-muted mb-1">
 {t('settings.confirmPin')}
 </label>
 <input
 id={`${uid}-confirm-pin`}
 type="password"
 maxLength={6}
 value={confirmPin}
 onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
 placeholder="Repeat digits"
 className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs text-text font-mono tracking-widest text-center focus:ring-2 focus:ring-border outline-none"
 required
 />
 </div>
 </div>

 <div>
 <label htmlFor={`${uid}-setup-account-password`} className="block text-xs text-muted mb-1">
 {t('settings.enterPasswordConfirm')}
 </label>
 <input
 id={`${uid}-setup-account-password`}
 type="password"
 autoComplete="current-password"
 value={accountPassword}
 onChange={(e) => setAccountPassword(e.target.value)}
 placeholder={t('settings.enterPasswordPlaceholder')}
 className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs text-text focus:ring-2 focus:ring-border outline-none"
 required
 />
 </div>

 <div className="flex items-center justify-end gap-2 pt-2">
 <Button
 type="button"
 variant="ghost"
 size="sm"
 onClick={() => setShowPinSetup(false)}
 >
 {t('common.cancel')}
 </Button>
 <Button
 type="submit"
 variant="primary"
 size="sm"
 loading={isSubmittingPin}
 >
 {t('settings.savePasscode')}
 </Button>
 </div>
 </form>
 )}

 {/* Disable Lock Form */}
 {showDisableModal && (
 <form onSubmit={handleDisableLock} className="p-4 rounded-2xl bg-accent-tint border border-danger space-y-3 animate-fade-in">
 <p className="text-xs text-danger font-medium">
 {t('settings.disableLockTitle')}
 </p>
 <input
 type="password"
 placeholder="Account password"
 value={disablePassword}
 onChange={(e) => setDisablePassword(e.target.value)}
 className="w-full px-3 py-2 bg-surface border border-danger rounded-xl text-xs text-text outline-none focus:ring-2 focus:ring-danger"
 required
 />
 <div className="flex items-center justify-end gap-2">
 <Button
 type="button"
 variant="ghost"
 size="sm"
 onClick={() => setShowDisableModal(false)}
 >
 {t('common.cancel')}
 </Button>
 <Button
 type="submit"
 variant="danger"
 size="sm"
 >
 {t('settings.disableLock')}
 </Button>
 </div>
 </form>
 )}
 </div>
 </Card>

 {/* 2. Password & active sessions */}
 <Card className="p-6 md:p-8 border-border space-y-5">
 <div className="flex items-center gap-3 pb-4 border-b border-border ">
 <div className="w-10 h-10 rounded-xl bg-accent-tint text-text flex items-center justify-center">
 <KeyRound className="h-5 w-5" />
 </div>
 <div>
 <h2 className="text-xl font-serif font-bold text-text ">{t('settings.passwordSessionsTitle')}</h2>
 <p className="text-xs text-muted">{t('settings.passwordSessionsDesc')}</p>
 </div>
 </div>

 <form onSubmit={handleChangePassword} className="space-y-3">
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
 <div>
 <label htmlFor={`${uid}-current-password`} className="block text-xs text-muted mb-1">
 {t('settings.currentPassword')}
 </label>
 <input
 id={`${uid}-current-password`}
 type="password"
 autoComplete="current-password"
 value={currentPassword}
 onChange={(e) => setCurrentPassword(e.target.value)}
 className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs text-text focus:ring-2 focus:ring-border outline-none"
 required
 />
 </div>
 <div>
 <label htmlFor={`${uid}-new-password`} className="block text-xs text-muted mb-1">
 {t('settings.newPassword')}
 </label>
 <input
 id={`${uid}-new-password`}
 type="password"
 autoComplete="new-password"
 value={newPassword}
 onChange={(e) => setNewPassword(e.target.value)}
 className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs text-text focus:ring-2 focus:ring-border outline-none"
 required
 />
 </div>
 <div>
 <label htmlFor={`${uid}-confirm-new-password`} className="block text-xs text-muted mb-1">
 {t('settings.confirmNewPassword')}
 </label>
 <input
 id={`${uid}-confirm-new-password`}
 type="password"
 autoComplete="new-password"
 value={confirmNewPassword}
 onChange={(e) => setConfirmNewPassword(e.target.value)}
 className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-xs text-text focus:ring-2 focus:ring-border outline-none"
 required
 />
 </div>
 </div>
 <p className="text-[11px] text-muted">{t('settings.passwordRules')}</p>
 <div className="flex justify-end">
 <Button type="submit" variant="primary" size="sm" icon={KeyRound} loading={isChangingPassword}>
 {t('settings.changePassword')}
 </Button>
 </div>
 </form>

 <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
 <div>
 <p className="text-sm font-semibold text-text ">{t('settings.signOutAllTitle')}</p>
 <p className="text-xs text-muted ">{t('settings.signOutAllDesc')}</p>
 </div>
 <Button
 variant="outline"
 size="sm"
 icon={LogOut}
 loading={isSigningOutAll}
 onClick={handleSignOutAll}
 className="shrink-0 self-start sm:self-center"
 >
 {t('settings.signOutAll')}
 </Button>
 </div>
 </Card>

 {/* 3. Data Portability & Complete Backup */}
 <Card className="p-6 md:p-8 border-border space-y-4">
 <div className="flex items-center gap-3 pb-4 border-b border-border ">
 <div className="w-10 h-10 rounded-xl bg-accent-tint text-text flex items-center justify-center">
 <Download className="h-5 w-5" />
 </div>
 <div>
 <h2 className="text-xl font-serif font-bold text-text ">{t('settings.dataPortability')}</h2>
 <p className="text-xs text-muted">{t('settings.dataPortabilityDesc')}</p>
 </div>
 </div>

 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
 <div className="space-y-1">
 <p className="text-sm font-semibold text-text ">
 {t('settings.dataPortability')}
 </p>
 <p className="text-xs text-muted leading-relaxed font-serif max-w-md">
 {t('settings.dataPortabilityDesc')}
 </p>
 </div>

 <Button
 variant="outline"
 size="sm"
 icon={Download}
 loading={isExporting}
 onClick={handleDownloadData}
 className="shrink-0 self-start sm:self-center"
 >
 {t('settings.downloadBackup')}
 </Button>
 </div>
 </Card>

 {/* 4. Encryption & Transparency Notice */}
 <Card className="p-6 border-border bg-accent-tint space-y-3">
 <div className="flex items-center justify-between">
 <div className="flex items-center gap-2 text-xs font-bold text-text uppercase tracking-wider">
 <ShieldCheck className="w-4 h-4 text-text" />
 <span>{t('privacy.howEncryptedTitle')}</span>
 </div>
 <Link
 to="/privacy"
 className="inline-flex items-center gap-1 text-xs text-text hover:underline"
 >
 <span>{t('privacy.title')}</span>
 <ExternalLink className="w-3 h-3" />
 </Link>
 </div>
 <p className="text-xs text-muted leading-relaxed font-serif">
 {t('privacy.encryptedDesc')}
 </p>
 </Card>

 {/* 4. Danger Zone: Delete Account */}
 <Card className="p-6 md:p-8 border-danger bg-danger space-y-4">
 <div className="flex items-center gap-3 pb-3 border-b border-danger text-danger ">
 <Trash2 className="h-5 w-5" />
 <div>
 <h3 className="text-base font-serif font-bold">{t('settings.deleteAccountTitle')}</h3>
 <p className="text-xs text-danger ">{t('settings.deleteAccountDesc')}</p>
 </div>
 </div>

 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
 <p className="text-xs text-danger leading-relaxed max-w-md">
 {t('settings.deleteAccountWarning')}
 </p>

 <Button
 variant="danger"
 size="sm"
 icon={Trash2}
 onClick={() => setShowDeleteModal(true)}
 className="shrink-0 self-start sm:self-center"
 >
 {t('settings.deleteButton')}
 </Button>
 </div>
 </Card>

 {/* Delete Confirmation Modal */}
 {showDeleteModal && (
 <div
 role="dialog"
 aria-modal="true"
 className="fixed inset-0 z-50 bg-ink/60 flex items-center justify-center p-4 animate-fade-in"
 >
 <div className="bg-surface rounded-3xl p-6 sm:p-8 max-w-md w-full border border-danger space-y-4 -2xl">
 <div className="flex items-center gap-2 text-danger">
 <ShieldAlert className="w-6 h-6" />
 <h3 className="text-lg font-serif font-bold text-muted ">
 {t('settings.confirmPermanentDeletion')}
 </h3>
 </div>

 <p className="text-xs text-muted leading-relaxed">
 {t('settings.permanentDeletionDesc')}
 </p>

 <div>
 <label htmlFor={`${uid}-confirm-del-pw`} className="block text-xs font-semibold text-muted mb-1">
 {t('settings.enterPasswordConfirm')}
 </label>
 <input
 id={`${uid}-confirm-del-pw`}
 type="password"
 placeholder={t('settings.enterPasswordPlaceholder')}
 value={deletePassword}
 onChange={(e) => setDeletePassword(e.target.value)}
 className="w-full px-3.5 py-2 bg-surface border border-border rounded-xl text-xs text-muted focus:ring-2 focus:ring-danger outline-none"
 />
 </div>

 <div className="flex items-center justify-end gap-3 pt-3">
 <Button
 variant="ghost"
 size="sm"
 onClick={() => {
 setShowDeleteModal(false);
 setDeletePassword('');
 }}
 >
 {t('common.cancel')}
 </Button>
 <Button
 variant="danger"
 size="sm"
 loading={isDeleting}
 onClick={handleDeleteAccount}
 >
 {t('settings.permanentlyDeleteEverything')}
 </Button>
 </div>
 </div>
 </div>
 )}
 </div>
 );
};
