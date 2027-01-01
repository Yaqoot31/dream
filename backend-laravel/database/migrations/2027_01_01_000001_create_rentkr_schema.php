<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 80);
            $table->string('email', 120)->unique();
            $table->string('phone', 30)->nullable();
            $table->string('city', 60)->default('Karachi');
            $table->enum('role', ['super_admin', 'admin', 'moderator', 'vendor', 'customer'])->default('customer');
            $table->enum('status', ['active', 'suspended'])->default('active');
            $table->string('password');
            $table->string('preferred_currency', 3)->default('PKR');
            $table->bigInteger('wallet_balance_pkr')->default(0);
            $table->bigInteger('escrow_held_pkr')->default(0);
            $table->boolean('phone_verified')->default(false);
            $table->boolean('email_verified')->default(false);
            $table->boolean('gov_id_verified')->default(false);
            $table->boolean('photo_verified')->default(false);
            $table->boolean('address_verified')->default(false);
            $table->unsignedTinyInteger('trust_score')->default(30);
            $table->timestamp('last_active_at')->nullable();
            $table->timestamps();
            $table->index(['role', 'status']);
        });

        Schema::create('listings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('title', 120);
            $table->enum('category', ['housing', 'hotels', 'transport', 'vip', 'outdoor', 'electronics']);
            $table->string('city', 60);
            $table->string('neighborhood', 80);
            $table->bigInteger('price_per_unit_pkr');
            $table->enum('price_unit', ['month', 'night', 'day'])->default('day');
            $table->bigInteger('deposit_pkr')->default(0);
            $table->boolean('try_before_buy')->default(false);
            $table->boolean('available')->default(true);
            $table->enum('status', ['approved', 'pending', 'flagged', 'suspended'])->default('pending');
            $table->string('image_url');
            $table->text('description');
            $table->jsonb('features')->nullable();
            $table->decimal('rating', 3, 2)->default(5.00);
            $table->unsignedInteger('review_count')->default(0);
            $table->timestamps();
            $table->index(['category', 'city', 'status']);
        });

        Schema::create('bookings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('invoice_number', 32)->unique();
            $table->foreignUuid('listing_id')->constrained('listings')->restrictOnDelete();
            $table->foreignUuid('customer_id')->constrained('users')->restrictOnDelete();
            $table->foreignUuid('vendor_id')->constrained('users')->restrictOnDelete();
            $table->date('start_date');
            $table->unsignedSmallInteger('duration_units');
            $table->bigInteger('subtotal_pkr');
            $table->bigInteger('deposit_pkr');
            $table->bigInteger('platform_fee_pkr');
            $table->bigInteger('total_pkr');
            $table->string('currency', 3)->default('PKR');
            $table->enum('status', ['pending', 'confirmed', 'completed', 'cancelled', 'disputed'])->default('pending');
            $table->enum('escrow_status', ['held', 'released', 'refunded'])->default('held');
            $table->boolean('is_try_before_buy')->default(false);
            $table->text('dispute_note')->nullable();
            $table->timestamps();
            $table->index(['customer_id', 'status']);
            $table->index(['vendor_id', 'status']);
        });

        Schema::create('wallet_transactions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('type', ['topup', 'escrow_hold', 'escrow_release', 'refund', 'payout']);
            $table->bigInteger('amount_pkr');
            $table->string('reference', 64);
            $table->string('description', 200);
            $table->enum('status', ['completed', 'pending'])->default('completed');
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('actor_id')->nullable();
            $table->string('actor_name', 80);
            $table->string('actor_role', 30);
            $table->string('action', 64);
            $table->string('resource', 80);
            $table->text('detail');
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
            $table->index(['action', 'created_at']);
        });

        Schema::create('system_settings', function (Blueprint $table) {
            $table->id();
            $table->string('brand_name', 60)->default('Rent Kr');
            $table->string('tagline', 100)->default('Rent • Book • Live Better');
            $table->decimal('commission_percent', 5, 2)->default(5.00);
            $table->unsignedSmallInteger('escrow_hold_hours')->default(48);
            $table->unsignedSmallInteger('try_before_buy_days')->default(7);
            $table->unsignedSmallInteger('dispute_sla_hours')->default(48);
            $table->boolean('maintenance_mode')->default(false);
            $table->jsonb('active_currencies');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('wallet_transactions');
        Schema::dropIfExists('bookings');
        Schema::dropIfExists('listings');
        Schema::dropIfExists('users');
    }
};
