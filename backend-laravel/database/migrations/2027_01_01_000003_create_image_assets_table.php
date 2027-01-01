<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('image_assets', function (Blueprint $table) {
            $table->string('id', 80)->primary();
            $table->enum('entity_type', ['listing', 'category', 'banner', 'showcase', 'avatar'])->index();
            $table->string('entity_id', 80)->index();
            $table->string('title', 160);
            $table->string('url', 512)->unique();
            $table->string('fallback_url', 512);
            $table->string('alt_text', 255);
            $table->string('category', 40)->index();
            $table->string('subcategory', 80)->nullable();
            $table->enum('source_type', ['local_raster', 'generated_studio_svg', 'external_https'])->index();
            $table->enum('format', ['jpg', 'png', 'webp', 'avif', 'svg']);
            $table->unsignedInteger('width')->default(800);
            $table->unsignedInteger('height')->default(600);
            $table->string('license', 160);
            $table->string('content_hash', 64)->index();
            $table->string('perceptual_hash', 32)->index();
            $table->string('palette_signature', 64)->nullable();
            $table->unsignedBigInteger('composition_seed')->default(0);
            $table->enum('status', ['verified', 'duplicate', 'invalid', 'broken'])->default('verified')->index();
            $table->timestamp('last_validated_at')->nullable();
            $table->timestamps();
        });

        Schema::table('listings', function (Blueprint $table) {
            $table->string('image_asset_id', 80)->nullable()->unique()->after('image_url');
            $table->string('image_fallback_url', 512)->nullable()->after('image_asset_id');
            $table->string('image_alt', 255)->nullable()->after('image_fallback_url');
            $table->foreign('image_asset_id')->references('id')->on('image_assets')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('listings', function (Blueprint $table) {
            $table->dropForeign(['image_asset_id']);
            $table->dropColumn(['image_asset_id', 'image_fallback_url', 'image_alt']);
        });

        Schema::dropIfExists('image_assets');
    }
};
