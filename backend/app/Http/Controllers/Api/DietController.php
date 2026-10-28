<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Nlp\MealParser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DietController extends Controller
{
    /**
     * Parse a free-text meal description into structured fields using the
     * rule-based NLP pipeline. Returns interpretation only — nothing is saved.
     */
    public function parse(Request $request, MealParser $parser): JsonResponse
    {
        $validated = $request->validate([
            'text' => ['required', 'string', 'max:500'],
        ]);

        return response()->json([
            'data' => $parser->parse($validated['text']),
        ]);
    }
}
