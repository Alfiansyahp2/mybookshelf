<?php

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProfileService
{
    /**
     * Update the authenticated user's profile attributes and reset verification when email changes.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateProfile(User $user, array $data): User
    {
        $newEmail = isset($data['email']) ? trim((string) $data['email']) : null;
        $emailChanged = $newEmail !== null && strcasecmp($newEmail, (string) $user->email) !== 0;

        $user->fill($data);
        if ($emailChanged) {
            $user->email_verified_at = null;
        }
        $user->save();

        if ($emailChanged) {
            $user->sendEmailVerificationNotification();
        }

        return $user->fresh();
    }

    /**
     * Verify current password, update password, and revoke active API tokens & other sessions.
     *
     * @throws ValidationException
     */
    public function updatePassword(User $user, string $currentPassword, string $newPassword): void
    {
        if (! Hash::check($currentPassword, $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The provided password does not match your current password.'],
            ]);
        }

        $user->forceFill([
            'password' => Hash::make($newPassword),
            'remember_token' => Str::random(60),
        ])->save();

        // Revoke all Sanctum personal access tokens and other active sessions.
        $this->revokeTokensAndSessions($user, preserveCurrentSession: true);
    }

    /**
     * Revoke all Sanctum personal access tokens and terminate stored sessions for a user.
     */
    public function revokeTokensAndSessions(User $user, bool $preserveCurrentSession = true): void
    {
        $user->tokens()->delete();

        $request = app()->bound('request') ? request() : null;
        if ($preserveCurrentSession && $request !== null && $request->hasSession() && Auth::guard('web')->id() === $user->id) {
            $request->session()->migrate(true);
        }

        if (config('session.driver') === 'database') {
            $table = (string) config('session.table', 'sessions');
            if (Schema::hasTable($table)) {
                $query = DB::table($table)->where('user_id', $user->id);
                if ($preserveCurrentSession && $request !== null && $request->hasSession()) {
                    $query->where('id', '!=', $request->session()->getId());
                }
                $query->delete();
            }
        }
    }
}
