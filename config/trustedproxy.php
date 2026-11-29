<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Trusted Reverse Proxies
    |--------------------------------------------------------------------------
    |
    | Configure upstream reverse proxy / load balancer IPs or CIDR ranges
    | (comma-separated, '*' for any trusted upstream, or null to disable).
    |
    */

    'proxies' => env('TRUSTED_PROXIES'),

];
