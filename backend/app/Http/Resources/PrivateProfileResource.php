<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PrivateProfileResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'email_verified' => $this->hasVerifiedEmail(),
            'birth_date' => $this->birth_date?->toDateString(),
            'age' => $this->age(),
            'is_minor' => $this->isMinor(),
            'height_cm' => $this->height_cm === null ? null : (float) $this->height_cm,
            'weight_kg' => $this->weight_kg === null ? null : (float) $this->weight_kg,
            'profile_consent_at' => $this->profile_consent_at?->toISOString(),
        ];
    }
}
