<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Expand listings for 13 categories, micro-rentals, Rx pharmacy flags, and geo discovery
        Schema::table('listings', function (Blueprint $table) {
            $table->string('sku')->nullable()->unique()->after('id');
            $table->string('store_name')->nullable()->after('owner_id');
            $table->string('subcategory')->nullable()->after('category');
            $table->json('modes')->nullable()->after('subcategory');
            $table->string('country')->default('Pakistan')->after('modes');
            $table->string('country_code', 4)->default('PK')->after('country');
            $table->string('region')->nullable()->after('country_code');
            $table->decimal('lat', 10, 6)->nullable()->after('neighborhood');
            $table->decimal('lng', 10, 6)->nullable()->after('lat');
            $table->boolean('approximate_location_only')->default(true)->after('lng');
            $table->string('university')->nullable()->after('approximate_location_only');
            $table->boolean('micro_rental_supported')->default(false)->after('price_unit');
            $table->unsignedInteger('micro_5min_price_pkr')->nullable()->after('micro_rental_supported');
            $table->boolean('requires_prescription')->default(false)->after('try_before_buy');
            $table->index(['country_code', 'city', 'category']);
        });

        // Partner Banks & Automated Card Discount Rules
        Schema::create('bank_partners', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('short_code', 12)->unique();
            $table->string('country');
            $table->string('accent_color', 16)->default('#0284C7');
            $table->json('card_networks');
            $table->string('offer_title');
            $table->decimal('discount_percent', 5, 2)->default(0);
            $table->decimal('cashback_percent', 5, 2)->default(0);
            $table->unsignedBigInteger('min_spend_pkr')->default(0);
            $table->unsignedBigInteger('max_discount_pkr')->default(0);
            $table->json('eligible_categories');
            $table->unsignedTinyInteger('instalment_months')->nullable();
            $table->boolean('active')->default(true);
            $table->boolean('sandbox_notice')->default(true);
            $table->date('valid_until');
            $table->timestamps();
        });

        // Store POS Terminals (Tokenized only; never store raw PAN/CVV/PIN)
        Schema::create('pos_devices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('store_name');
            $table->uuid('vendor_id')->index();
            $table->string('terminal_serial')->unique();
            $table->string('model');
            $table->string('provider');
            $table->string('country');
            $table->string('city');
            $table->enum('status', ['online', 'offline', 'maintenance'])->default('online');
            $table->boolean('supports_qr')->default(true);
            $table->boolean('supports_contactless')->default(true);
            $table->unsignedBigInteger('total_volume_pkr')->default(0);
            $table->unsignedInteger('transaction_count')->default(0);
            $table->timestamp('last_heartbeat_at')->nullable();
            $table->timestamps();
            $table->foreign('vendor_id')->references('id')->on('users')->cascadeOnDelete();
        });

        // Unified Multi-Item Orders & Checkout Ledger
        Schema::create('payment_orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('order_number')->unique();
            $table->uuid('customer_id')->index();
            $table->json('items');
            $table->unsignedBigInteger('subtotal_pkr');
            $table->unsignedBigInteger('deposit_pkr')->default(0);
            $table->unsignedBigInteger('delivery_fee_pkr')->default(0);
            $table->unsignedBigInteger('platform_fee_pkr')->default(0);
            $table->unsignedBigInteger('bank_discount_pkr')->default(0);
            $table->unsignedBigInteger('promo_discount_pkr')->default(0);
            $table->unsignedBigInteger('cashback_earned_pkr')->default(0);
            $table->unsignedBigInteger('final_total_pkr');
            $table->string('currency', 8)->default('PKR');
            $table->enum('payment_method', ['wallet', 'card_token', 'qr_pos', 'bank_transfer', 'cod']);
            $table->uuid('bank_partner_id')->nullable();
            $table->string('bank_offer_applied')->nullable();
            $table->string('promo_code_applied')->nullable();
            $table->uuid('pos_terminal_id')->nullable();
            $table->enum('fulfillment_status', ['placed', 'preparing', 'picked_up', 'in_transit', 'delivered'])->default('placed');
            $table->timestamps();
            $table->foreign('customer_id')->references('id')->on('users');
            $table->foreign('bank_partner_id')->references('id')->on('bank_partners')->nullOnDelete();
            $table->foreign('pos_terminal_id')->references('id')->on('pos_devices')->nullOnDelete();
        });

        // Direct Buyer-Vendor Price Offers / Negotiation
        Schema::create('direct_offers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('listing_id')->index();
            $table->uuid('buyer_id')->index();
            $table->uuid('vendor_id')->index();
            $table->string('category');
            $table->unsignedBigInteger('original_price_pkr');
            $table->unsignedBigInteger('offered_price_pkr');
            $table->unsignedBigInteger('counter_price_pkr')->nullable();
            $table->text('message');
            $table->enum('status', ['pending', 'accepted', 'rejected', 'countered'])->default('pending');
            $table->timestamps();
            $table->foreign('listing_id')->references('id')->on('listings')->cascadeOnDelete();
            $table->foreign('buyer_id')->references('id')->on('users');
            $table->foreign('vendor_id')->references('id')->on('users');
        });

        // Dispatch Hub: Taxi, Food, Grocery, Medicine, Package & Worker Hiring
        Schema::create('dispatch_jobs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('job_number')->unique();
            $table->enum('type', ['taxi', 'food_delivery', 'grocery_delivery', 'medicine_delivery', 'package', 'worker_hire']);
            $table->uuid('customer_id')->index();
            $table->string('title');
            $table->string('pickup');
            $table->string('dropoff');
            $table->string('vehicle_or_role');
            $table->decimal('distance_km', 8, 2)->default(0);
            $table->unsignedBigInteger('fare_pkr');
            $table->string('currency', 8)->default('PKR');
            $table->enum('status', ['requested', 'assigned', 'en_route', 'completed', 'cancelled'])->default('requested');
            $table->string('assignee_name')->nullable();
            $table->timestamp('scheduled_for')->nullable();
            $table->timestamps();
            $table->foreign('customer_id')->references('id')->on('users');
        });

        // Broker & Referral Commission Pipeline
        Schema::create('broker_leads', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('broker_id')->index();
            $table->string('client_name');
            $table->string('category');
            $table->unsignedBigInteger('deal_value_pkr');
            $table->decimal('commission_rate_percent', 5, 2);
            $table->unsignedBigInteger('commission_pkr');
            $table->enum('status', ['open', 'converted', 'paid'])->default('open');
            $table->timestamps();
            $table->foreign('broker_id')->references('id')->on('users');
        });

        // Promotional Discount Campaigns
        Schema::create('promo_campaigns', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('code', 32)->unique();
            $table->string('title');
            $table->decimal('discount_percent', 5, 2);
            $table->unsignedBigInteger('max_discount_pkr');
            $table->unsignedBigInteger('min_spend_pkr')->default(0);
            $table->json('eligible_categories');
            $table->unsignedInteger('redemptions')->default(0);
            $table->unsignedInteger('max_redemptions')->default(1000);
            $table->boolean('active')->default(true);
            $table->date('valid_until');
            $table->timestamps();
        });

        // Legal Documents & Timestamped Digital Acceptance
        Schema::create('legal_documents', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->enum('audience', ['customer', 'vendor', 'worker', 'broker', 'pharmacy']);
            $table->string('title');
            $table->string('version', 16);
            $table->string('jurisdiction');
            $table->text('summary');
            $table->timestamps();
        });

        Schema::create('legal_acceptances', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('legal_document_id');
            $table->uuid('user_id');
            $table->timestamp('accepted_at');
            $table->unique(['legal_document_id', 'user_id']);
            $table->foreign('legal_document_id')->references('id')->on('legal_documents')->cascadeOnDelete();
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('legal_acceptances');
        Schema::dropIfExists('legal_documents');
        Schema::dropIfExists('promo_campaigns');
        Schema::dropIfExists('broker_leads');
        Schema::dropIfExists('dispatch_jobs');
        Schema::dropIfExists('direct_offers');
        Schema::dropIfExists('payment_orders');
        Schema::dropIfExists('pos_devices');
        Schema::dropIfExists('bank_partners');

        Schema::table('listings', function (Blueprint $table) {
            $table->dropIndex(['country_code', 'city', 'category']);
            $table->dropColumn([
                'sku',
                'store_name',
                'subcategory',
                'modes',
                'country',
                'country_code',
                'region',
                'lat',
                'lng',
                'approximate_location_only',
                'university',
                'micro_rental_supported',
                'micro_5min_price_pkr',
                'requires_prescription',
            ]);
        });
    }
};
