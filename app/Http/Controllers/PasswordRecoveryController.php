<?php

namespace App\Http\Controllers;

use App\Mail\TemporaryPasswordMail;
use App\Models\User;
use App\Support\TemporaryPassword;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

/** Forgot password (emails a temporary password) and the optional password change in Settings. */
class PasswordRecoveryController extends Controller
{
    private const MINUTES = 30;

    private const COOLDOWN_MINUTES = 5;

    public function request()
    {
        return Inertia::render('Auth/ForgotPassword');
    }

    public function send(Request $request): RedirectResponse
    {
        $email = $request->validate(['email' => 'required|email'])['email'];
        $user = User::where('email', $email)->whereNull('deactivated_at')->first();

        if ($user && Cache::add("temp-password:{$user->id}", true, now()->addMinutes(self::COOLDOWN_MINUTES))) {
            $loginUrl = route('admin.login');

            // sent after the response, so the page takes the same time whether or not the account exists
            defer(function () use ($user, $loginUrl) {
                try {
                    $password = TemporaryPassword::issue($user, self::MINUTES);
                    Mail::to($user->email)->send(new TemporaryPasswordMail($user->name, $password, self::MINUTES, $loginUrl));
                } catch (\Throwable $exception) {
                    Cache::forget("temp-password:{$user->id}");
                    report($exception);
                }
            });
        }

        return back()->with('success', 'If this email has an account, we have sent a temporary password. Check your inbox and spam folder.');
    }

    /** Optional change from Settings. */
    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        $user->forceFill([
            'password' => $data['password'],
            'remember_token' => Str::random(60),
        ]);
        if ($user->temp_password) {
            $user->forceFill(['temp_password' => null, 'temp_password_expires_at' => null]);
        }
        $user->save();

        // sign out every other device
        if (config('session.driver') === 'database' && Schema::hasTable('sessions')) {
            DB::table('sessions')->where('user_id', $user->id)->where('id', '!=', $request->session()->getId())->delete();
        }
        $request->session()->regenerate();
        Auth::login($user, (bool) ($user->stay_signed_in ?? true));

        // security notice, so the owner finds out if it was not them
        \App\Support\SystemEmails::passwordChanged($user, $request->userAgent());

        return back()->with('success', 'Password changed.');
    }
}
