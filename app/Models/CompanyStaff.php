<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CompanyStaff extends Model
{
    use HasFactory;

    protected $table = 'company_staff';

    protected $casts = [
        'contact' => \App\Casts\MalaysianPhone::class,
    ];


    /** A signed-in company only ever sees its own rows. */

    protected static function booted(): void

    {

        static::addGlobalScope(new \App\Models\Scopes\TenantScope());
        static::saving(fn ($model) => \App\Models\Scopes\TenantScope::guardWrite($model));

    }

    protected $fillable = [
        'company_id',
        'code',
        'serial_no',
        'user_id',
        'name',
        'role_id',
        'email',
        'contact',
        'status'
    ];

    public function isInactive(): bool
    {
        return $this->status === 'inactive';
    }

    /** Staff who can still work: everyone except deactivated accounts. */
    public function scopeActive($query)
    {
        return $query->where(fn ($q) => $q->whereNull('status')->orWhere('status', '!=', 'inactive'));
    }

    public function company()
    {
        return $this->belongsTo(Company::class, 'company_id', 'id');
    }

    /**
     * Get all project assignments for this staff
     */
    public function projectAssignments()
    {
        return $this->morphMany(ProjectAssign::class, 'entity_id');
    }

    public function role()
    {
        return $this->belongsTo(Role::class, 'role_id', 'id');
    }

    /**
     * Get all projects this staff is assigned to
     */
    public function projects()
    {
        return $this->belongsToMany(
            Project::class,
            'project_assign',
            'entity_id',
            'project_id'
        )->wherePivot('entity_type', 'staff');
    }

    public function toolboxTalks()
    {
        return $this->hasMany(ToolboxTalks::class, 'inspection_by');
    }
}
