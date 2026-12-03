<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Auth\ForgotPasswordRequest;
use App\Http\Requests\Api\V1\Auth\LoginRequest;
use App\Http\Requests\Api\V1\Auth\RegisterRequest;
use App\Http\Requests\Api\V1\Auth\ResetPasswordRequest;
use App\Http\Resources\Api\V1\Auth\UserResource;
use App\Models\User;
use App\Services\Accounting\ExpenseCategoryService;
use App\Services\Auth\ProfileService;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password as PasswordBroker;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/** @noinspection PhpUndefinedMethodInspection */
class AuthController extends Controller
{
    public function __construct(
        private ExpenseCategoryService $expenseCategoryService,
        private ProfileService $profileService
    ) {}

    /**
     * Login user and create SPA session.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        if (! Auth::guard('web')->attempt($request->only('email', 'password'), $request->filled('remember'))) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $user = Auth::guard('web')->user();

        return response()->success([
            'user' => new UserResource($user),
        ], 'Login successful');
    }

    /**
     * Register new user (SPA), initialize default expense categories, and send email verification.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = DB::transaction(function () use ($data): User {
            $created = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
            ]);

            $this->expenseCategoryService->initializeDefaultsForUser($created->id);

            return $created;
        });

        event(new Registered($user));

        Auth::guard('web')->login($user);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->success([
            'user' => new UserResource($user->fresh()),
        ], 'Registration successful. Please verify your email address.', 201);
    }

    /**
     * Dispatch a password reset link notification without leaking account existence.
     */
    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $email = trim((string) $request->validated('email'));
        $status = PasswordBroker::sendResetLink(['email' => $email]);

        if ($status === PasswordBroker::RESET_THROTTLED) {
            return response()->error(
                'Too many password reset requests. Please wait before trying again.',
                null,
                429
            );
        }

        return response()->success(
            ['sent' => true],
            'If an account exists for that email address, a password reset link has been sent.'
        );
    }

    /**
     * Reset user password with a valid token and revoke existing tokens & sessions.
     */
    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password', 'password_confirmation', 'token');

        $status = PasswordBroker::reset(
            $credentials,
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                $this->profileService->revokeTokensAndSessions($user, preserveCurrentSession: false);

                event(new PasswordReset($user));
            }
        );

        if ($status !== PasswordBroker::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        return response()->success(
            ['reset' => true],
            'Password has been reset successfully. Please sign in with your new password.'
        );
    }

    /**
     * Verify user's email address using signed verification URL.
     */
    public function verifyEmail(Request $request, string $id, string $hash): JsonResponse
    {
        $user = User::findOrFail($id);

        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            return response()->error('Invalid verification link', null, 403);
        }

        if ($user->hasVerifiedEmail()) {
            return response()->success([
                'verified' => true,
                'user' => new UserResource($user),
            ], 'Email already verified');
        }

        if ($user->markEmailAsVerified()) {
            event(new Verified($user));
        }

        return response()->success([
            'verified' => true,
            'user' => new UserResource($user->fresh()),
        ], 'Email verified successfully');
    }

    /**
     * Resend email verification link for the authenticated user.
     */
    public function resendVerification(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->success(['verified' => true], 'Email already verified');
        }

        $user->sendEmailVerificationNotification();

        return response()->success(['sent' => true], 'Verification link sent');
    }

    /**
     * Get authenticated user info (SPA).
     */
    public function me(Request $request): JsonResponse
    {
        return response()->success([
            'user' => new UserResource($request->user()),
        ]);
    }

    /**
     * Logout user and end session (SPA).
     */
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->success(null, 'Logged out successfully');
    }
}
