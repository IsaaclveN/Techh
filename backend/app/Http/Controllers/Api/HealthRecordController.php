<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\HealthRecords\StoreHealthRecordRequest;
use App\Http\Requests\HealthRecords\UpdateHealthRecordRequest;
use App\Http\Resources\HealthRecordResource;
use App\Models\HealthRecord;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class HealthRecordController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $healthRecords = $request->user()
            ->healthRecords()
            ->orderByDesc('record_date')
            ->orderByDesc('id')
            ->get();

        return HealthRecordResource::collection($healthRecords);
    }

    public function store(StoreHealthRecordRequest $request): JsonResponse
    {
        $healthRecord = $request->user()
            ->healthRecords()
            ->create($request->validated());

        return HealthRecordResource::make($healthRecord)
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function show(Request $request, string $healthRecord): JsonResponse
    {
        return HealthRecordResource::make(
            $this->findHealthRecord($request, $healthRecord),
        )->response();
    }

    public function update(
        UpdateHealthRecordRequest $request,
        string $healthRecord,
    ): JsonResponse {
        $record = $this->findHealthRecord($request, $healthRecord);
        $record->update($request->validated());

        return HealthRecordResource::make($record->refresh())->response();
    }

    public function destroy(Request $request, string $healthRecord): JsonResponse
    {
        $this->findHealthRecord($request, $healthRecord)->delete();

        return response()->json(status: JsonResponse::HTTP_NO_CONTENT);
    }

    public function export(Request $request): StreamedResponse
    {
        $healthRecords = $request->user()
            ->healthRecords()
            ->orderBy('record_date')
            ->get();

        return response()->streamDownload(function () use ($healthRecords): void {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['id', 'record_type', 'record_date', 'notes']);

            foreach ($healthRecords as $healthRecord) {
                fputcsv($handle, [
                    $healthRecord->id,
                    $healthRecord->record_type,
                    $healthRecord->record_date->toDateString(),
                    $healthRecord->notes,
                ]);
            }

            fclose($handle);
        }, 'healthsync-health-records-'.now()->toDateString().'.csv', [
            'Content-Type' => 'text/csv',
        ]);
    }

    private function findHealthRecord(Request $request, string $healthRecord): HealthRecord
    {
        return $request->user()
            ->healthRecords()
            ->findOrFail($healthRecord);
    }
}
