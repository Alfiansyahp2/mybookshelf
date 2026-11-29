<?php

namespace App\Policies;

use App\Models\CurrencyRate;
use App\Models\User;
use App\Policies\Concerns\ChecksOwnership;
use Illuminate\Auth\Access\Response;

class CurrencyRatePolicy
{
    use ChecksOwnership;

    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, CurrencyRate $currencyRate): Response
    {
        return $currencyRate->user_id === null
            ? Response::allow()
            : $this->ownsRecord($user, $currencyRate);
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, CurrencyRate $currencyRate): Response
    {
        return $this->ownsRecord($user, $currencyRate);
    }

    public function delete(User $user, CurrencyRate $currencyRate): Response
    {
        return $this->ownsRecord($user, $currencyRate);
    }

    public function sync(User $user): Response
    {
        return Response::deny('Syncing global currency rates requires administrator privileges.');
    }
}
