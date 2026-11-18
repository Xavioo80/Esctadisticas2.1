<?php

namespace App\Assistant\Enums;

enum RoutingDecision: string
{
    case EXECUTE = 'execute';
    case CLARIFY = 'clarify';
    case NO_ACTION = 'no_action';
    case UNKNOWN = 'unknown';
}
