<?php
// Test company for recordings that must create one (register -> buy a package).
//   php test-company.php verify-url <email> <base url>   prints the e-mail verification link the app would send
//                                             (signed for that site, e.g. http://safetybuddy.test)
//   php test-company.php cleanup <email>      lists what would be deleted; add --yes to delete it:
//                                             the company, its users and every row that points at them
// Only an address on a reserved test domain (.example / .test / example.test) is accepted, so a real
// customer's company can never be removed by mistake.
chdir(__DIR__.'/../../..');
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\URL;

[$cmd, $email] = [$argv[1] ?? '', strtolower($argv[2] ?? '')];
if (! preg_match('/@([\w-]+\.)*(example|test)$|@example\.test$/', $email)) {
    fwrite(STDERR, "Refused: $email is not on a test domain\n");
    exit(1);
}

if ($cmd === 'verify-url') {
    $user = User::where('email', $email)->firstOrFail();
    if (! empty($argv[3])) {
        URL::forceRootUrl(rtrim($argv[3], '/')); // the signature covers the host, so sign for the site the browser uses
        URL::forceScheme(parse_url($argv[3], PHP_URL_SCHEME));
    }
    $url = URL::temporarySignedRoute('verification.verify', now()->addMinutes(30), ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())]);
    echo parse_url($url, PHP_URL_PATH).'?'.parse_url($url, PHP_URL_QUERY), PHP_EOL;
    exit(0);
}

if ($cmd === 'cleanup') {
    $users = User::where('email', $email)->get();
    if ($users->isEmpty()) {
        echo "nothing to clean for $email\n";
        exit(0);
    }
    $companyIds = $users->pluck('company_id')->filter()->unique()->values()->all();
    $userIds = User::whereIn('company_id', $companyIds)->pluck('id')->merge($users->pluck('id'))->unique()->values()->all();
    $db = DB::getDatabaseName();
    $columns = DB::select('select table_name as t, column_name as c from information_schema.columns where table_schema = ? and column_name in (?, ?, ?, ?)', [$db, 'company_id', 'user_id', 'requested_by', 'purchased_by']);
    $apply = in_array('--yes', $argv, true);
    if (! $apply) {
        foreach ($columns as $col) {
            if (in_array($col->t, ['users', 'company'], true)) {
                continue;
            }
            $n = DB::table($col->t)->whereIn($col->c, $col->c === 'company_id' ? $companyIds : $userIds)->count();
            if ($n) {
                echo "would delete $n from {$col->t}.{$col->c}\n";
            }
        }
        echo 'would delete users ', implode(',', $userIds), ' and company ', implode(',', $companyIds), " (run again with --yes)\n";
        exit(0);
    }
    DB::transaction(function () use ($columns, $companyIds, $userIds) {
        foreach ($columns as $col) {
            if (in_array($col->t, ['users', 'company'], true)) {
                continue;
            }
            $ids = $col->c === 'company_id' ? $companyIds : $userIds;
            $n = DB::table($col->t)->whereIn($col->c, $ids)->delete();
            if ($n) {
                echo "deleted $n from {$col->t}.{$col->c}\n";
            }
        }
        echo 'deleted ', DB::table('users')->whereIn('id', $userIds)->delete(), " user(s)\n";
        echo 'deleted ', DB::table('company')->whereIn('id', $companyIds)->delete(), ' company(ies) ', implode(',', $companyIds), "\n";
    });
    exit(0);
}

fwrite(STDERR, "usage: php test-company.php verify-url|cleanup <email>\n");
exit(1);
