<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;


use App\Models\AccountType;
use App\Models\Company;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use App\Support\Phone;
use App\Support\TemporaryPassword;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Http\RedirectResponse;

class AuthController extends Controller
{

    public function login()
    {
        // someone who is already signed in (e.g. opening the home-screen shortcut) goes straight to their own dashboard
        if (Auth::check()) {
            return redirect()->to($this->getRedirectPathByRole(Auth::user()->role_id));
        }

        return Inertia::render('Auth/Login');
    }

    /**
     * Handle an incoming authentication request.
     */
    public function authenticate(Request $request)
    {
        Log::debug('Login attempt started', ['email' => $request->email]);

        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ], [
            'email.required' => 'Please enter your email address.',
            'email.email' => 'Please enter a valid email address.',
            'password.required' => 'Please enter your password.',
        ]);

        Log::debug('Validated credentials', ['email' => $credentials['email']]);

        // five wrong tries per email and address, then wait a minute
        $limitKey = 'login:' . Str::lower($credentials['email']) . '|' . $request->ip();
        if (RateLimiter::tooManyAttempts($limitKey, 5)) {
            throw ValidationException::withMessages([
                'email' => 'Too many sign-in attempts. Try again in ' . RateLimiter::availableIn($limitKey) . ' seconds.',
            ]);
        }

        // Stay signed in is on for everyone unless the user turned it off in Settings
        $account = User::where('email', $credentials['email'])->first();
        $remember = (bool) ($account->stay_signed_in ?? true);

        // Attempt to authenticate
        $signedIn = Auth::attempt([
            'email' => $credentials['email'],
            'password' => $credentials['password'],
            'deactivated_at' => null, // deactivated employees can never sign in again
        ], $remember);

        // a phone-number password works in any spelling: 0123456789, 012-345 6789, +60 12-345 6789
        if (! $signedIn && $account && $account->deactivated_at === null) {
            foreach (Phone::passwordCandidates($credentials['password']) as $candidate) {
                if (Hash::check($candidate, $account->password)) {
                    Auth::login($account, $remember);
                    $signedIn = true;
                    break;
                }
            }
        }

        if ($signedIn && Auth::user()->temp_password) {
            // the user remembered the password: a temporary one still waiting is cancelled
            Auth::user()->forceFill(['temp_password' => null, 'temp_password_expires_at' => null])->save();
        } elseif (! $signedIn && $account && TemporaryPassword::redeem($account, $credentials['password'])) {
            Auth::login($account, $remember);
            $signedIn = true;
        }

        if ($signedIn) {
            RateLimiter::clear($limitKey);

            Log::debug('Authentication successful', ['user_id' => Auth::id()]);
            $request->session()->regenerate();

            // Get the authenticated user
            $user = Auth::user();
            $role_id = $user->role_id;

            if ($role_id == UserRole::CompanyAdmin->value && $user->email_verification_required && ! $user->hasVerifiedEmail()) {
                Auth::logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
                $request->session()->put('verification_email', $user->email);

                return redirect()->route('verification.notice');
            }

            Log::debug('User role detected', ['role_id' => $role_id, 'user_id' => $user->id]);

            // Role-based redirection
            $redirectPath = $this->getRedirectPathByRole($role_id);

            return $role_id == UserRole::CompanyAdmin->value ? redirect()->to($redirectPath) : redirect()->intended($redirectPath);
        }

        RateLimiter::hit($limitKey, 60);
        Log::debug('Authentication failed', ['email' => $credentials['email']]);

        // one message for every failure, so nobody can find out which emails have accounts
        throw ValidationException::withMessages([
            'email' => 'The email or password is incorrect.',
        ]);
    }

    /**
     * Get redirect path based on user role
     */
    public function getRedirectPathByRole($role_id)
    {
        if ($role_id == UserRole::SystemAdmin->value) {
            return '/admin/dashboard';
        }

        // Company accounts go straight to the dashboard when their package is active.
        if ($role_id == UserRole::CompanyAdmin->value) {
            return \App\Http\Controllers\SubscriptionPlanController::hasActiveSafety((int) Auth::user()->company_id)
                ? '/dashboard'
                : '/plans';
        }

        // Manager (3) and Supervisor (4) use the review portal
        if (in_array($role_id, UserRole::reviewerIds())) {
            return '/review/dashboard';
        }

        // Inspectors (role 7) go to the inspector dashboard
        if (in_array($role_id, UserRole::inspectorIds())) {
            return '/inspector/dashboard';
        }

        // Default fallback for other roles
        return '/index';
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/login');
    }


    /** ?provider={uuid} comes from "Register Now" on the public Training Provider list. */
    public function register(Request $request)
    {
        $uuid = $request->query('provider');
        $provider = is_string($uuid) && $uuid !== '' ? Company::query()->verifiedProvider()->where('uuid', $uuid)->first() : null;

        return Inertia::render('Auth/Register', [
            'trainingProvider' => $provider ? [
                'uuid' => $provider->uuid,
                'name' => $provider->name,
                'logo_url' => $provider->logo_url,
            ] : null,
            'providerUnavailable' => filled($uuid) && ! $provider,
        ]);
    }

    public function store(Request $request)
    {
        \App\Support\Phone::normalizeRequest($request, 'phone');
        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:50|unique:users',
            'password' => 'required|confirmed|min:8',
            'phone' => ['required', new \App\Rules\MalaysianPhone],
            'address' => 'required|string',
            'terms' => 'accepted',
            'provider' => 'nullable|string|max:36',
        ]);

        // registering under a provider only links the company, the same as entering the reference code: no package is activated
        $link = [];
        if (! empty($validated['provider'])) {
            $provider = Company::query()->verifiedProvider()->where('uuid', $validated['provider'])->first();
            if (! $provider) {
                throw ValidationException::withMessages(['provider' => 'This Training Provider is no longer available. Open the Training Provider list and choose again.']);
            }
            $link = [
                'account_type_id' => AccountType::UNDER_TRAINING_PROVIDER,
                'training_provider_company_id' => $provider->id,
                'provider_linked_at' => now(),
            ];
        }

        $user = DB::transaction(function () use ($validated, $link) {
            $companyId = \App\Support\SeriesCodes::createCompany([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'address' => $validated['address'],
                'contact' => $validated['phone'],
                'status' => 'active',
            ] + $link)->id;

            return User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'phone' => $validated['phone'],
                'address' => $validated['address'],
                'company_id' => $companyId,
                'role_id' => UserRole::CompanyAdmin->value,
                'email_verification_required' => true,
            ]);
        });

        if ($request->hasSession()) {
            $request->session()->put('verification_email', $user->email);
            $request->session()->forget('verification_delivery_failed');
        }

        try {
            event(new Registered($user));
        } catch (\Throwable $exception) {
            report($exception);
            if ($request->hasSession()) {
                $request->session()->put('verification_delivery_failed', true);
            }
        }

        return response()->json([
            'success' => true,
            'redirect' => route('verification.notice')
        ]);
    }


    public function listProject()
    {
        return Inertia::render('Admin/Company/Safety/ListProject', []);
    }

    public function index()
    {
        return Inertia::render('Admin/System/Dashboard', []);
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/login');
    }

    public function apiLogout(Request $request)
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['success' => true]);
    }
}
