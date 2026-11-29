<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReadingSession extends Model
{
    /** @use HasFactory<Factory<static>> */
    use HasFactory;

    protected $primaryKey = 'id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        'id',
        'user_id',
        'book_id',
        'start_time',
        'end_time',
        'start_page',
        'end_page',
        'is_paused',
        'paused_seconds',
        'last_paused_at',
        'duration',
        'mood',
        'location',
        'notes',
    ];

    protected $casts = [
        'start_time' => 'datetime',
        'end_time' => 'datetime',
        'start_page' => 'integer',
        'end_page' => 'integer',
        'is_paused' => 'boolean',
        'paused_seconds' => 'integer',
        'last_paused_at' => 'datetime',
        'duration' => 'integer',
    ];

    /**
     * @return BelongsTo<Book, $this>
     */
    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
