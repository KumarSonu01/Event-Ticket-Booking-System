import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '../../shared/auth';
import { ApiError } from '../../shared/api';
import { changePassword, fetchProfile, updateAvatar, updateProfile } from '../users/users.api';
import { initials } from '../../shared/format';
import { Alert, Button, Card, Field, Icon, Spinner } from '../../shared/ui';

/** Customer profile, avatar and account-security page. */
export function ProfilePage(): JSX.Element {
  const { user, updateUser } = useAuth();
  const { data: profile } = useQuery({ queryKey: ['profile', 'me'], queryFn: fetchProfile });
  const current = profile ?? user;

  const [name, setName] = useState(current?.name ?? '');
  const [age, setAge] = useState(current?.age ? String(current.age) : '');
  const [email, setEmail] = useState(current?.email ?? '');
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [showPasswords, setShowPasswords] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setAge(profile.age ? String(profile.age) : '');
    setEmail(profile.email);
  }, [profile]);

  const saveProfile = useMutation({
    mutationFn: () =>
      updateProfile({
        name: name.trim(),
        email: email.trim(),
        ...(age.trim() ? { age: Number(age) } : {}),
      }),
    onSuccess: (updated) => {
      updateUser(updated);
      setProfileError(null);
      setProfileNotice('Profile details saved');
    },
    onError: (error) => {
      setProfileNotice(null);
      setProfileError(error instanceof ApiError ? error.message : 'Could not save your profile.');
    },
  });

  const savePassword = useMutation({
    mutationFn: () => changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      setPasswordError(null);
      setPasswordNotice('Password updated successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (error) => {
      setPasswordNotice(null);
      setPasswordError(
        error instanceof ApiError ? error.message : 'Could not update your password.',
      );
    },
  });

  const saveAvatar = useMutation({
    mutationFn: (dataUrl: string) => updateAvatar(dataUrl),
    onSuccess: (updated) => {
      updateUser(updated);
      setProfileError(null);
      setProfileNotice('Profile photo updated');
    },
    onError: (error) => {
      setProfileNotice(null);
      setProfileError(error instanceof ApiError ? error.message : 'Could not update your photo.');
    },
  });

  function onProfileSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    saveProfile.mutate();
  }

  function onPasswordSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setPasswordNotice(null);
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    setPasswordError(null);
    savePassword.mutate();
  }

  function onAvatarChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 300 * 1024) {
      setProfileError('Avatar must be 300 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        saveAvatar.mutate(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Profile &amp; Account Security
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Manage your attendee profile photo, name, age, email, and password.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <aside className="lg:col-span-4">
          <Card className="p-gutter-xl flex flex-col items-center gap-gutter-md">
            {current?.avatarDataUrl ? (
              <img
                src={current.avatarDataUrl}
                alt={`${current.name} avatar`}
                className="h-24 w-24 rounded-full object-cover ring-4 ring-light-primary/30"
              />
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-full bg-light-secondary-container text-headline-lg font-semibold text-light-on-secondary-container">
                {initials(current?.name ?? '')}
              </span>
            )}
            <div className="text-center">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                {current?.name}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">{current?.email}</p>
              <p className="font-body text-label-md text-light-on-surface-variant">
                {current?.age ? `Age ${current.age} • ` : ''}Chakradharpur
              </p>
            </div>

            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={onAvatarChange}
              aria-label="Upload profile photo"
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={saveAvatar.isPending}
              className="inline-flex items-center gap-gutter-xs bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-md py-gutter-xs rounded font-body text-label-md"
            >
              <Icon name="photo_camera" />
              {saveAvatar.isPending ? 'Uploading…' : 'Change Photo'}
            </button>

            <div className="w-full border-t border-light-outline-variant pt-gutter-sm flex flex-col">
              <Link
                to="/my-bookings"
                className="flex items-center justify-between py-gutter-xs text-body-md text-light-on-surface hover:text-light-primary transition-colors"
              >
                <span className="inline-flex items-center gap-gutter-xs">
                  <Icon name="confirmation_number" className="text-title-md text-light-primary" />
                  My Digital Passes
                </span>
                <span className="inline-flex items-center gap-gutter-xs font-mono text-label-md">
                  <Icon name="chevron_right" />
                </span>
              </Link>
              <Link
                to="/privacy"
                className="flex items-center justify-between py-gutter-xs text-body-md text-light-on-surface hover:text-light-primary transition-colors"
              >
                <span className="inline-flex items-center gap-gutter-xs">
                  <Icon name="shield" className="text-title-md text-light-primary" />
                  Privacy &amp; Data Policy
                </span>
                <span className="inline-flex items-center gap-gutter-xs font-mono text-label-md">
                  <Icon name="chevron_right" />
                </span>
              </Link>
            </div>
          </Card>
        </aside>

        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <Card className="p-gutter-xl flex flex-col gap-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Personal Details
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Used on your digital door passes and age-verified venue entries.
              </p>
            </div>

            <form onSubmit={onProfileSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <Field label="Full name" htmlFor="profile-name">
                <input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
                />
              </Field>
              <Field label="Age" htmlFor="profile-age" hint="Optional, 13-120">
                <input
                  id="profile-age"
                  type="number"
                  min={13}
                  max={120}
                  value={age}
                  onChange={(event) => setAge(event.target.value)}
                  className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
                />
              </Field>
              <Field label="Email address" htmlFor="profile-email" className="md:col-span-2">
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
                />
              </Field>

              {profileNotice ? (
                <p role="status" className="md:col-span-2 flex items-center gap-gutter-xs font-body text-label-md text-light-tertiary">
                  <Icon name="check_circle" />
                  {profileNotice}
                </p>
              ) : null}
              {profileError ? <Alert tone="error" className="md:col-span-2">{profileError}</Alert> : null}

              <div className="md:col-span-2 flex justify-end">
                <Button type="submit" disabled={saveProfile.isPending}>
                  {saveProfile.isPending ? 'Saving…' : 'Save Profile'}
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-gutter-xl flex flex-col gap-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Change Password
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Keep your Stage Pass account secure with a strong password.
              </p>
            </div>

            <form onSubmit={onPasswordSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {[
                { label: 'Current password', value: currentPassword, set: setCurrentPassword, id: 'current-password' },
                { label: 'New password', value: newPassword, set: setNewPassword, id: 'new-password' },
                { label: 'Confirm password', value: confirmPassword, set: setConfirmPassword, id: 'confirm-password' },
              ].map((field) => (
                <Field key={field.id} label={field.label} htmlFor={field.id}>
                  <div className="relative">
                    <input
                      id={field.id}
                      type={showPasswords ? 'text' : 'password'}
                      value={field.value}
                      onChange={(event) => field.set(event.target.value)}
                      required
                      className="w-full rounded border-light-outline-variant bg-card-white pr-10 font-body text-body-md"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords((value) => !value)}
                      aria-label={`Toggle ${field.label.toLowerCase()} visibility`}
                      className="absolute right-gutter-sm top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      <Icon name="visibility" />
                    </button>
                  </div>
                </Field>
              ))}

              {passwordNotice ? (
                <p role="status" className="md:col-span-3 flex items-center gap-gutter-xs font-body text-label-md text-light-tertiary">
                  <Icon name="check_circle" />
                  {passwordNotice}
                </p>
              ) : null}
              {passwordError ? <Alert tone="error" className="md:col-span-3">{passwordError}</Alert> : null}

              <div className="md:col-span-3 flex justify-end">
                <Button variant="secondary" type="submit" disabled={savePassword.isPending}>
                  {savePassword.isPending ? 'Updating…' : 'Update Password'}
                </Button>
              </div>
            </form>
          </Card>

          {!profile ? <Spinner label="Loading profile" /> : null}
        </div>
      </div>
    </main>
  );
}
