<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\RecommendationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecommendationController extends Controller
{
    public function index(Request $request, RecommendationService $recommendations): JsonResponse
    {
        return response()->json([
            'data' => $recommendations->forUser($request->user()),
        ]);
    }
}
