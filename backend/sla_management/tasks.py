
from .services import check_sla_breaches


def monitor_sla_deadlines():

    breached_count = check_sla_breaches()

    return {
        "message": "SLA monitoring completed.",
        "breached_count": breached_count,
    }
