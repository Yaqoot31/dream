<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Listing;
use App\Models\WalletTransaction;
use App\Services\RealtimeBridge;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $query = Booking::with(['listing', 'customer:id,name,city', 'vendor:id,name,city'])->latest();
        if (!in_array($user->role, ['super_admin', 'admin', 'moderator'], true)) {
            $query->where(fn ($q) => $q->where('customer_id', $user->id)->orWhere('vendor_id', $user->id));
        }
        return response()->json(['bookings' => $query->paginate(25)]);
    }

    public function store(Request $request, RealtimeBridge $realtime)
    {
        $validated = $request->validate([
            'listing_id' => ['required', 'uuid', 'exists:listings,id'],
            'start_date' => ['required', 'date', 'after_or_equal:today'],
            'duration_units' => ['required', 'integer', 'min:1', 'max:30'],
            'is_try_before_buy' => ['boolean'],
        ]);

        return DB::transaction(function () use ($request, $validated, $realtime) {
            $user = $request->user()->lockForUpdate()->first();
            $listing = Listing::where('id', $validated['listing_id'])->where('status', 'approved')->firstOrFail();

            $subtotal = $listing->price_per_unit_pkr * $validated['duration_units'];
            $platformFee = (int) round($subtotal * 0.05);
            $total = $subtotal + $listing->deposit_pkr + $platformFee;

            abort_if($user->wallet_balance_pkr < $total, 422, 'Insufficient wallet balance.');

            $user->decrement('wallet_balance_pkr', $total);
            $user->increment('escrow_held_pkr', $total);

            $invoice = 'RKR-' . date('Y') . '-' . random_int(1000, 9999);
            $booking = Booking::create([
                'id' => (string) Str::uuid(),
                'invoice_number' => $invoice,
                'listing_id' => $listing->id,
                'customer_id' => $user->id,
                'vendor_id' => $listing->owner_id,
                'start_date' => $validated['start_date'],
                'duration_units' => $validated['duration_units'],
                'subtotal_pkr' => $subtotal,
                'deposit_pkr' => $listing->deposit_pkr,
                'platform_fee_pkr' => $platformFee,
                'total_pkr' => $total,
                'currency' => $user->preferred_currency,
                'status' => 'pending',
                'escrow_status' => 'held',
                'is_try_before_buy' => (bool) ($validated['is_try_before_buy'] ?? false) && $listing->try_before_buy,
            ]);

            WalletTransaction::create([
                'id' => (string) Str::uuid(),
                'user_id' => $user->id,
                'type' => 'escrow_hold',
                'amount_pkr' => $total,
                'reference' => $invoice,
                'description' => "Escrow hold for {$listing->title}",
                'status' => 'pending',
            ]);

            $realtime->dispatch('booking:created', $booking->toArray());
            return response()->json(['booking' => $booking], 201);
        });
    }

    public function transition(Request $request, Booking $booking, RealtimeBridge $realtime)
    {
        $validated = $request->validate([
            'status' => ['required', 'in:confirmed,completed,cancelled,disputed'],
            'dispute_note' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $request->user();
        $isStaff = in_array($user->role, ['super_admin', 'admin', 'moderator'], true);
        abort_unless($isStaff || $booking->customer_id === $user->id || $booking->vendor_id === $user->id, 403);

        DB::transaction(function () use ($booking, $validated) {
            if ($validated['status'] === 'completed' && $booking->escrow_status === 'held') {
                $booking->escrow_status = 'released';
                $booking->customer()->decrement('escrow_held_pkr', $booking->total_pkr);
                $booking->vendor()->increment('wallet_balance_pkr', $booking->subtotal_pkr);
            } elseif ($validated['status'] === 'cancelled' && $booking->escrow_status === 'held') {
                $booking->escrow_status = 'refunded';
                $booking->customer()->decrement('escrow_held_pkr', $booking->total_pkr);
                $booking->customer()->increment('wallet_balance_pkr', $booking->total_pkr);
            }
            $booking->status = $validated['status'];
            $booking->dispute_note = $validated['dispute_note'] ?? $booking->dispute_note;
            $booking->save();
        });

        $realtime->dispatch('booking:updated', $booking->toArray());
        return response()->json(['booking' => $booking]);
    }
}
