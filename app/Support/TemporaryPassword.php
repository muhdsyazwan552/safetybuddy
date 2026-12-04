<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * One-time sign-in password such as "Helmet#4827" (word + symbol + 4 numbers).
 * It is stored hashed next to the normal password until it expires. Signing in with it makes it the password.
 */
final class TemporaryPassword
{
    private const SYMBOLS = ['#', '@', '!', '$'];

    private const WORDS = [
        'Anchor', 'Apple', 'Arrow', 'Badge', 'Bamboo', 'Banana', 'Basket', 'Beacon', 'Bridge', 'Brush',
        'Bucket', 'Button', 'Cactus', 'Camera', 'Candle', 'Canyon', 'Carpet', 'Castle', 'Cherry', 'Circle',
        'Cloud', 'Clover', 'Coconut', 'Comet', 'Compass', 'Copper', 'Coral', 'Cotton', 'Crane', 'Crystal',
        'Dolphin', 'Dragon', 'Eagle', 'Engine', 'Falcon', 'Feather', 'Forest', 'Fountain', 'Garden', 'Ginger',
        'Glacier', 'Granite', 'Guitar', 'Hammer', 'Harbor', 'Helmet', 'Honey', 'Island', 'Jacket', 'Jasmine',
        'Jungle', 'Kettle', 'Ladder', 'Lantern', 'Lemon', 'Lizard', 'Magnet', 'Mango', 'Maple', 'Marble',
        'Meadow', 'Meteor', 'Mirror', 'Monkey', 'Mountain', 'Needle', 'Ocean', 'Orange', 'Orchid', 'Paddle',
        'Panda', 'Papaya', 'Parrot', 'Pebble', 'Pencil', 'Pepper', 'Pillow', 'Planet', 'Pocket', 'Pumpkin',
        'Rabbit', 'Rainbow', 'River', 'Rocket', 'Saddle', 'Shadow', 'Silver', 'Spider', 'Spring', 'Sunset',
        'Tiger', 'Timber', 'Tractor', 'Tulip', 'Turtle', 'Valley', 'Violin', 'Walnut', 'Window', 'Winter',
    ];

    public static function generate(): string
    {
        return self::WORDS[random_int(0, count(self::WORDS) - 1)]
            . self::SYMBOLS[random_int(0, count(self::SYMBOLS) - 1)]
            . sprintf('%04d', random_int(0, 9999));
    }

    /** Give the account a new temporary password and return it in plain text, to be emailed. */
    public static function issue(User $user, int $minutes): string
    {
        $password = self::generate();
        $user->forceFill([
            'temp_password' => Hash::make($password),
            'temp_password_expires_at' => now()->addMinutes($minutes),
        ])->save();

        return $password;
    }

    /**
     * Sign-in with a valid temporary password: from now on it is the user's password and the previous one
     * stops working. Changing it afterwards (Settings) is the user's choice.
     */
    public static function redeem(User $user, string $password): bool
    {
        if ($user->deactivated_at || ! $user->temp_password
            || ! $user->temp_password_expires_at || now()->greaterThan($user->temp_password_expires_at)
            || ! Hash::check($password, $user->temp_password)) {
            return false;
        }

        // only one request can claim it
        $claimed = User::whereKey($user->id)->where('temp_password', $user->temp_password)->update([
            'temp_password' => null,
            'temp_password_expires_at' => null,
        ]);
        if (! $claimed) {
            return false;
        }

        $user->refresh()->forceFill([
            'password' => $password,
            'remember_token' => Str::random(60),
        ]);
        // the password arrived by email, so the address is proven
        if ($user->email_verification_required && ! $user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()]);
        }
        $user->save();

        return true;
    }
}
