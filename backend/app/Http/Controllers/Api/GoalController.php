<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Goals\StoreGoalRequest;
use App\Http\Requests\Goals\UpdateGoalRequest;
use App\Http\Resources\GoalResource;
use App\Models\Goal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class GoalController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $goals = $request->user()
            ->goals()
            ->orderByDesc('is_active')
            ->orderByDesc('id')
            ->get();

        return GoalResource::collection($goals);
    }

    public function store(StoreGoalRequest $request): JsonResponse
    {
        $goal = $request->user()
            ->goals()
            ->create($request->validated());

        return GoalResource::make($goal->refresh())
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function update(UpdateGoalRequest $request, string $goal): JsonResponse
    {
        $record = $this->findGoal($request, $goal);
        $record->update($request->validated());

        return GoalResource::make($record->refresh())->response();
    }

    public function destroy(Request $request, string $goal): JsonResponse
    {
        $this->findGoal($request, $goal)->delete();

        return response()->json(status: JsonResponse::HTTP_NO_CONTENT);
    }

    private function findGoal(Request $request, string $goal): Goal
    {
        return $request->user()
            ->goals()
            ->findOrFail($goal);
    }
}
