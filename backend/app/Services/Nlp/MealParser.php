<?php

namespace App\Services\Nlp;

/**
 * Rule-based NLP meal log parser.
 *
 * Implements a small NLP pipeline for free-text meal entries:
 *  1. Normalization (lowercase, punctuation removal)
 *  2. Tokenization
 *  3. Stop-word removal
 *  4. Keyword classification (meal type via Tagalog-English lexicon)
 *  5. Entity extraction (food items, health tags)
 *
 * Tagalog terms are included since the target users are Filipino.
 */
class MealParser
{
    /** @var array<string, array<int, string>> */
    private const MEAL_TYPES = [
        'breakfast' => ['breakfast', 'almusal', 'nag-almusal', 'nagalmusal', 'agahan'],
        'lunch' => ['lunch', 'tanghalian', 'nagtanghalian', 'nag-tanghalian'],
        'dinner' => ['dinner', 'hapunan', 'naghapunan', 'nag-hapunan'],
        'snack' => ['snack', 'merienda', 'nag-merienda', 'nagmerienda', 'pica', 'pika'],
    ];

    /** @var array<string, array<int, string>> */
    private const HEALTH_TAGS = [
        'water' => ['tubig', 'water', 'buko', 'bukojuice'],
        'fruit' => ['saging', 'banana', 'apple', 'mansanas', 'mango', 'mangga', 'papaya', 'orange', 'dalandan', 'watermelon', 'pakwan', 'grapes', 'ubas'],
        'protein' => ['itlog', 'egg', 'manok', 'chicken', 'isda', 'fish', 'karne', 'meat', 'pork', 'baboy', 'baka', 'beef', 'tofu', 'tokwa', 'bangus', 'tilapia', 'sardinas', 'tuna'],
        'vegetables' => ['gulay', 'sayote', 'kangkong', 'ampalaya', 'petchay', 'pechay', 'malunggay', 'moringa', 'kalabasa', 'talong', 'okra', 'sitaw', 'salad'],
        'carbs' => ['kanin', 'rice', 'tinapay', 'bread', 'pasta', 'noodles', 'pancit', 'lugaw', 'sinangag', 'corn', 'mais', 'oatmeal', 'oats'],
        'fried' => ['prito', 'fried', 'fries', 'lechon', 'sisig', 'chicharon'],
        'sweets' => ['chocolate', 'candy', 'ice cream', 'cake', 'donut', 'dessert', 'halo-halo', 'leche flan', 'cookies', 'brownies'],
        'sugary-drink' => ['softdrink', 'coke', 'soda', 'juice', 'milktea', 'milk tea'],
        'processed' => ['hotdog', 'instant noodles', 'spam', 'canned', 'corned beef', 'nuggets', 'burger', 'fries', 'chips', 'junk food'],
        'dairy' => ['gatas', 'milk', 'cheese', 'keso', 'yogurt'],
        'coffee' => ['kape', 'coffee'],
    ];

    /** @var array<int, string> */
    private const STOP_WORDS = [
        'the', 'a', 'an', 'of', 'at', 'in', 'on', 'with', 'my', 'i', 'ko', 'na', 'ng', 'sa',
        'yung', 'ako', 'nang', 'ang', 'mga', 'ay', 'si', 'para', 'for', 'and',
        'some', 'lang', 'nalang', 'pa', 'din', 'rin', 'is', 'it', 'kumain', 'nak', 'uminom',
        'ni', 'was', 'had', 'ate', 'drank', 'drink', 'drinking', 'eating', 'kumakain',
    ];

    /**
     * Parse a free-text meal description.
     *
     * @return array{meal_type: string, items: array<int, string>, tags: array<int, string>, raw: string}
     */
    public function parse(string $input): array
    {
        $raw = trim($input);
        $normalized = mb_strtolower($raw);
        $normalized = (string) preg_replace('/[^\p{L}\p{N}\s\-]/u', ' ', $normalized);
        $normalized = (string) preg_replace('/\s+/', ' ', $normalized);

        return [
            'meal_type' => $this->detectMealType($normalized),
            'items' => $this->extractItems($normalized),
            'tags' => $this->extractTags($normalized),
            'raw' => $raw,
        ];
    }

    private function detectMealType(string $text): string
    {
        foreach (self::MEAL_TYPES as $type => $keywords) {
            foreach ($keywords as $keyword) {
                if (preg_match('/\b'.preg_quote($keyword, '/').'\b/u', $text) === 1) {
                    return $type;
                }
            }
        }

        return 'meal';
    }

    /**
     * @return array<int, string>
     */
    private function extractItems(string $text): array
    {
        $cleaned = $text;

        foreach (self::MEAL_TYPES as $keywords) {
            foreach ($keywords as $keyword) {
                $cleaned = (string) preg_replace('/\b'.preg_quote($keyword, '/').'\b/u', ' ', $cleaned);
            }
        }

        $cleaned = str_replace([' - ', ' and ', ' at ', ' with ', ' kasama '], ' | ', $cleaned);
        $parts = preg_split('/\|/', $cleaned) ?: [];
        $items = [];

        foreach ($parts as $part) {
            $tokens = preg_split('/\s+/', trim($part)) ?: [];
            $tokens = array_values(array_filter(
                $tokens,
                fn (string $token): bool => $token !== '' && ! in_array($token, self::STOP_WORDS, true),
            ));

            if ($tokens !== []) {
                $items[] = implode(' ', $tokens);
            }
        }

        return $items;
    }

    /**
     * @return array<int, string>
     */
    private function extractTags(string $text): array
    {
        $tags = [];

        foreach (self::HEALTH_TAGS as $tag => $keywords) {
            foreach ($keywords as $keyword) {
                if (preg_match('/\b'.preg_quote($keyword, '/').'\b/u', $text) === 1) {
                    $tags[] = $tag;
                    break;
                }
            }
        }

        return $tags;
    }
}
