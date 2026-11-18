<?php

namespace App\Assistant\Contracts;

use App\Assistant\DTO\UserMessage;
use App\Assistant\DTO\EntityCollection;

interface EntityExtractorInterface
{
    /**
     * Extrae y normaliza todas las dimensiones y entidades clínicas/temporales presentes en el mensaje.
     */
    public function extract(UserMessage $message): EntityCollection;
}
