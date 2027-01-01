<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();
        if (!$user || $user->status === 'suspended') {
            return response()->json(['error' => 'Unauthenticated or suspended account.'], 401);
        }

        if (!in_array($user->role, $roles, true)) {
            return response()->json(['error' => 'Insufficient permissions for this resource.'], 403);
        }

        return $next($request);
    }
}
