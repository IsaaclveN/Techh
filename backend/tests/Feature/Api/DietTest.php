<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class DietTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function unauthenticated_users_cannot_parse_meals(): void
    {
        $this->postJson('/api/diet/parse', ['text' => 'almusal itlog'])
            ->assertUnauthorized();
    }

    #[Test]
    public function parses_tagalog_breakfast_with_items_and_tags(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $response = $this->postJson('/api/diet/parse', [
            'text' => 'Almusal - itlog at kanin, saging, may tubig din',
        ])->assertOk();

        $data = $response->json('data');

        $this->assertSame('breakfast', $data['meal_type']);
        $this->assertContains('itlog', $data['items']);
        $this->assertContains('protein', $data['tags']);
        $this->assertContains('carbs', $data['tags']);
        $this->assertContains('fruit', $data['tags']);
        $this->assertContains('water', $data['tags']);
        $this->assertSame('Almusal - itlog at kanin, saging, may tubig din', $data['raw']);
    }

    #[Test]
    public function parses_english_snack_and_flags_processed_food(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $data = $this->postJson('/api/diet/parse', [
            'text' => 'merienda burger and fries with coke',
        ])->assertOk()->json('data');

        $this->assertSame('snack', $data['meal_type']);
        $this->assertContains('processed', $data['tags']);
        $this->assertContains('sugary-drink', $data['tags']);
        $this->assertContains('fried', $data['tags']);
    }

    #[Test]
    public function unknown_meal_type_defaults_to_meal(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $data = $this->postJson('/api/diet/parse', [
            'text' => 'nag pizza ako',
        ])->assertOk()->json('data');

        $this->assertSame('meal', $data['meal_type']);
    }

    #[Test]
    public function validates_required_text(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/diet/parse', ['text' => ''])
            ->assertUnprocessable();
    }
}
